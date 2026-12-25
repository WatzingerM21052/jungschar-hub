import type { D1Database } from '@cloudflare/workers-types';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import app, { type Env } from '../src/index';
import { tabellenAnlegen } from './datenbank';
import { testkontoAnlegen } from './testkonto';

const B = 'https://app.example';
const b64 = (n: number, laenge = 32) =>
	btoa(String.fromCharCode(...new Uint8Array(laenge).fill(n)));
const ALT = 'alt@example.org';
const NEU = 'neu@example.org';
const RICHTIG = b64(1);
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
	await db.batch(['zugaenge', 'fehlversuche'].map((t) => db.prepare(`DELETE FROM ${t}`)));
	await testkontoAnlegen(db, env.PFEFFER!, { email: ALT, salz: b64(3, 16), schluessel: RICHTIG });
});

const post = (pfad: string, d: unknown, cookie = '') =>
	app.request(
		B + pfad,
		{
			method: 'POST',
			headers: { Origin: B, 'Content-Type': 'application/json', Cookie: cookie },
			body: JSON.stringify(d)
		},
		env
	);
const einloggen = (email: string) => post('/api/konto/einloggen', { email, schluessel: RICHTIG });
const cookieVon = async (email: string) =>
	(await einloggen(email)).headers.get('set-cookie')!.split(';')[0];
const status = async (cookie: string) =>
	(await app.request(`${B}/api/konto`, { headers: { Cookie: cookie } }, env)).status;
const aendern = (cookie: string, neueEmail: unknown, schluessel = RICHTIG) =>
	post('/api/konto/email', { schluessel, neueEmail }, cookie);
const adressen = async () =>
	(await db.prepare('SELECT email FROM zugaenge ORDER BY email').all<{ email: string }>()).results
		.map((x) => x.email)
		.join();

describe('E-Mail des Testkontos ändern', () => {
	it('gilt sofort mit demselben Passwort, andere Geräte sind ausgeloggt', async () => {
		const [hier, dort] = [await cookieVon(ALT), await cookieVon(ALT)];
		const r = await aendern(hier, '  NEU@example.org ');
		expect([r.status, await r.json()]).toEqual([200, { email: NEU }]);
		expect([await status(hier), await status(dort)]).toEqual([200, 401]);
		expect((await einloggen(NEU)).status).toBe(200);
		expect((await einloggen(ALT)).status).toBe(401);
	});
	it('braucht Sitzung, richtiges Passwort und eine gültige Adresse', async () => {
		const hier = await cookieVon(ALT);
		expect((await aendern('', NEU)).status).toBe(401);
		expect((await aendern(hier, NEU, b64(2))).status).toBe(401);
		expect((await aendern(hier, 'keine')).status).toBe(400);
		expect(await adressen()).toBe(ALT);
	});
	it('mit zweitem Faktor reicht das Passwort allein nicht', async () => {
		const hier = await cookieVon(ALT);
		await db
			.prepare(
				"INSERT INTO zweite_faktoren (zugang, geheimnis, pfeffer, erstellt, aktiv_seit) SELECT id, 'x', 1, 1, 1 FROM zugaenge"
			)
			.run();
		expect((await aendern(hier, NEU)).status).toBe(401);
		expect(await adressen()).toBe(ALT);
	});
	it('nimmt keine vergebene Adresse und gilt nicht für andere Konten', async () => {
		const hier = await cookieVon(ALT);
		await db
			.prepare(
				`INSERT INTO zugaenge (id, email, raum, salz, verfahren, pruefwert, pfeffer, erstellt, testkonto, name)
				SELECT 'b', ?1, 'betrieb', salz, verfahren, pruefwert, pfeffer, erstellt, 0, 'B' FROM zugaenge`
			)
			.bind(NEU)
			.run();
		expect((await aendern(hier, NEU)).status).toBe(409);
		await db.prepare('UPDATE zugaenge SET testkonto = 0').run();
		expect((await aendern(hier, 'dritte@example.org')).status).toBe(403);
		expect(await adressen()).toBe(`${ALT},${NEU}`);
	});
});
