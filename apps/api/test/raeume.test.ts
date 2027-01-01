import type { D1Database } from '@cloudflare/workers-types';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import app, { type Env } from '../src/index';
import { pruefwert, VERFAHREN } from '../src/konto';
import { alsBase64, ausBase64, pfefferAus } from '../src/krypto';
import { tabellenAnlegen } from './datenbank';

/*
 * Zwei Räume in einer Datenbank: Nichts aus dem einen darf im anderen wirken,
 * auch nicht mit Admin-Rechten und bekannter Kennung.
 */
const B = 'https://app.example';
const b64 = (n: number, laenge = 32) =>
	btoa(String.fromCharCode(...new Uint8Array(laenge).fill(n)));
let db: D1Database;
let env: Env;
let schliessen: () => Promise<void>;

beforeAll(async () => {
	const p = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
	db = p.env.DB;
	schliessen = p.dispose;
	env = { ALLOWED_ORIGIN: '', DB: db, PFEFFER: b64(9) };
	await tabellenAnlegen(db);
}, 60_000);
afterAll(() => schliessen());
beforeEach(async () => {
	await db.batch(
		['zugaenge', 'fehlversuche', 'kinder', 'zugriffe'].map((t) => db.prepare(`DELETE FROM ${t}`))
	);
	await db.prepare("DELETE FROM gruppen WHERE raum <> 'testdaten'").run();
});

function geraet() {
	let cookie = '';
	return async (pfad: string, daten?: unknown) => {
		const r = await app.request(
			B + pfad,
			{
				method: daten === undefined ? 'GET' : 'POST',
				headers: {
					Origin: B,
					'Content-Type': 'application/json',
					'CF-Connecting-IP': '10.0.0.1',
					...(cookie ? { Cookie: cookie } : {})
				},
				body: daten === undefined ? undefined : JSON.stringify(daten)
			},
			env
		);
		const neu = r.headers.get('set-cookie');
		if (neu) cookie = neu.split(';')[0];
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		return { status: r.status, d: (await r.json()) as Record<string, any> };
	};
}
type Ruf = ReturnType<typeof geraet>;
const staerken = () => db.prepare('UPDATE sitzungen SET stark = 1').run();

/** Konto direkt in der Datenbank, stark eingeloggt. `ursprung` ist ein Admin mit Ursprungs-Rolle. */
async function konto(raum: string, name: string, rolle: string | null) {
	const pfeffer = (await pfefferAus(env.PFEFFER!))!;
	const id = crypto.randomUUID();
	const email = `${name}@example.org`;
	const wert = alsBase64(await pruefwert(pfeffer, id, ausBase64(b64(1), 32)!));
	await db
		.prepare(
			`INSERT INTO zugaenge (id, email, raum, salz, verfahren, pruefwert, pfeffer, erstellt, testkonto, name)
			VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, ?7, 0, ?8)`
		)
		.bind(id, email, raum, b64(3, 16), JSON.stringify(VERFAHREN), wert, Date.now(), name)
		.run();
	if (rolle)
		await db
			.prepare('INSERT INTO rollen (zugang, art, erstellt, ursprung) VALUES (?1, ?2, ?3, ?4)')
			.bind(id, rolle === 'ursprung' ? 'admin' : rolle, Date.now(), rolle === 'ursprung' ? 1 : 0)
			.run();
	const ruf = geraet();
	expect((await ruf('/api/konto/einloggen', { email, schluessel: b64(1) })).status).toBe(200);
	await staerken();
	return { id, ruf };
}

/** Ein Raum mit Admin, einfachem Konto, Gruppe, Kind, Anfrage und Einladungen. */
async function raumMit(raum: string) {
	const admin = await konto(raum, `admin-${raum}`, 'ursprung');
	const gast = await konto(raum, `gast-${raum}`, null);
	const gruppe = (
		await admin.ruf('/api/kinder/gruppe/speichern', {
			name: 'Wichtel',
			symbol: '',
			alterVon: 6,
			alterBis: 8
		})
	).d.id as string;
	const kind = (await admin.ruf('/api/kinder/anlegen', { vorname: 'Lena', nachname: raum, gruppe }))
		.d.id as string;
	const einladen = async (rolle: string, mehr = {}) => {
		const r = await admin.ruf('/api/leitung/einladen', { rolle, ...mehr });
		expect(r.status).toBe(200);
		return r.d.code as string;
	};
	const codes = {
		leitung: await einladen('verantwortlich'),
		eltern: await einladen('eltern', { gruppe, kind }),
		gruppe: (await admin.ruf('/api/leitung/gruppencode', { gruppe })).d.code as string
	};
	const anfrage = crypto.randomUUID();
	await db
		.prepare(
			`INSERT INTO anfragen (id, zugang, art, gruppe, erstellt, vorname, nachname)
			VALUES (?1, ?2, 'eltern', ?3, ?4, 'Max', 'Muster')`
		)
		.bind(anfrage, gast.id, gruppe, Date.now())
		.run();
	const einladung = await db
		.prepare("SELECT id FROM einladungen WHERE raum = ?1 AND rolle = 'verantwortlich'")
		.bind(raum)
		.first<string>('id');
	return { raum, admin, gast, gruppe, kind, codes, anfrage, einladung: einladung! };
}

