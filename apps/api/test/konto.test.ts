import type { D1Database } from '@cloudflare/workers-types';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { anschluss } from '../src/bremse';
import app, { type Env } from '../src/index';
import { emailForm, HOECHSTENS_MS, RUHE_MS, VERFAHREN } from '../src/konto';
import { tabellenAnlegen } from './datenbank';

const CODE = 'nur-fuer-diese-tests-1234';
const B = 'https://app.example';
const EMAIL = 'test@example.org';
const b64 = (n: number, laenge = 32) =>
	btoa(String.fromCharCode(...new Uint8Array(laenge).fill(n)));
const RICHTIG = b64(1);
const FALSCH = b64(2);
let db: D1Database;
let env: Env;
let schliessen: () => Promise<void>;

beforeAll(async () => {
	const p = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
	db = p.env.DB;
	schliessen = p.dispose;
	env = { ALLOWED_ORIGIN: '', DB: db, TESTCODE: CODE, PFEFFER: b64(9) };
	await tabellenAnlegen(db);
}, 60_000);
afterAll(() => schliessen());
beforeEach(async () => {
	vi.useRealTimers();
	await db.batch(
		[
			'sitzungen',
			'halbe_anmeldungen',
			'notfallcodes',
			'zweite_faktoren',
			'zugaenge',
			'fehlversuche',
			'saetze',
			'raeume'
		].map((t) => db.prepare(`DELETE FROM ${t}`))
	);
});

type Mehr = {
	cookie?: string;
	ip?: string;
	kopf?: Record<string, string>;
	e?: Env;
};
const post = (
	pfad: string,
	daten: unknown,
	{ cookie, ip = '10.0.0.1', kopf = {}, e = env }: Mehr = {}
) =>
	app.request(
		B + pfad,
		{
			method: 'POST',
			headers: {
				Origin: B,
				'Content-Type': 'application/json',
				'CF-Connecting-IP': ip,
				...(cookie ? { Cookie: cookie } : {}),
				...kopf
			},
			body: JSON.stringify(daten)
		},
		e
	);
const einrichten = (mehr: Mehr = {}, schluessel = RICHTIG, email = EMAIL) =>
	post(
		'/api/konto/einrichten',
		{ email, salz: b64(3, 16), schluessel },
		{ ...mehr, kopf: { Authorization: `Bearer ${CODE}`, ...mehr.kopf } }
	);
const einloggen = (schluessel = RICHTIG, mehr: Mehr = {}, email = EMAIL) =>
	post('/api/konto/einloggen', { email, schluessel }, mehr);
const cookieAus = (r: Response) => r.headers.get('set-cookie')!.split(';')[0];
const wer = (cookie: string) => app.request(`${B}/api/konto`, { headers: { Cookie: cookie } }, env);

describe('Testkonto einrichten', () => {
	it('nur mit dem Test-Code', async () => {
		expect((await einrichten({ kopf: { Authorization: 'Bearer falsch' } })).status).toBe(401);
		expect((await post('/api/konto/einrichten', {})).status).toBe(401);
		expect((await einrichten()).status).toBe(200);
	});
	it('noch einmal: ersetzt das Konto und beendet alle Sitzungen', async () => {
		const alt = cookieAus(await einrichten());
		const neu = cookieAus(await einrichten({}, FALSCH, 'neu@example.org'));
		expect((await wer(alt)).status).toBe(401);
		expect(await (await wer(neu)).json()).toMatchObject({ email: 'neu@example.org' });
		expect(await db.prepare('SELECT count(*) AS n FROM zugaenge').first('n')).toBe(1);
		expect((await einloggen(RICHTIG)).status).toBe(401);
	});
	it('ohne oder mit zu kurzem Geheimnis geht nichts', async () => {
		for (const PFEFFER of [undefined, btoa('kurz')]) {
			const e = { ...env, PFEFFER };
			expect((await einrichten({ e })).status).toBe(503);
			expect((await einloggen(RICHTIG, { e })).status).toBe(503);
		}
	});
	it('lehnt falsche Formen ab', async () => {
		expect((await einrichten({}, b64(1, 31))).status).toBe(400);
		expect((await einrichten({}, RICHTIG, 'keine-adresse')).status).toBe(400);
	});
});

