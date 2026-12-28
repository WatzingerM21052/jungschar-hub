import type { D1Database } from '@cloudflare/workers-types';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import app, { type Env } from '../src/index';
import { FOTO_FASSUNG } from '../../web/src/lib/verwaltung/fotoZustimmung';
import { KINDER_SEITE } from '../src/kinder';
import { tagVor } from '../src/kindrechte';
import { alsBase64, abdruck } from '../src/krypto';
import { tabellenAnlegen } from './datenbank';

const B = 'https://app.example';
let db: D1Database;
let env: Env;
let schliessen: () => Promise<void>;

beforeAll(async () => {
	const p = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
	db = p.env.DB;
	schliessen = p.dispose;
	env = { ALLOWED_ORIGIN: '', DB: db, PFEFFER: btoa('p'.repeat(32)) };
	await tabellenAnlegen(db);
	await db.batch([
		db.prepare("INSERT INTO gruppen (id, raum, name) VALUES ('fremd', 'anderer', 'Fremde')")
	]);
}, 60_000);
afterAll(() => schliessen());

type Antwort = { status: number; d: Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
type Person = {
	id: string;
	ruf: (pfad: string, daten?: unknown) => Promise<Antwort>;
};
const rufer =
	(cookie: string) =>
	async (pfad: string, daten?: unknown): Promise<Antwort> => {
		const r = await app.request(
			B + pfad,
			{
				method: daten === undefined ? 'GET' : 'POST',
				headers: {
					Origin: B,
					'Content-Type': 'application/json',
					Cookie: cookie
				},
				body: daten === undefined ? undefined : JSON.stringify(daten)
			},
			env
		);
		return { status: r.status, d: (await r.json()) as Antwort['d'] };
	};

/** Konto mit Rollen und Sitzung, direkt angelegt: Hier geht es nur um die Rechte danach. */
async function person(
	name: string,
	rollen: [string, string?][] = [],
	{ stark = true, raum = 'testdaten' } = {}
): Promise<Person> {
	const id = `z-${name}`;
	const jetzt = Date.now();
	await db.batch([
		db
			.prepare(
				`INSERT INTO zugaenge (id, email, name, raum, salz, verfahren, pruefwert, pfeffer, erstellt)
				VALUES (?1, ?1 || '@example.org', ?2, ?3, '', '{}', '', 1, 0)`
			)
			.bind(id, name, raum),
		db
			.prepare(
				'INSERT INTO sitzungen (abdruck, zugang, erstellt, gesehen, stark) VALUES (?1, ?2, ?3, ?3, ?4)'
			)
			.bind(alsBase64(await abdruck(name)), id, jetzt, stark ? 1 : 0),
		...rollen.map(([art, gruppe = '']) =>
			db
				.prepare('INSERT INTO rollen (zugang, art, gruppe, erstellt) VALUES (?1, ?2, ?3, 0)')
				.bind(id, art, gruppe)
		)
	]);
	return { id, ruf: rufer(`__Host-sitzung=${name}`) };
}
const kind = (id: string, gruppen: string[], mehr: { raum?: string; geboren?: string } = {}) =>
	db.batch([
		db
			.prepare(
				"INSERT INTO kinder (id, raum, vorname, nachname, geburtsdatum, erstellt) VALUES (?1, ?2, ?1, 'Muster', ?3, 0)"
			)
			.bind(id, mehr.raum ?? 'testdaten', mehr.geboren ?? null),
		...gruppen.map((g) =>
			db.prepare('INSERT INTO kind_gruppen (kind, gruppe) VALUES (?1, ?2)').bind(id, g)
		)
	]);
const verbinden = (kindId: string, p: Person, art = 'eltern') =>
	db
		.prepare('INSERT INTO kind_konten (kind, zugang, art, erstellt) VALUES (?1, ?2, ?3, 0)')
		.bind(kindId, p.id, art)
		.run();
const zahl = (sql: string) => db.prepare(`SELECT count(*) AS n FROM ${sql}`).first<number>('n');

const KARTE = {
	kontakte: [{ name: 'Oma Test', beziehung: 'Oma', telefon: '+43 660 000' }],
	allergene: ['E', 'A'],
	medikamente: 'Geheimsalbe',
	ernaehrung: 'vegetarisch',
	hinweis: ''
};

type Wer = Record<
	| 'niemand'
	| 'ohneRolle'
	| 'mutter'
	| 'andereMutter'
	| 'gl'
	| 'andereGl'
	| 'glSchwach'
	| 'minis'
	| 'verantwortlich'
	| 'admin'
	| 'adminSchwach'
	| 'fremderAdmin',
	Person
>;
let w: Wer;
beforeEach(async () => {
	await db.batch(
		[
			'kinder',
			'zugaenge',
			'zugriffe',
			"gruppen WHERE id NOT IN ('fuechse', 'wichtel', 'adler', 'fremd')"
		].map((t) => db.prepare(`DELETE FROM ${t}`))
	);
	await db.prepare("UPDATE gruppen SET stand = 1, name = 'Füchse' WHERE id = 'fuechse'").run();
	const [ohneRolle, mutter, andereMutter, gl, andereGl, glSchwach, minis] = await Promise.all([
		person('ohneRolle'),
		// Die alte Eltern-Rolle je Gruppe darf nie ein Kind öffnen.
		person('mutter', [['eltern', 'fuechse']], { stark: false }),
		person('andereMutter', [['eltern', 'fuechse']], { stark: false }),
		person('gl', [['gl', 'fuechse']]),
		person('andereGl', [['gl', 'wichtel']]),
		person('glSchwach', [['gl', 'fuechse']], { stark: false }),
		person('minis', [['minis']])
	]);
	const [verantwortlich, admin, adminSchwach, fremderAdmin] = await Promise.all([
		person('verantwortlich', [['verantwortlich']]),
		person('admin', [['admin']]),
		person('adminSchwach', [['admin']], { stark: false }),
		person('fremderAdmin', [['admin'], ['gl', 'fuechse']], {
			raum: 'anderer'
		}),
		kind('anna', ['fuechse']),
		kind('ben', ['fuechse']),
		kind('cleo', ['wichtel'])
	]);
	w = {
		niemand: { id: '', ruf: rufer('') },
		ohneRolle,
		mutter,
		andereMutter,
		gl,
		andereGl,
		glSchwach,
		minis,
		verantwortlich,
		admin,
		adminSchwach,
		fremderAdmin
	};
	await Promise.all([verbinden('anna', mutter), verbinden('ben', andereMutter)]);
	const r = await w.mutter.ruf('/api/kinder/karte/speichern', {
		id: 'anna',
		stand: 0,
		einwilligung: 'notfall-und-essen',
		karte: KARTE
	});
	expect(r).toMatchObject({ status: 200, d: { stand: 1 } });
	await db.prepare('DELETE FROM zugriffe').run();
}, 30_000);

const NUR_LEITUNG: (keyof Wer)[] = ['gl', 'verantwortlich', 'admin'];
const NUR_VERWALTUNG: (keyof Wer)[] = ['verantwortlich', 'admin'];
/** Jede Adresse, eine gültige Anfrage dazu und alle, die sie stellen dürfen. Alle anderen nie. */
const MATRIX: Record<string, { daten: () => unknown; darf: (keyof Wer)[] }[]> = {
	'/gruppe/speichern': [
		{
			daten: () => ({
				id: 'fuechse',
				stand: 1,
				name: 'Neu',
				symbol: '🦊',
				alterVon: 8,
				alterBis: 10
			}),
			darf: NUR_LEITUNG
		},
		{
			daten: () => ({ name: 'Bären', alterVon: 8, alterBis: 10 }),
			darf: [...NUR_VERWALTUNG, 'fremderAdmin']
		}
	],
	'/anlegen': [
		{
			daten: () => ({
				vorname: 'Dora',
				nachname: 'Muster',
				gruppe: 'fuechse'
			}),
			darf: NUR_LEITUNG
		}
	],
	'/name': [
		{
			daten: () => ({ id: 'anna', stand: 1, vorname: 'Anni', nachname: 'M' }),
			darf: NUR_LEITUNG
		}
	],
	'/stammdaten': [
		{
			daten: () => ({
				id: 'anna',
				stand: 1,
				rufname: 'A',
				geburtsdatum: '2018-05-01',
				tshirt: '128'
			}),
			darf: ['mutter']
		}
	],
	'/gruppe': [
		{
			daten: () => ({ id: 'anna', gruppe: 'fuechse', dabei: false }),
			darf: NUR_LEITUNG
		},
		{
			daten: () => ({ id: 'anna', gruppe: 'wichtel', dabei: true }),
			darf: NUR_VERWALTUNG
		}
	],
	'/sperren': [
		{
			daten: () => ({ id: 'anna', stand: 1, gesperrt: true }),
			darf: NUR_LEITUNG
		},
		{
			daten: () => ({ id: 'anna', stand: 1, gesperrt: false }),
			darf: NUR_VERWALTUNG
		}
	],
	'/karte': [{ daten: () => ({ id: 'anna' }), darf: ['mutter', ...NUR_LEITUNG] }],
	'/karte/speichern': [
		{
			daten: () => ({
				id: 'anna',
				stand: 1,
				einwilligung: 'notfall-und-essen',
				karte: KARTE
			}),
			darf: ['mutter']
		}
	],
	'/karte/widerrufen': [{ daten: () => ({ id: 'anna' }), darf: ['mutter'] }],
	'/fotos/papier': [
		// Anna hat schon eine verbundene Mutter: Dann trägt die Leitung nichts mehr ein.
		{ daten: () => ({ id: 'anna', zugestimmt: true, fassung: FOTO_FASSUNG }), darf: [] }
	],
	'/fotos': [
		{
			daten: () => ({ id: 'anna', zugestimmt: true, fassung: FOTO_FASSUNG }),
			darf: ['mutter']
		}
	]
};

describe('Wer darf was', () => {
	it('jede Adresse steht in der Tabelle', () => {
		const da = app.routes
			.filter((r) => r.path.startsWith('/api/kinder') && r.method === 'POST')
			.map((r) => r.path.replace('/api/kinder', ''));
		expect([...new Set(da)].sort()).toEqual(Object.keys(MATRIX).sort());
	});
	const abbild = async () =>
		JSON.stringify(
			await Promise.all(
				[
					'kinder',
					'gruppen',
					'kind_gruppen',
					'kind_konten',
					'notfallkarten',
					'foto_zustimmungen',
					'zugriffe'
				].map(async (t) => (await db.prepare(`SELECT * FROM ${t}`).all()).results)
			)
		);
	for (const [pfad, faelle] of Object.entries(MATRIX))
		faelle.forEach(({ daten, darf }, i) => {
			it(`${pfad} (${i + 1}): alle anderen bekommen nichts und ändern nichts`, async () => {
				const vorher = await abbild();
				for (const name of Object.keys(w) as (keyof Wer)[]) {
					if (darf.includes(name)) continue;
					const r = await w[name].ruf(`/api/kinder${pfad}`, daten());
					expect([name, r.status, r.d]).toEqual(
						name === 'niemand'
							? [name, 401, { fehler: 'ausgeloggt' }]
							: [name, 404, { fehler: 'nicht-gefunden' }]
					);
				}
				expect(await abbild()).toBe(vorher);
			});
			for (const name of darf)
				it(`${pfad} (${i + 1}): ${name} darf`, async () => {
					expect((await w[name].ruf(`/api/kinder${pfad}`, daten())).status).toBe(200);
				});
		});

	it('eine neue Gruppe entsteht nur im eigenen Raum', async () => {
		const d = { name: 'Bären', alterVon: 8, alterBis: 10, raum: 'testdaten' };
		await w.fremderAdmin.ruf('/api/kinder/gruppe/speichern', d);
		const raum = await db.prepare("SELECT raum FROM gruppen WHERE name = 'Bären'").first('raum');
		expect(raum).toBe('anderer');
	});
	it('die Liste zeigt jedem nur die eigenen Kinder und Gruppen', async () => {
		const soll: Record<keyof Wer, [string[], string[]] | null> = {
			niemand: null,
			ohneRolle: [[], []],
			mutter: [['anna'], ['fuechse']],
			andereMutter: [['ben'], ['fuechse']],
			gl: [['anna', 'ben'], ['fuechse']],
			andereGl: [['cleo'], ['wichtel']],
			glSchwach: [[], []],
			minis: [[], []],
			verantwortlich: [
				['anna', 'ben', 'cleo'],
				['adler', 'fuechse', 'wichtel']
			],
			admin: [
				['anna', 'ben', 'cleo'],
				['adler', 'fuechse', 'wichtel']
			],
			adminSchwach: [[], []],
			fremderAdmin: [[], ['fremd']]
		};
		for (const name of Object.keys(w) as (keyof Wer)[]) {
			const { status, d } = await w[name].ruf('/api/kinder');
			const e = soll[name];
			if (!e) {
				expect(status).toBe(401);
				continue;
			}
			const ids = (l: { id: string }[]) => l.map((x) => x.id).sort();
			expect([name, ids(d.kinder), ids(d.gruppen)]).toEqual([name, ...e]);
			expect(JSON.stringify(d)).not.toMatch(/Geheimsalbe|Oma|allerg/i);
		}
	});
});

describe('Kinder und Familien', () => {
	const eines = async (p: Person, id: string) =>
		(await p.ruf('/api/kinder')).d.kinder.find((k: { id: string }) => k.id === id);

	it('Leitung mit eigenem Kind sieht ohne Code nur das eigene Kind', async () => {
		await verbinden('cleo', w.glSchwach);
		const { kinder } = (await w.glSchwach.ruf('/api/kinder')).d;
		expect(kinder).toMatchObject([{ id: 'cleo', familie: true, leitung: false }]);
	});
	it('ein gesperrtes Kind sieht nur noch die Verwaltung und die Familie', async () => {
		await w.gl.ruf('/api/kinder/sperren', {
			id: 'anna',
			stand: 1,
			gesperrt: true
		});
		expect(await eines(w.gl, 'anna')).toBeUndefined();
		expect((await w.gl.ruf('/api/kinder/karte', { id: 'anna' })).status).toBe(404);
		expect(await eines(w.admin, 'anna')).toMatchObject({ status: 'gesperrt' });
		expect(await eines(w.mutter, 'anna')).toBeDefined();
	});
	it('ohne die Gruppe ist auch der Zugriff ihrer Leitung weg', async () => {
		await w.admin.ruf('/api/kinder/gruppe', {
			id: 'anna',
			gruppe: 'fuechse',
			dabei: false
		});
		expect(await eines(w.gl, 'anna')).toBeUndefined();
		expect(await eines(w.admin, 'anna')).toMatchObject({ gruppen: [] });
	});
	it('niemand verbindet ein Kind mit einer Gruppe aus einem anderen Raum', async () => {
		const d = { id: 'anna', gruppe: 'fremd', dabei: true };
		expect((await w.admin.ruf('/api/kinder/gruppe', d)).status).toBe(404);
		expect(await zahl("kind_gruppen WHERE gruppe = 'fremd'")).toBe(0);
	});
	it('volljährig mit eigenem Konto entscheidet allein, mit 17 noch nicht', async () => {
		for (const [id, geboren, elternSehen] of [
			['alt', tagVor(18), false],
			['jung', tagVor(17), true]
		] as const) {
			await kind(id, ['fuechse'], { geboren });
			await verbinden(id, w.mutter);
			expect(!!(await eines(w.mutter, id))).toBe(true);
			const selbst = await person(`selbst-${id}`, [], { stark: false });
			await verbinden(id, selbst, 'selbst');
			expect(!!(await eines(w.mutter, id))).toBe(elternSehen);
			expect(!!(await eines(selbst, id))).toBe(true);
		}
	});
	it('ein Mitglied macht sich nicht selbst älter, um die Eltern auszusperren', async () => {
		await kind('jung', ['fuechse'], { geboren: tagVor(15) });
		const selbst = await person('selbst', [], { stark: false });
		await verbinden('jung', w.mutter);
		await verbinden('jung', selbst, 'selbst');
		const d = { id: 'jung', stand: 1, rufname: 'J', tshirt: '' };
		const mit = (geburtsdatum: string) =>
			selbst.ruf('/api/kinder/stammdaten', { ...d, geburtsdatum });
		expect((await mit(tagVor(18))).status).not.toBe(200);
		expect((await mit(tagVor(15))).status).toBe(200);
	});
	it('eine veraltete Fassung überschreibt nichts', async () => {
		const d = {
			id: 'anna',
			stand: 1,
			rufname: 'Anni',
			tshirt: '',
			geburtsdatum: null
		};
		expect((await w.mutter.ruf('/api/kinder/stammdaten', d)).d).toEqual({
			stand: 2
		});
		const alt = await w.mutter.ruf('/api/kinder/stammdaten', {
			...d,
			rufname: 'Alt'
		});
		expect([alt.status, alt.d.fehler]).toEqual([409, 'inzwischen-geaendert']);
		expect((await eines(w.mutter, 'anna')).rufname).toBe('Anni');
	});
	it('nimmt nur bekannte Felder und gültige Werte an', async () => {
		const gut = {
			id: 'anna',
			stand: 1,
			rufname: 'A',
			tshirt: '',
			geburtsdatum: null
		};
		const extra = {
			...gut,
			status: 'gesperrt',
			raum: 'anderer',
			nachname: 'Böse'
		};
		expect((await w.mutter.ruf('/api/kinder/stammdaten', extra)).status).toBe(200);
		expect(await eines(w.mutter, 'anna')).toMatchObject({
			status: 'aktiv',
			nachname: 'Muster'
		});
		for (const mehr of [
			{ geburtsdatum: '2018-02-30' },
			{ geburtsdatum: '2999-01-01' },
			{ geburtsdatum: 5 },
			{ rufname: 'x'.repeat(41) },
			{ rufname: 'A\u202e' },
			{ rufname: {} }
		]) {
			const r = await w.mutter.ruf('/api/kinder/stammdaten', {
				...gut,
				stand: 2,
				...mehr
			});
			expect([JSON.stringify(mehr), r.status]).toEqual([JSON.stringify(mehr), 400]);
		}
	});
	it('blättert durch viele Kinder, ohne eines auszulassen', async () => {
		await db
			.prepare(
				`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ?1)
				INSERT INTO kinder (id, raum, vorname, nachname, erstellt)
				SELECT printf('viele-%05d', i), 'testdaten', 'V', 'N', 0 FROM n`
			)
			.bind(KINDER_SEITE + 20)
			.run();
		const ids: string[] = [];
		let nach: string | null = '';
		while (nach !== null) {
			const { d }: Antwort = await w.admin.ruf(`/api/kinder?nach=${nach}`);
			ids.push(...d.kinder.map((k: { id: string }) => k.id));
			nach = d.weiter;
		}
		expect([ids.length, new Set(ids).size]).toEqual([KINDER_SEITE + 23, KINDER_SEITE + 23]);
	});
});

describe('Notfallkarte', () => {
	it('liegt verschlüsselt und an das Kind gebunden in der Datenbank', async () => {
		const zeile = await db.prepare('SELECT * FROM notfallkarten').first<{ inhalt: string }>();
		expect(JSON.stringify(zeile)).not.toMatch(/Geheimsalbe|Oma|vegetarisch/);
		expect((await w.mutter.ruf('/api/kinder/karte', { id: 'anna' })).d.karte).toEqual({
			...KARTE,
			allergene: ['A', 'E']
		});
		// In die Zeile eines anderen Kindes kopiert, bleibt sie unlesbar.
		await db
			.prepare(
				"INSERT INTO notfallkarten SELECT 'ben', inhalt, pfeffer, 0, '', 1 FROM notfallkarten"
			)
			.run();
		const r = await w.andereMutter.ruf('/api/kinder/karte', { id: 'ben' });
		expect([r.status, r.d]).toEqual([500, { fehler: 'server' }]);
	});
	it('jeder Blick der Leitung steht im Protokoll, der Familie nicht', async () => {
		await w.mutter.ruf('/api/kinder/karte', { id: 'anna' });
		expect(await zahl('zugriffe')).toBe(0);
		await w.gl.ruf('/api/kinder/karte', { id: 'anna' });
		await w.admin.ruf('/api/kinder/karte', { id: 'anna' });
		const { results } = await db.prepare('SELECT zugang, aktion, kind FROM zugriffe').all();
		expect(results).toHaveLength(2);
		for (const x of ['z-gl', 'z-admin'])
			expect(results).toContainEqual({
				zugang: x,
				aktion: 'notfallkarte-geoeffnet',
				kind: 'anna'
			});
	});
	it('gibt es nur mit Einwilligung, und der Widerruf löscht sie sofort', async () => {
		const d = { id: 'ben', stand: 0, karte: KARTE };
		for (const einwilligung of [undefined, false, 'ja'])
			expect(
				(
					await w.andereMutter.ruf('/api/kinder/karte/speichern', {
						...d,
						einwilligung
					})
				).d.fehler
			).toBe('einwilligung-fehlt');
		expect((await w.mutter.ruf('/api/kinder/karte/widerrufen', { id: 'anna' })).status).toBe(200);
		expect(await zahl('notfallkarten')).toBe(0);
		expect((await w.gl.ruf('/api/kinder/karte', { id: 'anna' })).d).toEqual({
			karte: null,
			stand: 0
		});
	});
	it('zwei gleichzeitige Änderungen: nur eine gilt', async () => {
		const d = {
			id: 'anna',
			stand: 1,
			einwilligung: 'notfall-und-essen',
			karte: KARTE
		};
		const r = await Promise.all(
			[1, 2, 3].map(() => w.mutter.ruf('/api/kinder/karte/speichern', d))
		);
		expect(r.map((x) => x.status).sort()).toEqual([200, 409, 409]);
		expect(await zahl("zugriffe WHERE aktion = 'notfallkarte-gespeichert'")).toBe(1);
	});
	it('lehnt Unbekanntes ab', async () => {
		for (const mehr of [
			{ allergene: ['X'] },
			{ allergene: ['AB'] },
			{ ernaehrung: 'Pizza' },
			{ hinweis: 'x'.repeat(201) },
			{ kontakte: [{ name: 'O', telefon: 'javascript:1' }] },
			{ kontakte: Array(3).fill(KARTE.kontakte[0]) }
		]) {
			const karte = { ...KARTE, ...mehr };
			const d = {
				id: 'anna',
				stand: 1,
				einwilligung: 'notfall-und-essen',
				karte
			};
			expect((await w.mutter.ruf('/api/kinder/karte/speichern', d)).status).toBe(400);
		}
	});
});

describe('Einladung für ein Kind', () => {
	const link = (von: Person, kindId: string, rolle = 'eltern', gruppe = 'fuechse') =>
		von.ruf('/api/leitung/einladen', { rolle, gruppe, kind: kindId });
	const annehmen = (p: Person, code: string, mehr = {}) =>
		p.ruf('/api/einladung/annehmen', { code, ...mehr });
	const meine = async (p: Person) =>
		(await p.ruf('/api/kinder')).d.kinder.map((k: { id: string }) => k.id).sort();

	it('verbindet genau dieses Kind, auch ein Geschwister in derselben Gruppe', async () => {
		const eins = (await link(w.gl, 'anna')).d.code;
		expect((await w.ohneRolle.ruf('/api/einladung/ansehen', { code: eins })).d).toMatchObject({
			kindname: 'anna'
		});
		expect((await annehmen(w.ohneRolle, eins)).status).toBe(200);
		expect(await meine(w.ohneRolle)).toEqual(['anna']);
		expect((await annehmen(w.ohneRolle, (await link(w.gl, 'ben')).d.code)).status).toBe(200);
		expect(await meine(w.ohneRolle)).toEqual(['anna', 'ben']);
		expect((await annehmen(w.ohneRolle, (await link(w.gl, 'ben')).d.code)).d.fehler).toBe(
			'schon-dabei'
		);
		// Keine Rolle in der Gruppe: Nur die Verknüpfung zählt.
		expect(await zahl("rollen WHERE zugang = 'z-ohneRolle'")).toBe(0);
	});
	it('ohne Kind gibt es für Familien und Mitglieder keinen Link, auch alte öffnen nichts', async () => {
		for (const rolle of ['eltern', 'jugend'])
			expect((await w.gl.ruf('/api/leitung/einladen', { rolle, gruppe: 'fuechse' })).d.fehler).toBe(
				'kind-waehlen'
			);
		const { code } = (await link(w.gl, 'anna')).d;
		await db.prepare('UPDATE einladungen SET kind = NULL').run();
		expect((await annehmen(w.ohneRolle, code)).status).toBe(404);
		expect(await zahl("rollen WHERE zugang = 'z-ohneRolle'")).toBe(0);
	});
	it('nur für Kinder der eigenen Gruppe', async () => {
		await kind('fremdkind', ['fremd'], { raum: 'anderer' });
		for (const [von, k, g] of [
			[w.andereGl, 'anna', 'fuechse'],
			[w.andereGl, 'anna', 'wichtel'],
			[w.gl, 'cleo', 'fuechse'],
			[w.admin, 'fremdkind', 'fuechse'],
			[w.admin, 'gibt-es-nicht', 'fuechse']
		] as const)
			expect((await link(von, k, 'eltern', g)).status).toBe(403);
		expect((await link(w.admin, 'anna', 'gl')).status).toBe(403);
	});
	it('gilt nicht mehr, wenn das Kind inzwischen gesperrt oder in einer anderen Gruppe ist', async () => {
		const a = (await link(w.gl, 'anna')).d.code;
		const b = (await link(w.gl, 'ben')).d.code;
		await w.gl.ruf('/api/kinder/sperren', {
			id: 'anna',
			stand: 1,
			gesperrt: true
		});
		await w.gl.ruf('/api/kinder/gruppe', {
			id: 'ben',
			gruppe: 'fuechse',
			dabei: false
		});
		for (const code of [a, b]) expect((await annehmen(w.ohneRolle, code)).status).toBe(404);
		expect(await meine(w.ohneRolle)).toEqual([]);
	});
	it('ein eigenes Konto gibt es erst ab 14 und nur einmal je Kind', async () => {
		await kind('klein', ['fuechse'], { geboren: tagVor(13) });
		await kind('gross', ['fuechse'], { geboren: tagVor(14) });
		expect((await link(w.gl, 'klein', 'jugend')).d.fehler).toBe('zu-jung');
		const codes = [
			(await link(w.gl, 'gross', 'jugend')).d.code,
			(await link(w.gl, 'gross', 'jugend')).d.code
		];
		expect((await annehmen(w.ohneRolle, codes[0])).status).toBe(200);
		expect((await annehmen(w.andereMutter, codes[1])).status).toBe(404);
		expect(await zahl("kind_konten WHERE kind = 'gross'")).toBe(1);
	});

	it('fragt Mitglieder ohne Geburtsdatum danach und trägt es ein, aber nie unter 14', async () => {
		await kind('ohne', ['fuechse']);
		await db.prepare("UPDATE kinder SET geburtsdatum = NULL WHERE id = 'ohne'").run();
		const code = (await link(w.gl, 'ohne', 'jugend')).d.code;
		expect((await annehmen(w.ohneRolle, code)).status).toBe(400);
		const jung = await annehmen(w.ohneRolle, code, {
			geburtsdatum: tagVor(13)
		});
		expect([jung.status, jung.d.fehler]).toEqual([409, 'zu-jung']);
		expect((await annehmen(w.ohneRolle, code, { geburtsdatum: tagVor(15) })).status).toBe(200);
		expect(await zahl(`kinder WHERE id = 'ohne' AND geburtsdatum = '${tagVor(15)}'`)).toBe(1);
	});
	it('Gruppen-Code als Mitglied: Datum ist Pflicht, die Leitung sieht es, das neue Kind bekommt es', async () => {
		const code = (await w.gl.ruf('/api/leitung/gruppencode', { gruppe: 'fuechse' })).d.code;
		const d = { als: 'jugend', vorname: 'Gero', nachname: 'Neu' };
		expect((await annehmen(w.ohneRolle, code, d)).status).toBe(400);
		expect((await annehmen(w.ohneRolle, code, { ...d, geburtsdatum: tagVor(13) })).d.fehler).toBe(
			'zu-jung'
		);
		expect((await annehmen(w.ohneRolle, code, { ...d, geburtsdatum: tagVor(18) })).status).toBe(
			200
		);
		const a = (await w.gl.ruf('/api/leitung')).d.anfragen.find(
			(x: { vorname: string }) => x.vorname === 'Gero'
		);
		expect(a.geburtsdatum).toBe(tagVor(18));
		await w.gl.ruf('/api/leitung/anfrage', { id: a.id, annehmen: true });
		expect(await zahl(`kinder WHERE vorname = 'Gero' AND geburtsdatum = '${tagVor(18)}'`)).toBe(1);
	});
	it('die eigene Angabe überschreibt nie ein Datum und sperrt keine verbundenen Eltern aus', async () => {
		for (const [id, geboren] of [
			['mitdatum', tagVor(15)],
			['miteltern', null]
		] as const) {
			await kind(id, ['fuechse']);
			await db.prepare('UPDATE kinder SET geburtsdatum = ?2 WHERE id = ?1').bind(id, geboren).run();
		}
		await annehmen(w.andereMutter, (await link(w.gl, 'miteltern')).d.code);
		for (const id of ['mitdatum', 'miteltern']) {
			const code = (await w.gl.ruf('/api/leitung/gruppencode', { gruppe: 'fuechse' })).d.code;
			await annehmen(w.ohneRolle, code, {
				als: 'jugend',
				vorname: id,
				nachname: 'Neu',
				geburtsdatum: tagVor(18)
			});
			const a = (await w.gl.ruf('/api/leitung')).d.anfragen.find(
				(x: { vorname: string }) => x.vorname === id
			);
			expect(
				(
					await w.gl.ruf('/api/leitung/anfrage', {
						id: a.id,
						annehmen: true,
						kind: id
					})
				).status
			).toBe(200);
		}
		expect(await zahl(`kinder WHERE id = 'mitdatum' AND geburtsdatum = '${tagVor(15)}'`)).toBe(1);
		expect(await zahl("kinder WHERE id = 'miteltern' AND geburtsdatum IS NULL")).toBe(1);
		expect(await meine(w.andereMutter)).toContain('miteltern');
	});

	const anfragen = async (vorname: string) => {
		const code = (await w.gl.ruf('/api/leitung/gruppencode', { gruppe: 'fuechse' })).d.code;
		const r = await annehmen(w.ohneRolle, code, {
			als: 'eltern',
			vorname,
			nachname: 'Neu'
		});
		expect(r.status).toBe(200);
		const { anfragen: alle } = (await w.gl.ruf('/api/leitung')).d;
		return alle.find((x: { vorname: string }) => x.vorname === vorname).id as string;
	};
	it('Gruppen-Code: bis zur Bestätigung kein Zugriff, danach entsteht das Kind', async () => {
		const ids = [await anfragen('Emil'), await anfragen('Fee')];
		expect(await meine(w.ohneRolle)).toEqual([]);
		for (const id of ids)
			expect((await w.gl.ruf('/api/leitung/anfrage', { id, annehmen: true })).status).toBe(200);
		const { kinder } = (await w.ohneRolle.ruf('/api/kinder')).d;
		expect(kinder.map((k: { vorname: string }) => k.vorname).sort()).toEqual(['Emil', 'Fee']);
		expect(kinder[0].gruppen).toEqual(['fuechse']);
	});
	it('gleicher Name verbindet nie von selbst, nur ein ausdrücklich gewähltes Kind', async () => {
		await db.prepare("UPDATE kinder SET nachname = 'Neu' WHERE id = 'anna'").run();
		const eins = await anfragen('anna');
		await w.gl.ruf('/api/leitung/anfrage', { id: eins, annehmen: true });
		expect(await meine(w.ohneRolle)).not.toContain('anna');
		const zwei = await anfragen('Annerl');
		for (const k of ['cleo', 'gibt-es-nicht'])
			expect(
				(
					await w.gl.ruf('/api/leitung/anfrage', {
						id: zwei,
						annehmen: true,
						kind: k
					})
				).status
			).toBe(403);
		await w.gl.ruf('/api/leitung/anfrage', {
			id: zwei,
			annehmen: true,
			kind: 'anna'
		});
		expect(await meine(w.ohneRolle)).toContain('anna');
	});
	it('zwei bestätigen gleichzeitig: Es entsteht nur ein Kind', async () => {
		const id = await anfragen('Emil');
		await Promise.all(
			[w.gl, w.admin].map((p) => p.ruf('/api/leitung/anfrage', { id, annehmen: true }))
		);
		expect(await zahl("kinder WHERE vorname = 'Emil'")).toBe(1);
		expect(await meine(w.ohneRolle)).toHaveLength(1);
	});
	it('Ablehnen lässt ein Konto mit verbundenem Kind bestehen', async () => {
		await annehmen(w.ohneRolle, (await link(w.gl, 'anna')).d.code);
		const id = await anfragen('Emil');
		await w.gl.ruf('/api/leitung/anfrage', { id, annehmen: false });
		expect(await meine(w.ohneRolle)).toEqual(['anna']);
	});
});