const TABELLEN = [
	'zugaenge',
	'rollen',
	'gruppen',
	'kinder',
	'kind_gruppen',
	'kind_konten',
	'einladungen',
	'anfragen',
	'passwort_links'
];
const abbild = async () =>
	JSON.stringify(
		(await db.batch(TABELLEN.map((t) => db.prepare(`SELECT * FROM ${t}`)))).map((r) => r.results)
	);

describe('Zwei Räume', () => {
	for (const [hier, dort] of [
		['testdaten', 'betrieb'],
		['betrieb', 'testdaten']
	])
		describe(`von ${hier} nach ${dort}`, () => {
			it('ein bestehendes Konto nimmt keine Einladung aus dem anderen Raum an', async () => {
				const a = await raumMit(hier);
				const b = await raumMit(dort);
				const vorher = await abbild();
				for (const wer of [a.admin, a.gast])
					for (const code of Object.values(b.codes)) {
						const r = await wer.ruf('/api/einladung/annehmen', {
							code,
							als: 'eltern',
							vorname: 'Lena',
							nachname: 'Muster'
						});
						expect([r.status, r.d.fehler]).toEqual([409, 'anderer-bereich']);
					}
				expect(await abbild()).toBe(vorher);
			});

			it('Admin-Rechte wirken nicht auf fremde Kennungen', async () => {
				const a = await raumMit(hier);
				const b = await raumMit(dort);
				const vorher = await abbild();
				const versuche: [string, Record<string, unknown>][] = [
					['/api/leitung/einladen', { rolle: 'gl', gruppe: b.gruppe }],
					['/api/leitung/einladen', { rolle: 'eltern', gruppe: b.gruppe, kind: b.kind }],
					['/api/leitung/einladen', { rolle: 'eltern', gruppe: a.gruppe, kind: b.kind }],
					['/api/leitung/gruppencode', { gruppe: b.gruppe }],
					['/api/leitung/zurueckziehen', { id: b.einladung }],
					['/api/leitung/anfrage', { id: b.anfrage, annehmen: true }],
					['/api/leitung/anfrage', { id: b.anfrage, annehmen: false }],
					['/api/leitung/anfrage', { id: a.anfrage, annehmen: true, kind: b.kind }],
					['/api/kinder/anlegen', { vorname: 'Lena', nachname: 'M', gruppe: b.gruppe }],
					['/api/kinder/name', { id: b.kind, vorname: 'X', nachname: 'Y', stand: 1 }],
					['/api/kinder/gruppe', { id: b.kind, gruppe: a.gruppe, dabei: true }],
					['/api/kinder/gruppe', { id: a.kind, gruppe: b.gruppe, dabei: true }],
					['/api/kinder/gruppe', { id: b.kind, gruppe: b.gruppe, dabei: false }],
					['/api/kinder/sperren', { id: b.kind, gesperrt: true, stand: 1 }],
					['/api/kinder/karte', { id: b.kind }],
					[
						'/api/kinder/gruppe/speichern',
						{ id: b.gruppe, name: 'X', symbol: '', alterVon: 1, alterBis: 2, stand: 1 }
					]
				];
				for (const [pfad, d] of versuche) {
					const r = await a.admin.ruf(pfad, d);
					expect([pfad, r.status >= 400 && r.status < 500]).toEqual([pfad, true]);
				}
				expect(await abbild()).toBe(vorher);
			});

			it('Listen zeigen nur den eigenen Raum', async () => {
				const a = await raumMit(hier);
				const b = await raumMit(dort);
				const liste = JSON.stringify([
					(await a.admin.ruf('/api/leitung')).d,
					(await a.admin.ruf('/api/kinder')).d
				]);
				expect(liste).toContain(a.kind);
				for (const fremd of [b.kind, b.gruppe, b.admin.id, b.gast.id, b.anfrage, b.einladung])
					expect(liste).not.toContain(fremd);
			});
		});

	it('ein neues Konto landet im Raum seiner Einladung', async () => {
		const b = await raumMit('betrieb');
		const r = await geraet()('/api/einladung/registrieren', {
			code: b.codes.leitung,
			name: 'Neu',
			email: 'neu@example.org',
			salz: b64(4, 16),
			schluessel: b64(2)
		});
		expect(r.status).toBe(200);
		const z = await db
			.prepare("SELECT raum, testkonto FROM zugaenge WHERE email = 'neu@example.org'")
			.first();
		expect(z).toEqual({ raum: 'betrieb', testkonto: 0 });
	});
});

