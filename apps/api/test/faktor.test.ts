import type { D1Database } from '@cloudflare/workers-types';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { base32, codeForm, schrittVon, totp } from '../src/faktor';
import app, { type Env } from '../src/index';
import { HALB_MS } from '../src/konto';
import { tabellenAnlegen } from './datenbank';
import { testkontoAnlegen } from './testkonto';

const B = 'https://app.example';
const EMAIL = 'test@example.org';
const b64 = (n: number, laenge = 32) =>
	btoa(String.fromCharCode(...new Uint8Array(laenge).fill(n)));
const RICHTIG = b64(1);
const FALSCH = b64(2);
let db: D1Database;
let env: Env;
let schliessen: () => Promise<void>;
let nr = 0;

beforeAll(async () => {
	const p = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
	db = p.env.DB;
	schliessen = p.dispose;
	env = { ALLOWED_ORIGIN: '', DB: db, PFEFFER: b64(9) };
	await tabellenAnlegen(db);
}, 60_000);
afterAll(() => schliessen());
beforeEach(async () => {
	// Feste Uhr, damit ein Test nie über eine 30-Sekunden-Grenze läuft.
	vi.useFakeTimers({ toFake: ['Date'], now: 1_800_000_000_000 + nr++ * 86_400_000 });
	await db.batch(['zugaenge', 'fehlversuche'].map((t) => db.prepare(`DELETE FROM ${t}`)));
});

/** Ein Gerät mit eigenem Cookie-Speicher und eigenem Anschluss. */
function geraet(ip = '10.0.0.1') {
	const cookies = new Map<string, string>();
	const ruf = async (pfad: string, daten?: unknown, kopf: Record<string, string> = {}) => {
		const r = await app.request(
			B + pfad,
			{
				method: daten === undefined ? 'GET' : 'POST',
				headers: {
					Origin: B,
					'Content-Type': 'application/json',
					'CF-Connecting-IP': ip,
					Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; '),
					...kopf
				},
				body: daten === undefined ? undefined : JSON.stringify(daten)
			},
			env
		);
		for (const s of r.headers.getSetCookie()) {
			const [, k, v] = s.match(/^([^=]+)=([^;]*)/)!;
			if (v && !/Max-Age=0/.test(s)) cookies.set(k, v);
			else cookies.delete(k);
		}
		const d = (await r.json()) as Record<string, unknown>;
		return { status: r.status, d };
	};
	return {
		cookies,
		ruf,
		login: (schluessel = RICHTIG) => ruf('/api/konto/einloggen', { email: EMAIL, schluessel }),
		code: (code: string) => ruf('/api/konto/einloggen/code', { code }),
		drin: async () => (await ruf('/api/testraum')).status === 200
	};
}
const ausBase32 = (s: string) => {
	const bits = [...s]
		.map((z) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(z).toString(2).padStart(5, '0'))
		.join('');
	return Uint8Array.from(bits.match(/.{8}/g)!, (x) => parseInt(x, 2));
};
const appCode = (geheimnis: string, versatz = 0) =>
	totp(ausBase32(geheimnis), schrittVon(Date.now()) + versatz);
const spaeter = (ms: number) => vi.setSystemTime(Date.now() + ms);

async function konto() {
	const a = geraet();
	await testkontoAnlegen(db, env.PFEFFER!, {
		email: EMAIL,
		salz: b64(3, 16),
		schluessel: RICHTIG
	});
	expect((await a.login()).status).toBe(200);
	return a;
}
async function mitFaktor() {
	const a = await konto();
	const { d } = await a.ruf('/api/konto/faktor/beginnen', { schluessel: RICHTIG });
	const geheimnis = d.geheimnis as string;
	const r = await a.ruf('/api/konto/faktor/einschalten', { code: await appCode(geheimnis) });
	expect(r.status).toBe(200);
	spaeter(60_000);
	return { a, geheimnis, notfall: r.d.notfallcodes as string[] };
}

describe('Rechnen', () => {
	it('stimmt mit den Testwerten aus RFC 6238 und RFC 4648 überein', async () => {
		const g = new Uint8Array(new TextEncoder().encode('12345678901234567890'));
		for (const [s, soll] of [
			[59, '287082'],
			[1111111109, '081804'],
			[1111111111, '050471'],
			[1234567890, '005924'],
			[2000000000, '279037'],
			[20000000000, '353130']
		] as const)
			expect(await totp(g, schrittVon(s * 1000))).toBe(soll);
		expect(base32(new TextEncoder().encode('foobar'))).toBe('MZXW6YTBOI');
		expect(base32(g)).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
	});
	it('erkennt App-Code und Notfallcode in jeder Schreibweise', () => {
		expect(codeForm(' 123 456 ')).toEqual({ art: 'app', code: '123456' });
		expect(codeForm('abcd-efgh-jk23')).toEqual({ art: 'notfall', code: 'ABCDEFGHJK23' });
		for (const x of ['12345', '', null, 123456, 'ABCD-EFGH-JK01', 'A'.repeat(99)])
			expect(codeForm(x)).toBeNull();
	});
});