describe('Einloggen', () => {
	it('Cookie ist für Skripte gesperrt und gilt nur für diese Adresse', async () => {
		await einrichten();
		const r = await einloggen();
		expect(r.status).toBe(200);
		const c = r.headers.get('set-cookie')!;
		for (const teil of [/^__Host-sitzung=/, /HttpOnly/, /Secure/, /SameSite=Strict/, /Path=\//])
			expect(c).toMatch(teil);
		expect(await (await wer(cookieAus(r))).json()).toMatchObject({
			email: EMAIL,
			faktor: { aktiv: false, notfallcodes: 0 }
		});
	});
	it('in der Datenbank steht weder Schlüssel noch Sitzung noch IP-Adresse', async () => {
		await einrichten();
		const token = cookieAus(await einloggen()).split('=')[1];
		await einloggen(FALSCH);
		const alles = JSON.stringify(
			await Promise.all(
				['zugaenge', 'sitzungen', 'fehlversuche'].map(
					async (t) => (await db.prepare(`SELECT * FROM ${t}`).all()).results
				)
			)
		);
		expect(alles).toContain(EMAIL);
		for (const geheim of [RICHTIG, FALSCH, token, '10.0.0.1']) expect(alles).not.toContain(geheim);
	});
	it('unbekannte E-Mail und falsches Passwort sehen gleich aus', async () => {
		await einrichten();
		const [a, b] = [await einloggen(FALSCH), await einloggen(FALSCH, {}, 'niemand@example.org')];
		expect([a.status, await a.json()]).toEqual([b.status, await b.json()]);
		const salz = async (email: string) =>
			(await (await post('/api/konto/salz', { email })).json()) as {
				salz: string;
				verfahren: unknown;
			};
		const [da, weg] = [await salz(EMAIL), await salz('niemand@example.org')];
		expect(da.salz).toHaveLength(weg.salz.length);
		expect(da.verfahren).toEqual(weg.verfahren);
		expect(da.verfahren).toEqual({ ...VERFAHREN });
		expect(await salz('niemand@example.org')).toEqual(weg);
	});
	it('Groß- und Kleinschreibung der E-Mail ist egal', async () => {
		await einrichten();
		expect((await einloggen(RICHTIG, {}, ' Test@Example.ORG ')).status).toBe(200);
		expect(emailForm('a b@c.d')).toBeNull();
	});
	it('ausloggen: nur hier oder überall', async () => {
		await einrichten();
		const [a, b, c] = [
			cookieAus(await einloggen()),
			cookieAus(await einloggen()),
			cookieAus(await einloggen())
		];
		await post('/api/konto/ausloggen', {}, { cookie: a });
		expect([(await wer(a)).status, (await wer(b)).status]).toEqual([401, 200]);
		await post('/api/konto/ausloggen', { ueberall: true }, { cookie: b });
		expect([(await wer(b)).status, (await wer(c)).status]).toEqual([401, 401]);
	});
	it('Sitzungen laufen ab: ohne Verwendung und spätestens nach 90 Tagen', async () => {
		await einrichten();
		const cookie = cookieAus(await einloggen());
		const start = Date.now();
		await db
			.prepare('UPDATE sitzungen SET gesehen = ?1')
			.bind(start - RUHE_MS - 1)
			.run();
		expect((await wer(cookie)).status).toBe(401);
		await db
			.prepare('UPDATE sitzungen SET gesehen = ?1, erstellt = ?2')
			.bind(start, start - HOECHSTENS_MS - 1)
			.run();
		expect((await wer(cookie)).status).toBe(401);
	});
});

describe('Bremse', () => {
	it('nach fünf falschen Versuchen warten, danach geht es von selbst weiter', async () => {
		await einrichten();
		for (let i = 0; i < 5; i++) expect((await einloggen(FALSCH)).status).toBe(401);
		const r = await einloggen(RICHTIG);
		expect(r.status).toBe(429);
		expect(Number(r.headers.get('Retry-After'))).toBeGreaterThan(25);
		vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 31_000 });
		expect((await einloggen(RICHTIG)).status).toBe(200);
		// Nach dem Einloggen beginnt die Zählung neu.
		for (let i = 0; i < 4; i++) expect((await einloggen(FALSCH)).status).toBe(401);
		expect((await einloggen(RICHTIG)).status).toBe(200);
	});
	it('viele Versuche gleichzeitig kommen nicht daran vorbei', async () => {
		await einrichten();
		const alle = await Promise.all(Array.from({ length: 30 }, () => einloggen(FALSCH)));
		expect(alle.filter((r) => r.status === 401)).toHaveLength(5);
		expect(alle.filter((r) => r.status === 429)).toHaveLength(25);
	});
	it('niemand kann die richtige Person von einem anderen Anschluss aussperren', async () => {
		await einrichten();
		for (let i = 0; i < 40; i++) await einloggen(FALSCH, { ip: '10.9.9.9' });
		expect((await einloggen(FALSCH, { ip: '10.9.9.9' })).status).toBe(429);
		expect((await einloggen(RICHTIG, { ip: '10.0.0.7' })).status).toBe(200);
	});
	it('auch von vielen Anschlüssen: Das Konto wartet höchstens Sekunden', async () => {
		await einrichten();
		await einloggen(FALSCH, { ip: '10.1.0.1' });
		// Als wären schon 70 Versuche von überall gekommen.
		await db.prepare('UPDATE fehlversuche SET anzahl = 70').run();
		await einloggen(FALSCH, { ip: '10.1.0.2' });
		const r = await einloggen(RICHTIG, { ip: '10.0.0.7' });
		expect(r.status).toBe(429);
		expect(Number(r.headers.get('Retry-After'))).toBeLessThanOrEqual(8);
	});
	it('wer schon warten muss, schreibt nichts mehr in die Datenbank', async () => {
		await einrichten();
		const stand = async () =>
			JSON.stringify((await db.prepare('SELECT * FROM fehlversuche ORDER BY 1').all()).results);
		await einloggen(FALSCH);
		await db
			.prepare('UPDATE fehlversuche SET frei_ab = ?1')
			.bind(Date.now() + 60_000)
			.run();
		const vorher = await stand();
		// Anschluss gesperrt: Auch neue E-Mails legen nichts an.
		for (let i = 0; i < 3; i++)
			expect((await einloggen(FALSCH, {}, `neu${i}@example.org`)).status).toBe(429);
		// Konto gesperrt: Die richtige Person verbraucht ihre eigenen Versuche nicht.
		expect((await einloggen(RICHTIG, { ip: '10.0.0.7' })).status).toBe(429);
		expect(await stand()).toBe(vorher);
	});
	it('die grobe Bremse greift vor allem anderen', async () => {
		const e = { ...env, BREMSE: { limit: async () => ({ success: false }) } };
		expect((await einloggen(RICHTIG, { e })).status).toBe(429);
		expect((await einrichten({ e })).status).toBe(429);
	});
	it('IPv6 zählt als Netz', () => {
		expect(anschluss('2001:db8:0:1::5')).toBe(anschluss('2001:0db8:0000:0001:aaaa:bbbb:cccc:dddd'));
		expect(anschluss('2001:db8::1')).not.toBe(anschluss('2001:db8:0:1::1'));
		expect(anschluss('10.0.0.1')).toBe('10.0.0.1');
	});
});