describe('Admin-Rechte', () => {
	const schluessel = b64(1);
	const passkey = (id: string) =>
		db
			.prepare(
				"INSERT INTO passkeys (id, zugang, schluessel, zaehler, wege, name, erstellt) VALUES (?1, ?1, '', 0, '[]', '', 0)"
			)
			.bind(id)
			.run();
	const admins = async () =>
		(
			await db
				.prepare(
					"SELECT z.name FROM rollen r JOIN zugaenge z ON z.id = r.zugang WHERE r.art = 'admin' ORDER BY z.name"
				)
				.all<{ name: string }>()
		).results
			.map((x) => x.name)
			.join();

	it('gibt es nur für abgesicherte Leitung, mit eigener Bestätigung und mit Protokoll', async () => {
		const a = await konto('betrieb', 'anna', 'ursprung');
		const b = await konto('betrieb', 'bert', 'verantwortlich');
		const gast = await konto('betrieb', 'gast', null);
		await passkey(gast.id);
		const geben = (id: string, mehr = {}) =>
			a.ruf('/api/leitung/admin', { id, an: true, schluessel, ...mehr });
		expect(await geben(b.id)).toEqual({ status: 409, d: { fehler: 'konto-ungeschuetzt' } });
		await passkey(b.id);
		expect((await geben(b.id, { schluessel: b64(2) })).status).toBe(401);
		expect((await geben(b.id, { an: 'ja' })).status).toBe(400);
		expect((await geben(gast.id)).status).toBe(403);
		expect((await b.ruf('/api/leitung/admin', { id: b.id, an: true, schluessel })).status).toBe(
			403
		);
		expect(await admins()).toBe('anna');
		expect((await geben(b.id)).status).toBe(200);
		expect(await admins()).toBe('anna,bert');
		expect((await a.ruf('/api/leitung/admin', { id: a.id, an: false, schluessel })).status).toBe(
			403
		);
		expect(await db.prepare('SELECT aktion, zugang, von FROM konto_protokoll').first()).toEqual({
			aktion: 'admin-gegeben',
			zugang: b.id,
			von: a.id
		});
	});

	it('ohne Adminrechte gelten die eigenen Passwort-Links und Leitungs-Einladungen nicht mehr', async () => {
		const a = await konto('betrieb', 'anna', 'ursprung');
		const b = await konto('betrieb', 'bert', 'admin');
		const gast = await konto('betrieb', 'gast', null);
		const ausstellen = async (wer: typeof a) => ({
			link: (await wer.ruf('/api/leitung/passwort-link', { id: gast.id, schluessel })).d
				.code as string,
			rolle: (await wer.ruf('/api/leitung/einladen', { rolle: 'minis' })).d.code as string
		});
		const gilt = async (x: { link: string; rolle: string }) => [
			(await geraet()('/api/neues-passwort/ansehen', { code: x.link })).status,
			(await geraet()('/api/einladung/ansehen', { code: x.rolle })).status
		];
		const vonBert = await ausstellen(b);
		expect(await gilt(vonBert)).toEqual([200, 200]);
		const weg = { id: b.id, an: false, schluessel };
		expect((await a.ruf('/api/leitung/admin', weg)).status).toBe(200);
		expect(await gilt(vonBert)).toEqual([404, 404]);
		const vonAnna = await ausstellen(a);
		expect((await a.ruf('/api/leitung/admin', weg)).status).toBe(403);
		expect(await gilt(vonAnna)).toEqual([200, 200]);
	});

	it('ein Ursprungs-Admin gewinnt gegen einen Admin, der ihn gleichzeitig entfernen will', async () => {
		for (const art of ['admin', 'entfernen'] as const) {
			await db.prepare('DELETE FROM zugaenge').run();
			const a = await konto('betrieb', 'anna', 'ursprung');
			const b = await konto('betrieb', 'bert', 'admin');
			const r = await Promise.all([
				a.ruf(`/api/leitung/${art}`, { id: b.id, an: false, schluessel }),
				b.ruf(`/api/leitung/${art}`, { id: a.id, an: false, schluessel })
			]);
			expect(
				r.map((x) => x.status === 200),
				art
			).toEqual([true, false]);
			expect(await admins(), art).toBe('anna');
		}
	});

	it('Admin-Rechte, Passwort-Link und Löschen wirken nie im anderen Bereich', async () => {
		const a = await konto('testdaten', 'anna', 'ursprung');
		const b = await konto('betrieb', 'bert', 'verantwortlich');
		const chef = await konto('betrieb', 'chef', 'admin');
		await passkey(b.id);
		const vorher = await abbild();
		for (const [pfad, id, an] of [
			['admin', b.id, true],
			['admin', chef.id, false],
			['passwort-link', b.id, undefined],
			['entfernen', b.id, undefined]
		] as const)
			expect((await a.ruf(`/api/leitung/${pfad}`, { id, an, schluessel })).status, pfad).toBe(403);
		expect(await abbild()).toBe(vorher);
	});
});

