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

/** Konto direkt in der Datenbank, stark eingeloggt. */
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
			.prepare('INSERT INTO rollen (zugang, art, erstellt) VALUES (?1, ?2, ?3)')
			.bind(id, rolle, Date.now())
			.run();
	const ruf = geraet();
	expect((await ruf('/api/konto/einloggen', { email, schluessel: b64(1) })).status).toBe(200);
	await staerken();
	return { id, ruf };
}

/** Ein Raum mit Admin, einfachem Konto, Gruppe, Kind, Anfrage und Einladungen. */
async function raumMit(raum: string) {
	const admin = await konto(raum, `admin-${raum}`, 'admin');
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