describe('Einrichten', () => {
	it('braucht Login und Passwort und gilt erst nach einem richtigen Code', async () => {
		const a = await konto();
		const fremd = geraet();
		expect((await fremd.ruf('/api/konto/faktor/beginnen', { schluessel: RICHTIG })).status).toBe(
			401
		);
		expect((await a.ruf('/api/konto/faktor/beginnen', { schluessel: FALSCH })).status).toBe(401);
		const { d } = await a.ruf('/api/konto/faktor/beginnen', { schluessel: RICHTIG });
		expect(d.geheimnis).toMatch(/^[A-Z2-7]{32}$/);
		const falsch = await appCode(d.geheimnis as string, 500);
		expect((await a.ruf('/api/konto/faktor/einschalten', { code: falsch })).status).toBe(401);
		// Noch nicht eingeschaltet: Das Passwort allein reicht weiter.
		expect((await geraet().login()).d).toEqual({ email: EMAIL, testkonto: true });
	});
	it('beendet andere Sitzungen, zeigt zehn verschiedene Notfallcodes', async () => {
		const a = await konto();
		const b = geraet('10.0.0.2');
		await b.login();
		expect(await b.drin()).toBe(true);
		const { d } = await a.ruf('/api/konto/faktor/beginnen', { schluessel: RICHTIG });
		const r = await a.ruf('/api/konto/faktor/einschalten', {
			code: await appCode(d.geheimnis as string)
		});
		expect(new Set(r.d.notfallcodes as string[]).size).toBe(10);
		expect([await a.drin(), await b.drin()]).toEqual([true, false]);
		expect((await a.ruf('/api/konto')).d.faktor).toEqual({ aktiv: true, notfallcodes: 10 });
	});
	it('ein eingeschalteter Faktor lässt sich nicht einfach ersetzen', async () => {
		const { a } = await mitFaktor();
		expect((await a.ruf('/api/konto/faktor/beginnen', { schluessel: RICHTIG })).status).toBe(409);
	});
	it('in der Datenbank steht kein Geheimnis und kein Notfallcode', async () => {
		const { geheimnis, notfall } = await mitFaktor();
		const alles = JSON.stringify(
			await Promise.all(
				['zweite_faktoren', 'notfallcodes'].map(
					async (t) => (await db.prepare(`SELECT * FROM ${t}`).all()).results
				)
			)
		);
		expect(alles).not.toContain(geheimnis);
		expect(alles).not.toContain(btoa(String.fromCharCode(...ausBase32(geheimnis))));
		for (const n of notfall) {
			expect(alles).not.toContain(n);
			expect(alles).not.toContain(n.replaceAll('-', ''));
		}
	});
});

describe('Einloggen mit zweitem Faktor', () => {
	it('das Passwort allein öffnet nichts', async () => {
		const { geheimnis } = await mitFaktor();
		const b = geraet('10.0.0.2');
		const r = await b.login();
		expect(r.d).toEqual({ weiter: 'code' });
		expect([...b.cookies.keys()]).toEqual(['__Host-halb']);
		expect(await b.drin()).toBe(false);
		// Auch als Sitzung ausgegeben gilt der halbe Schritt nicht.
		b.cookies.set('__Host-sitzung', b.cookies.get('__Host-halb')!);
		expect(await b.drin()).toBe(false);
		b.cookies.delete('__Host-sitzung');
		expect((await b.code(await appCode(geheimnis))).d).toEqual({ email: EMAIL, testkonto: true });
		expect([...b.cookies.keys()]).toEqual(['__Host-sitzung']);
		expect(await b.drin()).toBe(true);
	});
	it('jeder Code gilt nur einmal, auch bei gleichzeitigen Anfragen', async () => {
		const { geheimnis } = await mitFaktor();
		const alle = Array.from({ length: 4 }, (_, i) => geraet(`10.0.1.${i}`));
		for (const g of alle) await g.login();
		const code = await appCode(geheimnis);
		const r = await Promise.all(alle.map((g) => g.code(code)));
		expect(r.filter((x) => x.status === 200)).toHaveLength(1);
		expect(r.filter((x) => x.d.fehler === 'code-verbraucht')).toHaveLength(3);
	});
	it('Uhr darf einen Schritt abweichen, mehr nicht', async () => {
		const { geheimnis } = await mitFaktor();
		const b = geraet('10.0.0.2');
		await b.login();
		expect((await b.code(await appCode(geheimnis, 2))).d.fehler).toBe('code-falsch');
		expect((await b.code(await appCode(geheimnis, -2))).d.fehler).toBe('code-falsch');
		expect((await b.code(await appCode(geheimnis, 1))).status).toBe(200);
	});
	it('Notfallcode gilt genau einmal', async () => {
		const { a, notfall } = await mitFaktor();
		const b = geraet('10.0.0.2');
		await b.login();
		expect((await b.code(notfall[0].toLowerCase())).status).toBe(200);
		await b.login();
		expect((await b.code(notfall[0])).status).toBe(401);
		expect((await a.ruf('/api/konto')).d.faktor).toEqual({ aktiv: true, notfallcodes: 9 });
	});
	it('der halbe Schritt läuft ab und endet mit „überall ausloggen“', async () => {
		const { a, geheimnis } = await mitFaktor();
		const b = geraet('10.0.0.2');
		expect((await b.code('123456')).d.fehler).toBe('abgelaufen');
		await b.login();
		spaeter(HALB_MS + 1);
		expect((await b.code(await appCode(geheimnis))).d.fehler).toBe('abgelaufen');
		await b.login();
		await a.ruf('/api/konto/ausloggen', { ueberall: true });
		expect((await b.code(await appCode(geheimnis))).d.fehler).toBe('abgelaufen');
	});
});