describe('Testraum mit Konto', () => {
	it('Sitzung öffnet den Raum, ohne geht nichts', async () => {
		const cookie = cookieAus(await einrichten());
		const holen = (kopf: Record<string, string>) =>
			app.request(`${B}/api/testraum`, { headers: kopf }, env);
		expect((await holen({ Cookie: cookie })).status).toBe(200);
		expect((await holen({})).status).toBe(401);
		expect((await holen({ Cookie: '__Host-sitzung=erfunden' })).status).toBe(401);
		// Der Test-Code gilt in der Übergangszeit weiter.
		expect((await holen({ Authorization: `Bearer ${CODE}` })).status).toBe(200);
	});
	it('schreiben nur von der eigenen Adresse', async () => {
		const cookie = cookieAus(await einrichten());
		const an = (kopf: Record<string, string>) =>
			app.request(
				`${B}/api/testraum/zuruecksetzen`,
				{ method: 'POST', headers: { Cookie: cookie, ...kopf } },
				env
			);
		expect((await an({})).status).toBe(403);
		expect((await an({ Origin: 'https://boese.example' })).status).toBe(403);
		expect((await an({ Origin: B })).status).toBe(200);
		expect((await einloggen(RICHTIG, { kopf: { Origin: 'null' } })).status).toBe(403);
	});
});
