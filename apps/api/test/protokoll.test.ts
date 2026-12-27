import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { HEIKEL_AM_SERVER, SERVER_AKTIONEN } from '../../web/src/lib/verwaltung/protokollServer';
import { altesProtokollLoeschen } from '../src/aufraeumen';
import { BESUCH_MS, SEITE } from '../src/protokoll';
import { RAUM, testWelt } from './welt';

/* Protokoll ansehen (Entscheidung 0027): nur Admin und Verantwortliche, nie Inhalte. */
const { w, person, zahl, ohneLogin } = testWelt('protokoll', ['konto_protokoll']);
const TAG = 24 * 60 * 60_000;
const J = { zeitraum: 'jahr' };
type Zeile = { id: string; aktion: string; [k: string]: unknown };

const kind = (id: string, gruppe: string, raum = RAUM) =>
	w.db.batch([
		w.db
			.prepare(
				"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES (?1, ?2, ?1, 'Echt', 0)"
			)
			.bind(id, raum),
		w.db.prepare('INSERT INTO kind_gruppen (kind, gruppe) VALUES (?1, ?2)').bind(id, gruppe)
	]);
const eintrag = (id: string, mehr: Record<string, unknown> = {}) => {
	const z = {
		raum: RAUM,
		zugang: 'z-gl',
		aktion: 'notfallkarte-geoeffnet',
		kind: '',
		gruppe: '',
		am: Date.now() - 1000,
		...mehr
	};
	return w.db
		.prepare(
			'INSERT INTO zugriffe (id, raum, zugang, aktion, kind, gruppe, am) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)'
		)
		.bind(id, z.raum, z.zugang, z.aktion, z.kind, z.gruppe, z.am)
		.run();
};
const konto = (id: string, aktion: string, von: string | null, zugang: string, am = Date.now()) =>
	w.db
		.prepare(
			'INSERT INTO konto_protokoll (id, raum, zugang, von, aktion, am) VALUES (?1, ?2, ?3, ?4, ?5, ?6)'
		)
		.bind(id, RAUM, zugang, von, aktion, am)
		.run();
/** Ohne die eigenen Besuche. */
const ids = (d: { eintraege: Zeile[] }) =>
	d.eintraege.filter((e) => e.aktion !== 'protokoll-angesehen').map((e) => e.id);

describe('Ansehen', () => {
	it('dürfen nur Admin und Verantwortliche des Raums, andere bekommen ein Nein statt einer leeren Liste', async () => {
		await eintrag('x');
		for (const art of ['admin', 'verantwortlich']) {
			const p = await person(art, [[art]]);
			const r = await p.ruf('/liste', J);
			expect(r.status, art).toBe(200);
			expect(ids(r.d as never), art).toEqual(['x']);
		}
		const vorher = await zahl('zugriffe');
		for (const p of [
			await person('gl', [['gl', 'eins']]),
			await person('minis', [['minis']]),
			await person('familie', []),
			await person('schwach', [['admin']], { stark: false })
		])
			expect((await p.ruf('/liste', J)).status, p.id).toBe(404);
		expect(await zahl('zugriffe')).toBe(vorher);
		const fremd = await person('fremd', [['admin']], { raum: 'testdaten' });
		expect(ids((await fremd.ruf('/liste', J)).d as never)).toEqual([]);
		expect(await ohneLogin()).toBe(401);
	});

	it('nennt Namen, aber keine E-Mail; Gelöschtes hat keinen Namen mehr', async () => {
		const a = await person('admin', [['admin']]);
		await person('gl', [['gl', 'eins']]);
		await kind('Ida', 'eins');
		await eintrag('x', { kind: 'Ida', gruppe: 'eins' });
		await eintrag('y', {
			zugang: 'z-weg',
			kind: 'Weg',
			am: 1 + Date.now() - 2000
		});
		const r = await a.ruf('/liste', J);
		const [x, y] = ['x', 'y'].map((id) => (r.d.eintraege as Zeile[]).find((e) => e.id === id));
		expect(x).toMatchObject({
			werName: 'gl',
			kindName: 'Ida Echt',
			gruppeName: 'eins'
		});
		expect(y).toMatchObject({ werName: null, kindName: null });
		expect(JSON.stringify(r.d)).not.toContain('@');
		expect(r.d.personen).toEqual([
			{ id: 'z-admin', name: 'admin' },
			{ id: 'z-gl', name: 'gl' }
		]);
	});

	it('einen Passwort-Link verwendet die Person selbst, nicht der Admin', async () => {
		const a = await person('admin', [['admin']]);
		await person('eva');
		await konto('k1', 'link-erstellt', 'z-admin', 'z-eva');
		await konto('k2', 'link-verwendet', 'z-admin', 'z-eva');
		const da = (await a.ruf('/liste', J)).d.eintraege as Zeile[];
		expect(da.find((e) => e.id === 'k1')).toMatchObject({
			werName: 'admin',
			zielName: 'eva'
		});
		expect(da.find((e) => e.id === 'k2')).toMatchObject({ werName: 'eva' });
	});

	it('ein Besuch steht einmal drin, ein anderes Kind und ein späterer Besuch wieder', async () => {
		const a = await person('admin', [['admin']]);
		await kind('Ida', 'eins');
		const besuche = () => zahl("zugriffe WHERE aktion = 'protokoll-angesehen'");
		await a.ruf('/liste', J);
		await a.ruf('/liste', { zeitraum: 'woche', heikel: true });
		expect(await besuche()).toBe(1);
		await a.ruf('/liste', { ...J, kind: 'Ida' });
		expect(await besuche()).toBe(2);
		await w.db.prepare('UPDATE zugriffe SET am = am - ?1').bind(BESUCH_MS).run();
		await a.ruf('/liste', J);
		expect(await besuche()).toBe(3);
		// Erfundene und fremde Kinder: kein Zugriff und kein Eintrag.
		await kind('Fremd', 'eins', 'testdaten');
		for (const x of ['Niemand', 'Fremd'])
			expect((await a.ruf('/liste', { ...J, kind: x })).status, x).toBe(404);
		expect(await besuche()).toBe(3);
	});
});

