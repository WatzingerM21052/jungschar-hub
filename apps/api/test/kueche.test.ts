import type { D1Database } from '@cloudflare/workers-types';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import app, { type Env } from '../src/index';
import { abdruck, alsBase64, pfefferAus, verschluesseln } from '../src/krypto';
import { ausschnitt, KARTEN_SEITE } from '../src/kueche';
import { tabellenAnlegen } from './datenbank';

/* Küchenübersicht (Entscheidung 0017): Zahlen für die Leitung, Namen nur von eigenen Kindern. */
const B = 'https://app.example';
const PFEFFER = btoa('p'.repeat(32));
let db: D1Database;
let env: Env;
let schliessen: () => Promise<void>;

beforeAll(async () => {
	const p = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
	db = p.env.DB;
	schliessen = p.dispose;
	env = { ALLOWED_ORIGIN: '', DB: db, PFEFFER };
	await tabellenAnlegen(db);
	await db.batch(
		['eins', 'zwei'].map((g) =>
			db.prepare("INSERT INTO gruppen (id, raum, name) VALUES (?1, 'betrieb', ?1)").bind(g)
		)
	);
}, 60_000);
afterAll(() => schliessen());
beforeEach(async () => {
	await db.batch(
		['kinder', 'zugaenge', 'zugriffe', 'saetze', 'aktion_anmeldungen'].map((t) =>
			db.prepare(`DELETE FROM ${t}`)
		)
	);
	await aktion(30);
});

const aktion = (plaetze: number, raum = 'betrieb') =>
	db
		.prepare(
			"INSERT OR REPLACE INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES (?1, 'aktionen', 'lager', ?2, 0, 1, 0)"
		)
		.bind(raum, JSON.stringify({ id: 'lager', plaetze }))
		.run();