describe('Ursprungs-Admin', () => {
	const schluessel = b64(1);
	const schuetzen = (id: string) =>
		db
			.prepare(
				"INSERT INTO passkeys (id, zugang, schluessel, zaehler, wege, name, erstellt) VALUES (?1, ?1, '', 0, '[]', '', 0)"
			)
			.bind(id)
			.run();
	const arten = async (id: string) =>
		(
			await db
				.prepare('SELECT art, ursprung FROM rollen WHERE zugang = ?1 ORDER BY art')
				.bind(id)
				.all<{ art: string; ursprung: number }>()
		).results.map((x) => (x.ursprung ? 'ursprung' : x.art));
	const letzte = () =>
		db
			.prepare("SELECT aktion FROM konto_protokoll WHERE aktion LIKE 'ursprung%'")
			.first<string>('aktion');
	type K = Awaited<ReturnType<typeof konto>>;
	const geben = (wer: K, id: string, modus: string, mehr = {}) =>
		wer.ruf('/api/leitung/ursprung', { id, modus, schluessel, ...mehr });
	const abgeben = (wer: K) => wer.ruf('/api/leitung/ursprung/abgeben', { schluessel });

	it('ein normaler Admin kommt weder an ihn noch an andere Admins heran', async () => {
		const chef = await konto('betrieb', 'chef', 'ursprung');
		const zwei = await konto('betrieb', 'zwei', 'ursprung');
		const a = await konto('betrieb', 'anna', 'admin');
		const b = await konto('betrieb', 'bert', 'admin');
		const v = await konto('betrieb', 'vera', 'verantwortlich');
		await schuetzen(v.id);
		await schuetzen(b.id);
		const vorher = await abbild();
		const wege = (id: string) =>
			[
				['admin', { id, an: false }],
				['entfernen', { id }],
				['passwort-link', { id }],
				['rollen', { id, rollen: [{ art: 'gl', gruppe: '' }] }],
				['rollen', { id, rollen: [{ art: 'minis', gruppe: '' }] }],
				['ursprung', { id, modus: 'ersetzen' }]
			] as const;
		for (const ziel of [chef, zwei, b])
			for (const [pfad, d] of wege(ziel.id))
				expect(
					(await a.ruf(`/api/leitung/${pfad}`, { ...d, schluessel })).status,
					pfad
				).toBeGreaterThanOrEqual(400);
		expect((await a.ruf('/api/leitung/admin', { id: v.id, an: true, schluessel })).status).toBe(
			403
		);
		expect((await abgeben(a)).status).toBe(403);
		// Auch ein zweiter Ursprungs-Admin nimmt dem ersten nichts.
		for (const [pfad, d] of wege(chef.id))
			expect(
				(await zwei.ruf(`/api/leitung/${pfad}`, { ...d, schluessel })).status,
				pfad
			).toBeGreaterThanOrEqual(400);
		expect(await abbild()).toBe(vorher);
		expect(await db.prepare('SELECT count(*) AS n FROM konto_protokoll').first('n')).toBe(0);
	}, 40_000);

	it('nimmt einem Admin die Rechte: Er bleibt verantwortlich, offene Links gelten nicht mehr', async () => {
		const chef = await konto('betrieb', 'chef', 'ursprung');
		const a = await konto('betrieb', 'anna', 'admin');
		expect((await chef.ruf('/api/leitung/passwort-link', { id: a.id, schluessel })).status).toBe(
			200
		);
		expect((await chef.ruf('/api/leitung/admin', { id: a.id, an: false, schluessel })).status).toBe(
			200
		);
		expect(await arten(a.id)).toEqual(['verantwortlich']);
		expect(await db.prepare('SELECT count(*) AS n FROM passwort_links').first('n')).toBe(0);
	});

	it('gibt die Rolle zusätzlich oder als Ersatz weiter, nur an abgesicherte Admins', async () => {
		const chef = await konto('betrieb', 'chef', 'ursprung');
		const a = await konto('betrieb', 'anna', 'admin');
		const v = await konto('betrieb', 'vera', 'verantwortlich');
		const fremd = await konto('testdaten', 'fremd', 'admin');
		for (const x of [v, fremd]) await schuetzen(x.id);
		expect((await geben(chef, a.id, 'zusaetzlich')).status).toBe(403);
		await schuetzen(a.id);
		for (const r of [
			await geben(chef, a.id, 'zusaetzlich', { schluessel: b64(2) }),
			await geben(chef, a.id, 'irgendwie'),
			await geben(chef, v.id, 'ersetzen'),
			await geben(chef, fremd.id, 'ersetzen'),
			await geben(chef, chef.id, 'ersetzen')
		])
			expect(r.status).toBeGreaterThanOrEqual(400);
		expect([await arten(chef.id), await arten(a.id)]).toEqual([['ursprung'], ['admin']]);

		await chef.ruf('/api/leitung/passwort-link', { id: a.id, schluessel });
		expect((await geben(chef, a.id, 'zusaetzlich')).status).toBe(200);
		expect(await letzte()).toBe('ursprung-hinzugefuegt');
		expect([await arten(chef.id), await arten(a.id)]).toEqual([['ursprung'], ['ursprung']]);
		expect(await db.prepare('SELECT count(*) AS n FROM passwort_links').first('n')).toBe(0);
		// Wer es schon ist, nimmt sie dem anderen auch über „ersetzen“ nicht ab.
		expect((await geben(chef, a.id, 'ersetzen')).status).toBe(403);
		expect(await arten(chef.id)).toEqual(['ursprung']);

		await db.prepare('UPDATE rollen SET ursprung = 0 WHERE zugang = ?1').bind(a.id).run();
		await db.prepare('DELETE FROM konto_protokoll').run();
		expect((await geben(chef, a.id, 'ersetzen')).status).toBe(200);
		expect(await letzte()).toBe('ursprung-weitergegeben');
		expect([await arten(chef.id), await arten(a.id)]).toEqual([['admin'], ['ursprung']]);
	}, 40_000);

	it('abgeben geht nur, solange einer im selben Raum bleibt, auch gleichzeitig', async () => {
		const a = await konto('betrieb', 'anna', 'ursprung');
		await konto('testdaten', 'fremd', 'ursprung');
		expect(await abgeben(a)).toEqual({ status: 409, d: { fehler: 'letzter-ursprung' } });
		const b = await konto('betrieb', 'bert', 'ursprung');
		const r = await Promise.all([abgeben(a), abgeben(b)]);
		expect(r.map((x) => x.status).sort()).toEqual([200, 409]);
		expect([...(await arten(a.id)), ...(await arten(b.id))].sort()).toEqual(['admin', 'ursprung']);
	});
});

