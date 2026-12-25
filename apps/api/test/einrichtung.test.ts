import type { D1Database } from '@cloudflare/workers-types';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { einrichtungsWert } from '../src/einrichtung';
import app, { type Env } from '../src/index';
import { tabellenAnlegen } from './datenbank';
import { testkontoAnlegen } from './testkonto';

const B = 'https://app.example';
const b64 = (n: number, laenge = 32) =>
	btoa(String.fromCharCode(...new Uint8Array(laenge).fill(n)));
const CODE = 'a'.repeat(43);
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
		['zugaenge', 'fehlversuche', 'einrichtung'].map((t) => db.prepare(`DELETE FROM ${t}`))
	);
});

const eintragen = async (code = CODE, bis = Date.now() + 60_000) =>
	db
		.prepare('INSERT INTO einrichtung (pruefwert, bis) VALUES (?1, ?2)')
		.bind(await einrichtungsWert(code), bis)
		.run();
const ruf = async (pfad: string, daten?: unknown, cookie = '') => {
	const r = await app.request(
		B + pfad,
		{
			method: daten ? 'POST' : 'GET',
			headers: { Origin: B, 'Content-Type': 'application/json', Cookie: cookie },
			body: daten ? JSON.stringify(daten) : undefined
		},
		env
	);
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const d = (await r.json()) as Record<string, any>;
	return { status: r.status, d, cookie: r.headers.get('set-cookie')?.split(';')[0] ?? '' };
};
const anlegen = (email = 'chef@example.org', code = CODE) =>
	ruf('/api/einrichtung/anlegen', {
		code,
		email,
		name: 'Chef',
		salz: b64(4, 16),
		schluessel: b64(2)
	});
const konten = async () =>
	(
		await db
			.prepare(
				'SELECT z.email, z.raum, z.testkonto, r.art FROM zugaenge z LEFT JOIN rollen r ON r.zugang = z.id ORDER BY z.email'
			)
			.all()
	).results;
const CHEF = { email: 'chef@example.org', raum: 'betrieb', testkonto: 0, art: 'admin' };

describe('Erster Admin im echten Betrieb', () => {
	it('entsteht genau einmal, der Link ist danach verbraucht', async () => {
		await eintragen();
		await eintragen('b'.repeat(43));
		expect((await ruf('/api/einrichtung/ansehen', { code: CODE })).status).toBe(200);
		expect((await anlegen()).status).toBe(200);
		expect(await konten()).toEqual([CHEF]);
		for (const code of [CODE, 'b'.repeat(43)])
			expect((await anlegen('zwei@example.org', code)).d.fehler).toBe('link-ungueltig');
		expect(await konten()).toEqual([CHEF]);
	});
	it('auch ein neuer Link hilft nicht, solange es einen Admin gibt', async () => {
		await eintragen();
		await anlegen();
		await eintragen('c'.repeat(43));
		expect((await anlegen('zwei@example.org', 'c'.repeat(43))).status).toBe(404);
		expect(await konten()).toEqual([CHEF]);
	});
	it('gleichzeitig eingelöst entsteht nur ein Admin', async () => {
		await eintragen();
		const r = await Promise.all([1, 2, 3].map((n) => anlegen(`chef${n}@example.org`)));
		expect(r.filter((x) => x.status === 200)).toHaveLength(1);
		expect(await konten()).toHaveLength(1);
	});
	it('ohne Eintrag, abgelaufen oder mit falschem Schlüssel geht nichts', async () => {
		expect((await anlegen()).status).toBe(404);
		await eintragen(CODE, Date.now() - 1);
		expect((await anlegen()).status).toBe(404);
		expect((await anlegen('x@example.org', 'd'.repeat(43))).status).toBe(404);
		expect(await konten()).toEqual([]);
	});
	it('das Testkonto zählt nicht als Admin, seine E-Mail bleibt aber vergeben', async () => {
		const test = { email: 'test@example.org', salz: b64(3, 16), schluessel: b64(1) };
		await testkontoAnlegen(db, env.PFEFFER!, test);
		await eintragen();
		expect((await anlegen(test.email)).d.fehler).toBe('email-vergeben');
		expect((await anlegen()).status).toBe(200);
	});
	it('Adminrechte gelten erst nach Passkey oder zweitem Faktor, der Testraum bleibt zu', async () => {
		await eintragen();
		const { cookie } = await anlegen();
		expect((await ruf('/api/konto', undefined, cookie)).d).toMatchObject({
			stark: false,
			testkonto: false
		});
		expect((await ruf('/api/leitung', undefined, cookie)).d.fehler).toBe('zweiter-faktor');
		expect((await ruf('/api/testraum', undefined, cookie)).d.fehler).toBe('kein-zutritt');
		await db.prepare('UPDATE sitzungen SET stark = 1').run();
		const l = await ruf('/api/leitung', undefined, cookie);
		expect(l.d).toMatchObject({ admin: true, gruppen: [] });
	});
});
