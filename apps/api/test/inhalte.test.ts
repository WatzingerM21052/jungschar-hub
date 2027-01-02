import type { D1Database } from '@cloudflare/workers-types';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import app, { type Env } from '../src/index';
import { pruefwert, VERFAHREN } from '../src/konto';
import { alsBase64, ausBase64, pfefferAus } from '../src/krypto';
import { BETRIEB_SAMMLUNGEN, SAMMLUNGEN } from '../src/sammlungen';
import { tabellenAnlegen } from './datenbank';

/* Inhalte des echten Betriebs (Entscheidung 0015): wer darf, was nie hineinkommt. */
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
		['zugaenge', 'saetze', 'raeume', 'fehlversuche'].map((t) => db.prepare(`DELETE FROM ${t}`))
	);
});

async function konto(rolle: string | null, { raum = 'betrieb', stark = 1, test = 0 } = {}) {
	const id = crypto.randomUUID();
	const email = `${id}@example.org`;
	const pfeffer = (await pfefferAus(env.PFEFFER!))!;
	const wert = alsBase64(await pruefwert(pfeffer, id, ausBase64(b64(1), 32)!));
	await db
		.prepare(
			`INSERT INTO zugaenge (id, email, raum, salz, verfahren, pruefwert, pfeffer, erstellt, testkonto, name)
			VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, ?7, ?8, 'Probe')`
		)
		.bind(id, email, raum, b64(3, 16), JSON.stringify(VERFAHREN), wert, Date.now(), test)
		.run();
	if (rolle)
		await db
			.prepare('INSERT INTO rollen (zugang, art, gruppe, erstellt) VALUES (?1, ?2, ?3, ?4)')
			.bind(id, rolle, ['gl', 'eltern', 'jugend'].includes(rolle) ? 'g' : '', Date.now())
			.run();
	let cookie = '';
	const ruf = async (pfad: string, daten?: unknown) => {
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
		cookie = r.headers.get('set-cookie')?.split(';')[0] ?? cookie;
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		return { status: r.status, d: (await r.json().catch(() => ({}))) as Record<string, any> };
	};
	expect((await ruf('/api/konto/einloggen', { email, schluessel: b64(1) })).status).toBe(200);
	await db.prepare('UPDATE sitzungen SET stark = ?2 WHERE zugang = ?1').bind(id, stark).run();
	return ruf;
}
const satz = (s: string) => ({
	epoche: 1,
	aenderungen: [{ s, id: 'x', pos: 0, j: '{"id":"x"}', basis: 0 }]
});

describe('Inhalte des echten Betriebs', () => {
	it('Admin und Verantwortliche teilen sich einen Bestand, der Testraum bleibt unberührt', async () => {
		const admin = await konto('admin');
		const zweite = await konto('verantwortlich');
		const test = await konto(null, { raum: 'testdaten', test: 1 });
		expect((await admin('/api/inhalte', satz('termine'))).status).toBe(200);
		expect((await zweite('/api/inhalte?seit=0')).d.saetze).toHaveLength(1);
		expect((await test('/api/testraum?seit=0')).d.saetze).toHaveLength(0);
		expect((await test('/api/inhalte')).status).toBe(403);
		expect((await admin('/api/testraum')).status).toBe(403);
	});

	it('Alle anderen bleiben draußen, beim Lesen und beim Schreiben', async () => {
		const wer = [
			await konto('admin', { stark: 0 }),
			await konto('gl', { stark: 0 }),
			await konto('gl', { raum: 'testdaten' }),
			await konto('minis'),
			await konto('eltern'),
			await konto('jugend'),
			await konto(null),
			await konto('admin', { raum: 'testdaten' })
		];
		for (const ruf of wer) {
			expect((await ruf('/api/inhalte')).status).toBe(403);
			expect((await ruf('/api/inhalte', satz('spiele'))).status).toBe(403);
		}
		expect((await app.request(`${B}/api/inhalte`, {}, env)).status).toBe(401);
		expect(await db.prepare('SELECT count(*) AS n FROM saetze').first('n')).toBe(0);
	});

	it('Personen, Kinder und alles Unbekannte nimmt der Server nicht an', async () => {
		const admin = await konto('admin');
		for (const s of SAMMLUNGEN.filter((x) => !BETRIEB_SAMMLUNGEN.includes(x)))
			expect((await admin('/api/inhalte', satz(s))).status, s).toBe(400);
		for (const s of [
			'kinder',
			'personen',
			'konten',
			'gruppen',
			'wartend',
			'anwesenheit',
			'protokoll'
		])
			expect(BETRIEB_SAMMLUNGEN).not.toContain(s);
		// Zurücksetzen gibt es nur im Testraum.
		expect((await admin('/api/inhalte/zuruecksetzen', {})).status).toBe(404);
	});
});