describe('Rollen bestehender Konten', () => {
	const rollenVon = async (id: string) =>
		(
			await db
				.prepare("SELECT art || ':' || gruppe AS r FROM rollen WHERE zugang = ?1 ORDER BY 1")
				.bind(id)
				.all<{ r: string }>()
		).results.map((x) => x.r);
	const protokoll = () =>
		db
			.prepare("SELECT count(*) AS n FROM konto_protokoll WHERE aktion = 'rollen-geaendert'")
			.first<number>('n');
	const setzen = (wer: { ruf: Ruf }, id: string, rollen: unknown, mehr = {}) =>
		wer.ruf('/api/leitung/rollen', { id, rollen, schluessel: b64(1), ...mehr });

	it('Gruppenleitung geben, wechseln und nehmen; andere Rollen bleiben', async () => {
		const { admin, gast, gruppe } = await raumMit('betrieb');
		const zwei = (
			await admin.ruf('/api/kinder/gruppe/speichern', {
				name: 'Adler',
				symbol: '',
				alterVon: 9,
				alterBis: 11
			})
		).d.id as string;
		await db
			.prepare("INSERT INTO rollen (zugang, art, gruppe, erstellt) VALUES (?1, 'eltern', ?2, 1)")
			.bind(gast.id, gruppe)
			.run();
		const gl = (g: string) => ({ art: 'gl', gruppe: g });
		const minis = { art: 'minis', gruppe: '' };
		expect((await setzen(admin, gast.id, [gl(gruppe), minis])).status).toBe(200);
		expect(await rollenVon(gast.id)).toEqual([`eltern:${gruppe}`, `gl:${gruppe}`, 'minis:']);
		// Noch einmal dasselbe ändert nichts und steht nicht doppelt im Protokoll.
		await setzen(admin, gast.id, [gl(gruppe), minis]);
		expect(await protokoll()).toBe(1);

		await staerken();
		expect((await gast.ruf('/api/leitung/gruppencode', { gruppe })).status).toBe(200);
		const codes = () =>
			db
				.prepare('SELECT count(*) AS n FROM einladungen WHERE von = ?1')
				.bind(gast.id)
				.first<number>('n');
		expect(await codes()).toBe(1);
		expect((await setzen(admin, gast.id, [gl(zwei)])).status).toBe(200);
		expect(await rollenVon(gast.id)).toEqual([`eltern:${gruppe}`, `gl:${zwei}`]);
		expect(await codes()).toBe(0);
		expect((await gast.ruf('/api/leitung/gruppencode', { gruppe })).status).toBe(403);

		expect((await setzen(admin, gast.id, [])).status).toBe(200);
		expect(await rollenVon(gast.id)).toEqual([`eltern:${gruppe}`]);
		expect(await protokoll()).toBe(3);
	});

	it('nur der Admin, mit Bestätigung, bei sich selbst nichts Höheres und nie Admin-Rechte', async () => {
		const { admin, gast, gruppe } = await raumMit('betrieb');
		const chef = await konto('betrieb', 'verantwortlich', 'verantwortlich');
		const fremd = await raumMit('testdaten');
		const vorher = await abbild();
		const v = [{ art: 'verantwortlich', gruppe: '' }];
		for (const r of [
			await setzen(chef, gast.id, v),
			await setzen(chef, gast.id, [{ art: 'minis', gruppe: '' }]),
			await setzen(chef, admin.id, []),
			await setzen(gast, gast.id, v),
			await setzen(admin, admin.id, v),
			await setzen(admin, fremd.gast.id, v),
			await setzen(admin, gast.id, [{ art: 'gl', gruppe: fremd.gruppe }]),
			await setzen(admin, gast.id, v, { schluessel: b64(2) }),
			await setzen(admin, gast.id, [{ art: 'admin', gruppe: '' }]),
			await setzen(admin, gast.id, [{ art: 'eltern', gruppe }]),
			await setzen(admin, gast.id, [{ art: 'gl', gruppe: '' }]),
			await setzen(admin, gast.id, [{ art: 'minis', gruppe }]),
			await setzen(admin, gast.id, 'gl')
		])
			expect(r.status >= 400 && r.status < 500).toBe(true);
		expect(await abbild()).toBe(vorher);
		expect(await protokoll()).toBe(0);
	});

	it('ein Admin teilt sich selbst Gruppen und Minis zu, auch als Ursprungs-Admin, sonst nichts', async () => {
		const { admin, gast, gruppe } = await raumMit('betrieb');
		const zweiter = await konto('betrieb', 'anna', 'admin');
		const chef = await konto('betrieb', 'vera', 'verantwortlich');
		const meine = [
			{ art: 'gl', gruppe },
			{ art: 'minis', gruppe: '' }
		];
		const v = { art: 'verantwortlich', gruppe: '' };
		for (const wer of [admin, zweiter]) {
			expect((await setzen(wer, wer.id, meine)).status).toBe(200);
			expect(await rollenVon(wer.id)).toEqual(['admin:', `gl:${gruppe}`, 'minis:']);
			expect((await setzen(wer, wer.id, [...meine, v])).status).toBe(403);
		}
		expect(await protokoll()).toBe(2);
		const ursprung = () =>
			db
				.prepare("SELECT ursprung FROM rollen WHERE zugang = ?1 AND art = 'admin'")
				.bind(admin.id)
				.first('ursprung');
		expect(await ursprung()).toBe(1);
		// Von außen kommt weiterhin niemand an den Ursprungs-Admin heran.
		expect((await setzen(zweiter, admin.id, [])).status).toBe(403);
		expect((await setzen(chef, chef.id, [v, ...meine])).status).toBe(403);
		expect((await setzen(gast, gast.id, meine)).status).toBe(403);
		expect((await setzen(admin, admin.id, [])).status).toBe(200);
		expect(await rollenVon(admin.id)).toEqual(['admin:']);
		expect(await ursprung()).toBe(1);

		// Wer schon verantwortlich ist, bleibt es dabei.
		await db
			.prepare(
				"INSERT INTO rollen (zugang, art, gruppe, erstellt) VALUES (?1, 'verantwortlich', '', 1)"
			)
			.bind(admin.id)
			.run();
		expect((await setzen(admin, admin.id, meine)).status).toBe(403);
		expect((await setzen(admin, admin.id, [v, ...meine])).status).toBe(200);
		expect(await rollenVon(admin.id)).toEqual([
			'admin:',
			`gl:${gruppe}`,
			'minis:',
			'verantwortlich:'
		]);
	}, 40_000);

	it('Verantwortliche ändern nur Gruppenleitung und Minis, und sehen nur, wer mitleitet', async () => {
		const { admin, gast, gruppe } = await raumMit('betrieb');
		const chef = await konto('betrieb', 'vera', 'verantwortlich');
		const zweite = await konto('betrieb', 'vroni', 'verantwortlich');
		const gl = await konto('betrieb', 'gerda', 'minis');
		await db
			.prepare("INSERT INTO rollen (zugang, art, gruppe, erstellt) VALUES (?1, 'eltern', ?2, 1)")
			.bind(gl.id, gruppe)
			.run();
		expect((await setzen(chef, gl.id, [{ art: 'gl', gruppe }])).status).toBe(200);
		expect(await rollenVon(gl.id)).toEqual([`eltern:${gruppe}`, `gl:${gruppe}`]);
		for (const [id, rollen] of [
			[gl.id, [{ art: 'verantwortlich', gruppe: '' }]],
			[zweite.id, []],
			[admin.id, []]
		] as const)
			expect((await setzen(chef, id, rollen)).status).toBe(403);
		const sicht = (await chef.ruf('/api/leitung')).d;
		expect(sicht).toMatchObject({ admin: false, verwaltet: true, ursprung: false });
		type Zeile = { id: string; email: string; rollen: { art: string }[]; ursprung: boolean };
		const konten = sicht.konten as Zeile[];
		expect(konten.some((k) => k.id === gast.id)).toBe(false);
		expect(konten.every((k) => k.email === '')).toBe(true);
		expect(konten.find((k) => k.id === gl.id)!.rollen.map((x) => x.art)).toEqual(['gl']);
		expect(konten.find((k) => k.id === admin.id)!.ursprung).toBe(true);
		expect((await gl.ruf('/api/leitung')).d.konten).toEqual([]);
		// Ganz aus der Leitung nehmen geht, zurückholen dann nur noch der Admin.
		expect((await setzen(chef, gl.id, [])).status).toBe(200);
		expect((await setzen(chef, gl.id, [{ art: 'gl', gruppe }])).status).toBe(403);
	}, 40_000);
});

