import { beforeEach, describe, expect, it } from 'vitest';
import { papierkorbLeeren } from '../src/papierkorb';
import { TAG_MS } from '../../web/src/lib/verwaltung/fristen';
import { RAUM, testWelt, type Person } from './welt';

const { w, person, kind, zahl } = testWelt('papierkorb', [
	'fristen',
	'gruppen_papierkorb',
	'konto_protokoll',
	'post'
]);

let p: Record<'admin' | 'verantwortlich' | 'gl' | 'mutter' | 'fremd' | 'schwach', Person>;
const G = 'igel';
const sql = (s: string, ...werte: unknown[]) =>
	w.db
		.prepare(s)
		.bind(...werte)
		.run();
const spalte = async (s: string) =>
	(await w.db.prepare(s).all<{ x: string }>()).results.map((r) => r.x);
const inGruppe = (g = G) =>
	spalte(`SELECT kind AS x FROM kind_gruppen WHERE gruppe = '${g}' ORDER BY kind`);
const leitet = () =>
	spalte(`SELECT zugang AS x FROM rollen WHERE art = 'gl' AND gruppe = '${G}' ORDER BY zugang`);
const aktionen = () => spalte('SELECT aktion AS x FROM zugriffe ORDER BY aktion');
const loeschen = (wer: Person, mehr: object = {}) =>
	wer.ruf('/gruppe/loeschen', { id: G, stand: 1, kinder: 0, wahl: 'leer', ...mehr });
const zurueck = (wer = p.admin, id = G) => wer.ruf('/gruppe/zurueckholen', { id });
const korb = async (wer = p.admin) => (await wer.ruf('')).d;

beforeEach(async () => {
	await sql("DELETE FROM gruppen WHERE raum <> 'testdaten'");
	for (const [id, raum] of [
		['eins', RAUM],
		['zwei', RAUM],
		[G, RAUM]
	])
		await sql(
			"INSERT INTO gruppen (id, raum, name, symbol, alter_von, alter_bis) VALUES (?1, ?2, ?1, '🦔', 6, 9)",
			id,
			raum
		);
	const [admin, verantwortlich, gl, mutter, fremd, schwach] = await Promise.all([
		person('admin', [['admin']]),
		person('verantwortlich', [['verantwortlich']]),
		person('gl', [['gl', G]]),
		person('mutter', [], { stark: false }),
		person('fremd', [['admin']], { raum: 'anderer' }),
		person('schwach', [['admin']], { stark: false })
	]);
	p = { admin, verantwortlich, gl, mutter, fremd, schwach };
});

describe('leere Gruppe', () => {
	it('löscht nur die Verwaltung des eigenen Raums', async () => {
		for (const wer of [p.gl, p.mutter, p.fremd, p.schwach])
			expect((await loeschen(wer)).status).toBe(404);
		expect(await zahl(`gruppen WHERE id = '${G}'`)).toBe(1);
		expect((await loeschen(p.verantwortlich)).status).toBe(200);
		expect(await zahl(`gruppen WHERE id = '${G}'`)).toBe(0);
		expect(await aktionen()).toEqual(['gruppe-geloescht']);
	});

	it('kommt mit Leitung, Alter und Zeichen zurück, aber nur beim Admin', async () => {
		await loeschen(p.verantwortlich);
		expect(await leitet()).toEqual([]);
		expect((await korb()).gruppen).toMatchObject([
			{ id: G, name: G, symbol: '🦔', kinder: 0, vonName: 'verantwortlich' }
		]);
		for (const wer of [p.verantwortlich, p.gl, p.fremd, p.schwach])
			expect((await zurueck(wer)).status).toBe(404);
		expect((await zurueck()).status).toBe(200);
		expect(await leitet()).toEqual(['z-gl']);
		expect(
			await w.db
				.prepare('SELECT alter_bis, symbol, stand FROM gruppen WHERE id = ?1')
				.bind(G)
				.first()
		).toEqual({ alter_bis: 9, symbol: '🦔', stand: 2 });
		expect((await korb()).gruppen).toEqual([]);
		expect((await zurueck()).status).toBe(404);
	});

	it('ein aktives Kind oder ein alter Stand hält sie auf, ein gesperrtes nicht', async () => {
		expect((await loeschen(p.admin, { stand: 7 })).d.fehler).toBe('inzwischen-geaendert');
		await kind('ida', G);
		expect((await loeschen(p.admin)).d.fehler).toBe('inzwischen-geaendert');
		expect(await inGruppe()).toEqual(['ida']);
		await sql("UPDATE kinder SET status = 'gesperrt' WHERE id = 'ida'");
		expect((await loeschen(p.admin)).status).toBe(200);
		expect(await inGruppe()).toEqual([]);
		await zurueck();
		expect(await inGruppe()).toEqual(['ida']);
		expect(await zahl("kinder WHERE status = 'gesperrt'")).toBe(1);
	});

	it('eine offene Anfrage muss zuerst beantwortet werden', async () => {
		await sql(
			"INSERT INTO anfragen (id, zugang, art, gruppe, vorname, nachname, erstellt) VALUES ('a', 'z-mutter', 'eltern', ?1, 'Ida', 'Muster', 1)",
			G
		);
		expect((await loeschen(p.admin)).d.fehler).toBe('anfrage-offen');
		expect(await zahl(`gruppen WHERE id = '${G}'`)).toBe(1);
	});

	it('Einladungen in die Gruppe gelten nicht mehr, andere schon', async () => {
		for (const [id, von, gruppe] of [
			['a', 'z-gl', G],
			['b', 'z-admin', G],
			['c', 'z-admin', 'eins'],
			['d', 'z-gl', '']
		])
			await sql(
				"INSERT INTO einladungen (id, raum, pruefwert, art, gruppe, von, erstellt, bis) VALUES (?1, ?2, ?1, 'gruppe', ?3, ?4, 1, 99999999999999)",
				id,
				RAUM,
				gruppe,
				von
			);
		await loeschen(p.admin);
		expect(await spalte('SELECT id AS x FROM einladungen')).toEqual(['c']);
	});

	it('Frist 0 löscht sofort endgültig, sonst räumt die Nacht auf', async () => {
		await loeschen(p.admin);
		await papierkorbLeeren(w.db, Date.now() + 29 * TAG_MS);
		expect(await zahl('gruppen_papierkorb')).toBe(1);
		await papierkorbLeeren(w.db, Date.now() + 31 * TAG_MS);
		expect(await zahl('gruppen_papierkorb')).toBe(0);
		await sql(`INSERT INTO fristen VALUES ('${RAUM}', 'leitung', 0)`);
		await kind('ida', 'eins');
		expect(
			(await loeschen(p.admin, { id: 'eins', kinder: 1, wahl: 'nicht-mehr-dabei' })).status
		).toBe(200);
		expect(await zahl('gruppen_papierkorb')).toBe(0);
		expect(await zahl("kinder WHERE status = 'gesperrt'")).toBe(1);
	});

	it('endgültig löschen kann nur der Admin', async () => {
		await loeschen(p.admin);
		const weg = (wer: Person) => wer.ruf('/gruppe/endgueltig', { id: G });
		for (const wer of [p.verantwortlich, p.gl, p.fremd]) expect((await weg(wer)).status).toBe(404);
		expect((await weg(p.admin)).status).toBe(200);
		expect((await zurueck()).status).toBe(404);
	});
});