describe('Bremse für Codes', () => {
	it('zählt je Konto von überall, das richtige Passwort setzt sie nicht zurück', async () => {
		const { geheimnis, notfall } = await mitFaktor();
		for (let i = 0; i < 5; i++) {
			const g = geraet(`10.0.2.${i}`);
			await g.login();
			expect((await g.code(await appCode(geheimnis, 500 + i))).status).toBe(401);
		}
		const b = geraet('10.0.0.2');
		await b.login();
		const r = await b.code(await appCode(geheimnis));
		expect(r.status).toBe(429);
		// Der Notfallcode zählt für sich: Die richtige Person kommt trotzdem hinein.
		expect((await b.code(notfall[0])).status).toBe(200);
		// Und von selbst geht es auch weiter.
		const c = geraet('10.0.0.3');
		await c.login();
		spaeter(31_000);
		expect((await c.code(await appCode(geheimnis))).status).toBe(200);
	});
});

describe('Ändern', () => {
	it('neue Notfallcodes und Ausschalten brauchen Passwort und Code', async () => {
		const { a, geheimnis, notfall } = await mitFaktor();
		for (const weg of ['notfallcodes', 'ausschalten']) {
			const p = `/api/konto/faktor/${weg}`;
			const code = await appCode(geheimnis);
			expect((await a.ruf(p, { schluessel: FALSCH, code })).status).toBe(401);
			expect((await a.ruf(p, { schluessel: RICHTIG })).d.fehler).toBe('code-falsch');
			expect((await geraet().ruf(p, { schluessel: RICHTIG, code })).status).toBe(401);
		}
		const neu = await a.ruf('/api/konto/faktor/notfallcodes', {
			schluessel: RICHTIG,
			code: await appCode(geheimnis)
		});
		const codes = neu.d.notfallcodes as string[];
		expect(codes).toHaveLength(10);
		const b = geraet('10.0.0.2');
		await b.login();
		expect((await b.code(notfall[1])).status).toBe(401);
		expect(
			(await a.ruf('/api/konto/faktor/ausschalten', { schluessel: RICHTIG, code: codes[0] })).status
		).toBe(200);
		expect((await a.ruf('/api/konto')).d.stark).toBe(false);
		expect((await geraet('10.0.0.4').login()).d).toEqual({ email: EMAIL, testkonto: true });
		for (const t of ['zweite_faktoren', 'notfallcodes', 'halbe_anmeldungen'])
			expect(await db.prepare(`SELECT count(*) AS n FROM ${t}`).first('n')).toBe(0);
	});
	it('Passwort ändern braucht auch den Code, der zweite Faktor bleibt', async () => {
		const { a, geheimnis } = await mitFaktor();
		const d = { schluessel: RICHTIG, neuSalz: b64(5, 16), neuSchluessel: b64(6) };
		expect((await a.ruf('/api/konto/passwort', d)).d.fehler).toBe('code-falsch');
		const code = await appCode(geheimnis);
		expect((await a.ruf('/api/konto/passwort', { ...d, code })).status).toBe(200);
		const stand = (await a.ruf('/api/konto')).d;
		expect([stand.stark, (stand.faktor as { aktiv: boolean }).aktiv]).toEqual([true, true]);
	});
	it('Konto gelöscht und neu angelegt: Der alte Faktor ist weg', async () => {
		await mitFaktor();
		await konto();
		for (const t of ['zweite_faktoren', 'notfallcodes'])
			expect(await db.prepare(`SELECT count(*) AS n FROM ${t}`).first('n')).toBe(0);
	});
});