describe('Rechte einer Gruppenleitung einschränken', () => {
	const entzogen = async (id: string) =>
		(
			await db
				.prepare('SELECT recht FROM entzogene_rechte WHERE zugang = ?1 ORDER BY recht')
				.bind(id)
				.all<{ recht: string }>()
		).results.map((x) => x.recht);
	const protokoll = () =>
		db
			.prepare("SELECT count(*) AS n FROM konto_protokoll WHERE aktion = 'rechte-geaendert'")
			.first<number>('n');
	const setzen = (wer: { ruf: Ruf }, id: string, rechte: unknown, mehr = {}) =>
		wer.ruf('/api/leitung/rechte', {
			id,
			entzogen: rechte,
			schluessel: b64(1),
			...mehr
		});
	const rollen = (wer: { ruf: Ruf }, id: string, liste: unknown) =>
		wer.ruf('/api/leitung/rollen', { id, rollen: liste, schluessel: b64(1) });
	async function mitGl() {
		const welt = await raumMit('betrieb');
		const gl = [{ art: 'gl', gruppe: welt.gruppe }];
		expect((await rollen(welt.admin, welt.gast.id, gl)).status).toBe(200);
		await staerken();
		return { ...welt, gl };
	}

	it('nehmen und zurückgeben, mit Protokoll nur bei einer Änderung', async () => {
		const { admin, gast } = await mitGl();
		expect((await setzen(admin, gast.id, ['planen', 'abzeichen', 'planen'])).status).toBe(200);
		expect(await entzogen(gast.id)).toEqual(['abzeichen', 'planen']);
		expect((await gast.ruf('/api/konto')).d.entzogen.sort()).toEqual(['abzeichen', 'planen']);
		const sicht = (await admin.ruf('/api/leitung')).d.konten as {
			id: string;
			entzogen: string[];
		}[];
		expect(sicht.find((k) => k.id === gast.id)!.entzogen.sort()).toEqual(['abzeichen', 'planen']);
		await setzen(admin, gast.id, ['abzeichen', 'planen']);
		expect(await protokoll()).toBe(1);
		expect((await setzen(admin, gast.id, [])).status).toBe(200);
		expect(await entzogen(gast.id)).toEqual([]);
		expect(await protokoll()).toBe(2);
	});

	it('nur der Admin, mit Bestätigung, nur bei Gruppenleitungen im eigenen Raum', async () => {
		const { admin, gast, gruppe } = await mitGl();
		const chef = await konto('betrieb', 'vera', 'verantwortlich');
		const zweiter = await konto('betrieb', 'anna', 'admin');
		const minis = await konto('betrieb', 'mina', 'minis');
		const fremd = await raumMit('testdaten');
		await rollen(fremd.admin, fremd.gast.id, [{ art: 'gl', gruppe: fremd.gruppe }]);
		await rollen(admin, admin.id, [{ art: 'gl', gruppe }]);
		await staerken();
		for (const r of [
			await setzen(chef, gast.id, ['planen']),
			await setzen(gast, gast.id, ['planen']),
			await setzen(admin, admin.id, ['planen']),
			await setzen(zweiter, admin.id, ['planen']),
			await setzen(admin, chef.id, ['planen']),
			await setzen(admin, minis.id, ['planen']),
			await setzen(admin, fremd.gast.id, ['planen']),
			await setzen(admin, gast.id, ['planen'], { schluessel: b64(2) }),
			await setzen(admin, gast.id, ['ansehen']),
			await setzen(admin, gast.id, 'planen')
		])
			expect(r.status >= 400 && r.status < 500).toBe(true);
		expect(await db.prepare('SELECT count(*) AS n FROM entzogene_rechte').first('n')).toBe(0);
		expect(await protokoll()).toBe(0);
	}, 40_000);

	it('ohne „aufnehmen“ gelten eigene Codes nicht weiter und es gibt keine neuen', async () => {
		const { admin, gast, gruppe } = await mitGl();
		const code = async () => (await gast.ruf('/api/leitung/gruppencode', { gruppe })).status;
		const offen = () =>
			db.prepare('SELECT count(*) AS n FROM einladungen WHERE von = ?1').bind(gast.id).first('n');
		expect(await code()).toBe(200);
		await setzen(admin, gast.id, ['planen']);
		expect(await offen()).toBe(1);
		await setzen(admin, gast.id, ['aufnehmen']);
		expect(await offen()).toBe(0);
		expect(await code()).toBe(403);
		expect((await gast.ruf('/api/leitung')).status).toBe(200);
	});

	it('Verantwortliche heben nichts auf, erst die höhere Rolle beendet die Einschränkung', async () => {
		const { admin, gast, gl } = await mitGl();
		const chef = await konto('betrieb', 'vera', 'verantwortlich');
		await staerken();
		await setzen(admin, gast.id, ['planen']);
		// Über den Umweg „nur Minis“ und wieder zurück kommt das Recht nicht wieder.
		expect((await rollen(chef, gast.id, [{ art: 'minis', gruppe: '' }])).status).toBe(200);
		expect((await rollen(chef, gast.id, gl)).status).toBe(200);
		expect(await entzogen(gast.id)).toEqual(['planen']);
		const v = { art: 'verantwortlich', gruppe: '' };
		expect((await rollen(admin, gast.id, [...gl, v])).status).toBe(200);
		expect(await entzogen(gast.id)).toEqual([]);
	}, 40_000);

	it('auch ein Einladungs-Link zur höheren Rolle beendet die Einschränkung', async () => {
		const { admin, gast } = await mitGl();
		await setzen(admin, gast.id, ['planen']);
		const { code } = (await admin.ruf('/api/leitung/einladen', { rolle: 'verantwortlich' })).d;
		expect((await gast.ruf('/api/einladung/annehmen', { code })).status).toBe(200);
		expect(await entzogen(gast.id)).toEqual([]);
	});
});