describe('Gruppe mit Kindern auflösen', () => {
	beforeEach(async () => {
		for (const id of ['ida', 'jan', 'kim']) await kind(id, G);
		await sql("INSERT INTO kind_gruppen VALUES ('jan', 'eins')");
	});
	const auf = (wahl: string, mehr: object = {}, wer = p.admin) =>
		loeschen(wer, { kinder: 3, wahl, ...mehr });

	it('nur der Admin, nur mit richtiger Zahl und gültigem Ziel', async () => {
		for (const wer of [p.verantwortlich, p.gl, p.fremd, p.schwach])
			expect((await auf('herausnehmen', {}, wer)).status).toBe(404);
		expect((await auf('herausnehmen', { kinder: 2 })).status).toBe(409);
		expect((await auf('leer')).status).toBe(400);
		expect((await auf('verschieben', { ziel: G })).status).toBe(400);
		expect((await auf('verschieben', { ziel: 'fuechse' })).status).toBe(409);
		expect(await inGruppe()).toEqual(['ida', 'jan', 'kim']);
	});

	it('verschieben: alle landen im Ziel, Zurückholen nimmt nur die Neuen wieder heraus', async () => {
		expect((await auf('verschieben', { ziel: 'eins' })).status).toBe(200);
		expect(await inGruppe('eins')).toEqual(['ida', 'jan', 'kim']);
		expect(await aktionen()).toEqual([
			...Array(3).fill('aus-gruppe-genommen'),
			'gruppe-aufgeloest',
			...Array(2).fill('in-gruppe-gegeben')
		]);
		expect((await korb()).gruppen[0].kinder).toBe(3);
		await zurueck();
		expect(await inGruppe('eins')).toEqual(['jan']);
		expect(await inGruppe()).toEqual(['ida', 'jan', 'kim']);
	});

	it('nicht mehr dabei: Wer noch eine andere Gruppe hat, bleibt', async () => {
		await auf('nicht-mehr-dabei');
		const weg = () => spalte("SELECT id AS x FROM kinder WHERE status = 'gesperrt' ORDER BY id");
		expect(await weg()).toEqual(['ida', 'kim']);
		await sql("DELETE FROM kinder WHERE id = 'kim'");
		await zurueck();
		expect(await weg()).toEqual([]);
		expect(await inGruppe()).toEqual(['ida', 'jan']);
	});

	it('herausnehmen: Wer eine andere Gruppe hat, bleibt dort, der Rest ist ohne', async () => {
		await auf('herausnehmen');
		expect(await zahl("kinder WHERE status = 'aktiv'")).toBe(3);
		expect(await zahl('kind_gruppen')).toBe(1);
		expect(await inGruppe('eins')).toEqual(['jan']);
	});
});

describe('Zurückholen, wenn sich inzwischen etwas geändert hat', () => {
	it('die Rolle kommt nicht wieder, wenn sie jemand geändert hat oder das Konto weg ist', async () => {
		await person('gustl', [['gl', G]]);
		await loeschen(p.admin);
		await sql("DELETE FROM zugaenge WHERE id = 'z-gustl'");
		await sql(
			"INSERT INTO konto_protokoll VALUES ('x', ?1, 'z-gl', 'z-admin', 'rollen-geaendert', ?2)",
			RAUM,
			Date.now() + 1
		);
		await new Promise((r) => setTimeout(r, 20));
		expect((await zurueck()).status).toBe(200);
		expect(await leitet()).toEqual([]);
	});

	it('die Minis sind inzwischen eine andere Gruppe', async () => {
		await sql('UPDATE gruppen SET minis = 1 WHERE id = ?1', G);
		await loeschen(p.admin);
		await sql("UPDATE gruppen SET minis = 1 WHERE id = 'zwei'");
		expect((await zurueck()).status).toBe(200);
		expect(await spalte('SELECT id AS x FROM gruppen WHERE minis = 1')).toEqual(['zwei']);
	});
});