describe('Filter und Blättern', () => {
	it('Person, Gruppe, Zeitraum, heikel; mit Kind auch Älteres', async () => {
		const a = await person('admin', [['admin']]);
		await person('gl');
		await kind('Ida', 'eins');
		await eintrag('neu', { kind: 'Ida' });
		await eintrag('zwei', {
			zugang: 'z-admin',
			gruppe: 'zwei',
			aktion: 'gruppe-bearbeitet'
		});
		await eintrag('monat', { am: Date.now() - 20 * TAG });
		await eintrag('alt', { kind: 'Ida', am: Date.now() - 500 * TAG });
		await konto('rolle', 'rollen-geaendert', 'z-admin', 'z-gl', Date.now() - 500);
		const wahl = async (mehr: object) =>
			ids((await a.ruf('/liste', { ...J, ...mehr })).d as never).sort();
		expect(await wahl({})).toEqual(['monat', 'neu', 'rolle', 'zwei']);
		expect(await wahl({ zeitraum: 'woche' })).toEqual(['neu', 'rolle', 'zwei']);
		expect(await wahl({ person: 'z-gl' })).toEqual(['monat', 'neu']);
		expect(await wahl({ gruppe: 'eins' })).toEqual(['neu']);
		expect(await wahl({ gruppe: 'zwei' })).toEqual(['zwei']);
		expect(await wahl({ heikel: true })).toEqual(['rolle']);
		expect(await wahl({ kind: 'Ida' })).toEqual(['alt', 'neu']);
		for (const falsch of [{ zeitraum: 'x' }, { kind: 5 }, { nach: { am: 'x', id: 'y' } }])
			expect((await a.ruf('/liste', { ...J, ...falsch })).status).toBe(400);
	});

	it('blättert ohne Lücken und Doppelte, auch wenn vieles zur selben Zeit war', async () => {
		const a = await person('admin', [['admin']]);
		const am = Date.now() - 5000;
		await w.db
			.prepare(
				`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ?3)
				INSERT INTO zugriffe (id, raum, zugang, aktion, kind, am)
				SELECT 'e' || i, ?1, 'z-gl', 'notfallkarte-geoeffnet', '', ?2 FROM n`
			)
			.bind(RAUM, am, SEITE + 50)
			.run();
		const eins = (await a.ruf('/liste', J)).d;
		const zwei = (await a.ruf('/liste', { ...J, nach: eins.weiter })).d;
		expect(eins.eintraege).toHaveLength(SEITE);
		expect(zwei.weiter).toBeNull();
		const alle = [...ids(eins as never), ...ids(zwei as never)];
		expect(alle).toHaveLength(SEITE + 50);
		expect(new Set(alle).size).toBe(SEITE + 50);
	});
});

it('nach vier Jahren verschwinden Einträge, die zu Konten und Rollen nach einem', async () => {
	await person('eva');
	await eintrag('drei', { am: Date.now() - 3 * 365 * TAG });
	await eintrag('fuenf', { am: Date.now() - 5 * 365 * TAG });
	await konto('jung', 'link-erstellt', null, 'z-eva', Date.now() - 300 * TAG);
	await konto('alt', 'link-erstellt', null, 'z-eva', Date.now() - 400 * TAG);
	await altesProtokollLoeschen(w.db);
	expect(await zahl("zugriffe WHERE id = 'drei'")).toBe(1);
	expect(await zahl('zugriffe')).toBe(1);
	expect(await zahl("konto_protokoll WHERE id = 'jung'")).toBe(1);
	expect(await zahl('konto_protokoll')).toBe(1);
});

it('für jede Aktion, die der Server schreibt, gibt es einen Satz', () => {
	const pfad = (p: string) => fileURLToPath(new URL(p, import.meta.url).href);
	const ordner = pfad('../src/');
	const code = readdirSync(ordner)
		.filter((d) => d.endsWith('.ts'))
		.map((d) => readFileSync(ordner + d, 'utf8'))
		.join('\n');
	const migration = readFileSync(pfad('../migrations/0016_rollen_protokoll.sql'), 'utf8');
	const erlaubt = /CHECK \(aktion IN \(([^)]*)\)/.exec(migration)![1].match(/[a-z-]+/g)!;
	for (const a of erlaubt) expect(Object.keys(SERVER_AKTIONEN), a).toContain(a);
	// Umgekehrt: Was in der Liste steht, schreibt der Server auch wirklich.
	const zusammengesetzt = ['info-geschickt', 'brief-geschickt'];
	for (const a of Object.keys(SERVER_AKTIONEN))
		if (!zusammengesetzt.includes(a)) expect(code, a).toContain(`'${a}'`);
	const geschrieben = [
		...code.matchAll(/(?:protokoll|mitProtokoll)\(\s*c(?: as unknown as C)?,([^;]*?)\)/g)
	]
		.flatMap((m) => m[1].match(/'[a-z]+(?:-[a-z]+)+'/g) ?? [])
		.map((x) => x.slice(1, -1));
	expect(geschrieben.length).toBeGreaterThan(20);
	for (const a of geschrieben) expect(Object.keys(SERVER_AKTIONEN), a).toContain(a);
	expect(HEIKEL_AM_SERVER).toContain('rollen-geaendert');
});
