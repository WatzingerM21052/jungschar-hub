import type { D1Database } from '@cloudflare/workers-types';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { anschluss } from '../src/bremse';
import app, { type Env } from '../src/index';
import { emailForm, HOECHSTENS_MS, RUHE_MS, VERFAHREN } from '../src/konto';
import { tabellenAnlegen } from './datenbank';
import { testkontoAnlegen } from './testkonto';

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
	env = { ALLOWED_ORIGIN: '', DB: db, PFEFFER: b64(9) };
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
/** Legt das Testkonto an und loggt es ein. */
async function einrichten(): Promise<Response> {
	await testkontoAnlegen(db, env.PFEFFER!, {
		email: EMAIL,
		salz: b64(3, 16),
		schluessel: RICHTIG
	});
	return einloggen();
}
const einloggen = (schluessel = RICHTIG, mehr: Mehr = {}, email = EMAIL) =>
	post('/api/konto/einloggen', { email, schluessel }, mehr);
const cookieAus = (r: Response) => r.headers.get('set-cookie')!.split(';')[0];
const wer = (cookie: string) => app.request(`${B}/api/konto`, { headers: { Cookie: cookie } }, env);

describe('Kein Generalschlüssel (Entscheidung 0013)', () => {
	// Auch wenn am Server noch ein altes Secret liegt, zählt nur die Sitzung.
	const mitCode = { kopf: { Authorization: `Bearer ${CODE}` } };
	it('der frühere Test-Code legt kein Konto an und ersetzt keines', async () => {
		await einrichten();
		const daten = { email: 'neu@example.org', salz: b64(3, 16), schluessel: FALSCH };
		const r = await post('/api/konto/einrichten', daten, {
			...mitCode,
			e: { ...env, TESTCODE: CODE } as Env
		});
		expect(r.status).toBe(404);
		const da = await db.prepare('SELECT email FROM zugaenge').all();
		expect(da.results).toEqual([{ email: EMAIL }]);
		expect((await einloggen()).status).toBe(200);
	});
	it('und öffnet den Testraum nicht', async () => {
		const mitSecret = { ...env, TESTCODE: CODE } as Env;
		const r = await app.request(`${B}/api/testraum`, { headers: mitCode.kopf }, mitSecret);
		expect(r.status).toBe(401);
		for (const pfad of ['/api/testraum', '/api/testraum/zuruecksetzen'])
			expect((await post(pfad, {}, { ...mitCode, e: mitSecret })).status).toBe(401);
	});
});

it('ohne oder mit zu kurzem Geheimnis geht nichts', async () => {
	await einrichten();
	for (const PFEFFER of [undefined, btoa('kurz')])
		expect((await einloggen(RICHTIG, { e: { ...env, PFEFFER } })).status).toBe(503);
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
	const geraete = async (cookie: string) => {
		const kopf = { headers: { Cookie: cookie } };
		const r = await app.request(`${B}/api/konto/sitzungen`, kopf, env);
		const d = (await r.json()) as { sitzungen?: { id: string; geraet: string; hier: boolean }[] };
		return { status: r.status, liste: d.sitzungen };
	};
	it('Geräte: eigene Liste ohne ganze Browser-Kennung, einzeln und alle anderen ausloggen', async () => {
		await einrichten();
		const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64) Gecko/20100101 Firefox/140.0';
		const a = cookieAus(await einloggen(RICHTIG, { kopf: { 'User-Agent': ua } }));
		const [b, c] = [cookieAus(await einloggen()), cookieAus(await einloggen())];
		expect((await geraete('')).status).toBe(401);
		const liste = (await geraete(a)).liste!;
		expect(liste).toHaveLength(4);
		expect([liste[0].hier, liste[0].geraet]).toEqual([true, 'Firefox auf Windows']);
		expect(liste.filter((s) => s.hier)).toHaveLength(1);
		// Der Abdruck aus der Liste taugt nicht zum Einloggen.
		expect((await wer(`__Host-sitzung=${encodeURIComponent(liste[0].id)}`)).status).toBe(401);
		const idB = (await geraete(b)).liste![0].id;
		await post('/api/konto/sitzungen/beenden', { id: idB }, { cookie: a });
		expect([(await wer(a)).status, (await wer(b)).status, (await wer(c)).status]).toEqual([
			200, 401, 200
		]);
		await post('/api/konto/sitzungen/beenden', {}, { cookie: a });
		expect([(await wer(a)).status, (await wer(c)).status]).toEqual([200, 401]);
	});
	it('Geräte: Ein fremdes Konto lässt sich nicht ausloggen', async () => {
		await einrichten();
		const a = cookieAus(await einloggen());
		const idA = (await geraete(a)).liste![0].id;
		await db
			.prepare(
				`INSERT INTO zugaenge (id, email, name, raum, salz, verfahren, pruefwert, pfeffer, erstellt)
				SELECT 'fremd', 'fremd@example.org', 'F', raum, salz, verfahren, pruefwert, pfeffer, 1 FROM zugaenge`
			)
			.run();
		await db.prepare("UPDATE sitzungen SET zugang = 'fremd' WHERE abdruck <> ?1").bind(idA).run();
		const fremd = cookieAus(await einloggen());
		const idF = (await geraete(fremd)).liste![0].id;
		await db.prepare("UPDATE sitzungen SET zugang = 'fremd' WHERE abdruck = ?1").bind(idF).run();
		await post('/api/konto/sitzungen/beenden', { id: idA }, { cookie: fremd });
		await post('/api/konto/sitzungen/beenden', {}, { cookie: fremd });
		expect([(await wer(a)).status, (await wer(fremd)).status]).toEqual([200, 200]);
	});
	it('Passwort ändern: nur mit dem alten, danach gilt nur noch dieses Gerät und das neue', async () => {
		await einrichten();
		const [a, b] = [cookieAus(await einloggen()), cookieAus(await einloggen())];
		const neu = { neuSalz: b64(5, 16), neuSchluessel: b64(6) };
		const aendern = (d: object, cookie = a) => post('/api/konto/passwort', d, { cookie });
		expect((await aendern({ ...neu, schluessel: RICHTIG }, '')).status).toBe(401);
		expect((await aendern({ ...neu, schluessel: FALSCH })).status).toBe(401);
		expect((await aendern({ schluessel: RICHTIG })).status).toBe(400);
		expect((await wer(b)).status).toBe(200);
		expect((await aendern({ ...neu, schluessel: RICHTIG })).status).toBe(200);
		expect([(await wer(a)).status, (await wer(b)).status]).toEqual([200, 401]);
		expect((await einloggen(RICHTIG)).status).toBe(401);
		expect((await einloggen(b64(6))).status).toBe(200);
		const salz = await post('/api/konto/salz', { email: EMAIL });
		expect(((await salz.json()) as { salz: string }).salz).toBe(b64(5, 16));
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