async function person(
	name: string,
	rolle?: [string, string?],
	{ stark = 1, raum = 'betrieb' } = {}
) {
	await db.batch([
		db
			.prepare(
				`INSERT INTO zugaenge (id, email, name, raum, salz, verfahren, pruefwert, pfeffer, erstellt)
				VALUES (?1, ?1 || '@example.org', ?1, ?2, '', '{}', '', 1, 0)`
			)
			.bind(name, raum),
		db
			.prepare(
				'INSERT INTO sitzungen (abdruck, zugang, erstellt, gesehen, stark) VALUES (?1, ?2, ?3, ?3, ?4)'
			)
			.bind(alsBase64(await abdruck(name)), name, Date.now(), stark),
		...(rolle
			? [
					db
						.prepare('INSERT INTO rollen (zugang, art, gruppe, erstellt) VALUES (?1, ?2, ?3, 0)')
						.bind(name, rolle[0], rolle[1] ?? '')
				]
			: [])
	]);
	return async (pfad: string, daten: object = {}) => {
		const r = await app.request(
			`${B}/api/kueche${pfad}`,
			{
				method: 'POST',
				headers: {
					Origin: B,
					'Content-Type': 'application/json',
					Cookie: `__Host-sitzung=${name}`
				},
				body: JSON.stringify({ aktion: 'lager', ...daten })
			},
			env
		);
		return { status: r.status, d: (await r.json()) as Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
	};
}

const LEER = { kontakte: [], allergene: [], medikamente: '', ernaehrung: '', hinweis: '' };
let am = 0;
/** Angemeldetes Kind. `karte: null`: Die Familie hat keine Notfallkarte ausgefüllt. */
async function kind(id: string, karte: object | null, gruppe = 'eins') {
	const pfeffer = (await pfefferAus(PFEFFER))!;
	const klar = new Uint8Array(new TextEncoder().encode(JSON.stringify({ ...LEER, ...karte })));
	await db.batch([
		db
			.prepare(
				"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES (?1, 'betrieb', ?1, 'Muster', 0)"
			)
			.bind(id),
		db.prepare('INSERT INTO kind_gruppen (kind, gruppe) VALUES (?1, ?2)').bind(id, gruppe),
		db
			.prepare(
				"INSERT INTO aktion_anmeldungen (raum, aktion, kind, zugang, am) VALUES ('betrieb', 'lager', ?1, '', ?2)"
			)
			.bind(id, ++am),
		...(karte
			? [
					db
						.prepare(
							"INSERT INTO notfallkarten (kind, inhalt, pfeffer, einwilligung_am, einwilligung_von, stand) VALUES (?1, ?2, 1, 0, '', 1)"
						)
						.bind(id, await verschluesseln(pfeffer, 'notfallkarte', id, klar))
				]
			: [])
	]);
}
const protokoll = async () =>
	(
		await db
			.prepare('SELECT zugang, aktion, kind, aktion_id FROM zugriffe ORDER BY kind')
			.all<Record<string, string>>()
	).results;

describe('Zahlen', () => {
	it('zählt Allergien und Ernährung, ohne Namen und ohne Protokoll je Kind', async () => {
		const gl = await person('gl', ['gl', 'eins']);
		await kind('lena', { allergene: ['A', 'G'], ernaehrung: 'vegetarisch' });
		await kind('ben', { allergene: ['G'], ernaehrung: 'isst alles', hinweis: 'Erdbeeren' }, 'zwei');
		await kind('ida', { medikamente: 'Spray' });
		await kind('max', null);
		const r = await gl('');
		expect(r.d).toEqual({
			seiten: 1,
			gesamt: 4,
			wartend: 0,
			ohneAngabe: 1,
			mitAllergie: 2,
			ernaehrung: { alles: 1, vegetarisch: 1, vegan: 0, offen: 1 },
			allergene: { A: 1, G: 2 },
			hinweise: 2
		});
		expect(await protokoll()).toEqual([]);
	});

	it('eine unlesbare Karte zählt als „keine Angabe“, nie als „keine Allergie“', async () => {
		const admin = await person('admin', ['admin']);
		await kind('lena', { allergene: ['A'] });
		await kind('ben', { allergene: ['G'] });
		await db
			.prepare(
				"UPDATE notfallkarten SET inhalt = (SELECT inhalt FROM notfallkarten WHERE kind = 'ben') WHERE kind = 'lena'"
			)
			.run();
		expect((await admin('')).d).toMatchObject({ gesamt: 2, ohneAngabe: 1, allergene: { G: 1 } });
		expect((await admin('/namen')).d.kinder).toMatchObject([
			{ kind: 'ben', karte: true, allergene: ['G'] },
			{ kind: 'lena', karte: false }
		]);
	});

	it('unbekannte oder fehlende Ernährung heißt nie „isst alles“, die Namen stehen dabei', async () => {
		const admin = await person('admin', ['admin']);
		await kind('lena', { ernaehrung: 'etwas Neues' });
		await kind('ben', {});
		await kind('ida', { ernaehrung: 'isst alles' });
		expect((await admin('')).d.ernaehrung).toEqual({
			alles: 1,
			vegetarisch: 0,
			vegan: 0,
			offen: 2
		});
		expect((await admin('/namen')).d.kinder.map((k: { kind: string }) => k.kind)).toEqual([
			'ben',
			'lena'
		]);
	});

	it('Warteliste und Kinder, die nicht mehr dabei sind, zählen nicht mit', async () => {
		const admin = await person('admin', ['admin']);
		await aktion(1);
		await kind('weg', { allergene: ['C'] });
		await kind('lena', { allergene: ['A'] });
		await kind('ben', { allergene: ['G'] });
		await db.prepare("UPDATE kinder SET status = 'gesperrt' WHERE id = 'weg'").run();
		expect((await admin('')).d).toMatchObject({ gesamt: 1, wartend: 1, allergene: { A: 1 } });
		expect((await admin('/namen')).d.kinder.map((k: { kind: string }) => k.kind)).toEqual(['lena']);
	});

	it('mehrere Seiten ergeben zusammen genau alle', async () => {
		const admin = await person('admin', ['admin']);
		const n = KARTEN_SEITE * 2 + 3;
		for (let i = 0; i < n; i++) await kind(`k${i}`, i % 2 ? { allergene: ['A'] } : null);
		const seiten = [await admin('', { seite: 0 }), await admin('', { seite: 1 })].map((r) => r.d);
		expect(seiten.map((s) => [s.seiten, s.gesamt])).toEqual([
			[2, n],
			[2, n]
		]);
		expect(seiten.reduce((x, s) => x + s.ohneAngabe, 0)).toBe(KARTEN_SEITE + 2);
		expect(seiten.reduce((x, s) => x + s.allergene.A, 0)).toBe(KARTEN_SEITE + 1);
		expect((await admin('', { seite: 2 })).status).toBe(400);
		const namen = [await admin('/namen', { seite: 0 }), await admin('/namen', { seite: 1 })];
		expect(
			new Set(namen.flatMap((r) => r.d.kinder.map((k: { kind: string }) => k.kind))).size
		).toBe(n);
	});

	it('die letzte Seite ist nie kleiner als eine ganze', () => {
		for (let n = 0; n < 100; n++) {
			const { seiten } = ausschnitt(n, 0);
			const rest = n - (seiten - 1) * KARTEN_SEITE;
			expect(rest).toBeLessThan(KARTEN_SEITE * 2);
			if (seiten > 1) expect(rest).toBeGreaterThanOrEqual(KARTEN_SEITE);
		}
	});
});

describe('Rechte', () => {
	it('nur die Leitung in einer starken Sitzung und im selben Raum', async () => {
		await kind('lena', { allergene: ['A'] });
		await aktion(30, 'testdaten');
		const eltern = await person('mutter', ['eltern', 'eins']);
		await db
			.prepare(
				"INSERT INTO kind_konten (kind, zugang, art, erstellt) VALUES ('lena', 'mutter', 'eltern', 0)"
			)
			.run();
		const schwach = await person('schwach', ['admin'], { stark: 0 });
		const fremd = await person('fremd', ['admin'], { raum: 'testdaten' });
		for (const p of [eltern, schwach])
			for (const pfad of ['', '/namen']) expect((await p(pfad)).status).toBe(404);
		expect((await fremd('')).d).toMatchObject({ gesamt: 0, allergene: {} });
		expect((await fremd('/namen')).d.kinder).toEqual([]);
		expect(await protokoll()).toEqual([]);
	});

	it('Namen nur von geleiteten Kindern, mit Protokoll; wer nichts braucht, wird nicht genannt', async () => {
		const gl = await person('gl', ['gl', 'eins']);
		await kind('ida', { ernaehrung: 'isst alles' });
		await kind('lena', { allergene: ['A'], hinweis: 'Geheimer Text' });
		await kind('max', null);
		await kind('ben', { allergene: ['G'] }, 'zwei');
		const { d } = await gl('/namen');
		expect(d).toEqual({
			seiten: 1,
			geleitet: 3,
			andere: 1,
			geprueft: 3,
			kinder: [
				{
					kind: 'lena',
					vorname: 'lena',
					nachname: 'Muster',
					karte: true,
					allergene: ['A'],
					ernaehrung: '',
					hinweis: true
				},
				{
					kind: 'max',
					vorname: 'max',
					nachname: 'Muster',
					karte: false,
					allergene: [],
					ernaehrung: '',
					hinweis: false
				}
			]
		});
		expect(await protokoll()).toEqual(
			['ida', 'lena'].map((k) => ({
				zugang: 'gl',
				aktion: 'kueche-namen',
				kind: k,
				aktion_id: 'lager'
			}))
		);
	});

	it('nennt das Team nur der Jungschar-Leitung, ohne E-Mail und ohne Minis-Verantwortliche', async () => {
		const gl = await person('gl', ['gl', 'eins']);
		await person('admin', ['admin']);
		const draussen = [
			await person('minis', ['minis']),
			await person('eva', ['eltern', 'eins']),
			await person('schwach', ['gl', 'eins'], { stark: 0 })
		];
		const leute = ['admin', 'gl', 'schwach'].map((id) => ({ id, name: id }));
		expect((await gl('/team')).d).toEqual({ team: leute });
		for (const ruf of draussen) expect((await ruf('/team')).status).toBe(404);
	});

	it('ungültige Anfragen und unbekannte Aktionen', async () => {
		const admin = await person('admin', ['admin']);
		for (const x of [{ seite: -1 }, { seite: 1.5 }, { seite: 'x' }, { aktion: '' }, { aktion: 5 }])
			expect((await admin('', x)).status).toBe(400);
		expect((await admin('', { aktion: 'gibtsnicht' })).status).toBe(404);
		expect((await admin('')).d).toMatchObject({ gesamt: 0, seiten: 1 });
	});
});
