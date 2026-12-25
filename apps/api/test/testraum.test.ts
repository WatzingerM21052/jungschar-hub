import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import app, { type Env } from '../src/index';
import { tabellenAnlegen } from './datenbank';
import { testkontoAnlegen } from './testkonto';

/* Gegen eine echte D1-Datenbank im Speicher (Miniflare), nie gegen Cloudflare. */
const B = 'https://app.example';
const b64 = (n: number, laenge = 32) =>
	btoa(String.fromCharCode(...new Uint8Array(laenge).fill(n)));
let db: D1Database;
let env: Env;
let schliessen: () => Promise<void>;
const kopf = {
	Cookie: '',
	'Content-Type': 'application/json',
	Origin: B
};

beforeAll(async () => {
	const p = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
	db = p.env.DB;
	schliessen = p.dispose;
	env = {
		ALLOWED_ORIGIN: 'http://localhost:5173, https://app.example',
		DB: db,
		PFEFFER: b64(9)
	};
	await tabellenAnlegen(db);
	const konto = { email: 'test@example.org', salz: b64(3, 16), schluessel: b64(1) };
	await testkontoAnlegen(db, env.PFEFFER!, konto);
	const r = await app.request(
		`${B}/api/konto/einloggen`,
		{ method: 'POST', headers: kopf, body: JSON.stringify(konto) },
		env
	);
	kopf.Cookie = r.headers.get('set-cookie')!.split(';')[0];
}, 60_000);
afterAll(() => schliessen());
beforeEach(async () => {
	await db.batch([db.prepare('DELETE FROM saetze'), db.prepare('DELETE FROM raeume')]);
});

const holen = async (frage = '') =>
	(await (await app.request(`${B}/api/testraum${frage}`, { headers: kopf }, env)).json()) as {
		stand: number;
		epoche: number;
		voll: boolean;
		saetze: [string, string, number, number, number, unknown][];
	};
const senden = (aenderungen: unknown, epoche = 1) =>
	app.request(
		`${B}/api/testraum`,
		{
			method: 'POST',
			headers: kopf,
			body: JSON.stringify({ epoche, aenderungen })
		},
		env
	);
const satz = (id: string, wert: unknown, basis = 0, pos = 1) => ({
	s: 'termine',
	id,
	pos,
	j: wert === null ? null : JSON.stringify(wert),
	basis
});

describe('Zutritt zum Testraum', () => {
	it('Lesen, Schreiben und Zurücksetzen brauchen die Sitzung des Testkontos', async () => {
		const status = async (pfad: string, method: string, Cookie: string) =>
			(
				await app.request(
					B + pfad,
					{ method, headers: { ...kopf, Cookie }, ...(method === 'POST' ? { body: '{}' } : {}) },
					env
				)
			).status;
		expect(await status('/api/testraum', 'GET', kopf.Cookie)).toBe(200);
		for (const Cookie of ['', '__Host-sitzung=erfunden']) {
			expect(await status('/api/testraum', 'GET', Cookie)).toBe(401);
			for (const pfad of ['/api/testraum', '/api/testraum/zuruecksetzen'])
				expect(await status(pfad, 'POST', Cookie)).toBe(401);
		}
	});

	it('erlaubt nur die eingetragenen Herkünfte', async () => {
		const von = async (Origin: string) =>
			(
				await app.request('/api/testraum', { method: 'OPTIONS', headers: { Origin } }, env)
			).headers.get('access-control-allow-origin');
		expect(await von('https://app.example')).toBe('https://app.example');
		expect(await von('http://localhost:5173')).toBe('http://localhost:5173');
		expect(await von('https://boese.example')).toBeNull();
	});
});

describe('Lesen und Speichern', () => {
	it('ein leerer Raum ist leer', async () => {
		expect(await holen()).toEqual({
			stand: 0,
			epoche: 1,
			voll: false,
			saetze: []
		});
	});

	it('speichert, ändert und löscht einen Datensatz', async () => {
		expect((await senden([satz('t1', { titel: "Probe „ä“ ' ; DROP" })])).status).toBe(200);
		expect((await holen()).saetze).toEqual([
			['termine', 't1', 1, 1, 0, { titel: "Probe „ä“ ' ; DROP" }]
		]);
		await senden([satz('t1', { titel: 'neu' }, 1, 2.5)]);
		expect((await holen()).saetze).toEqual([['termine', 't1', 2.5, 2, 0, { titel: 'neu' }]]);
		await senden([satz('t1', null, 2)]);
		expect((await holen()).saetze).toEqual([['termine', 't1', 1, 3, 1, null]]);
		// Rückgängig: derselbe Datensatz kommt wieder.
		await senden([satz('t1', { titel: 'neu' }, 3)]);
		expect((await holen()).saetze[0].slice(3)).toEqual([4, 0, { titel: 'neu' }]);
	});

	it('liefert mit `seit` nur das Neue', async () => {
		await senden([satz('t1', 1), satz('t2', 2)]);
		await senden([satz('t2', 'zwei', 1)]);
		const neu = await holen('?seit=1');
		expect(neu.stand).toBe(2);
		expect(neu.saetze.map((x) => x[1])).toEqual(['t2']);
	});

	it('überschreibt keine fremde Änderung, sondern gibt sie zurück', async () => {
		await senden([satz('t1', 'alt')]);
		await senden([satz('t1', 'von A', 1)]);
		const b = (await (await senden([satz('t1', 'von B', 1), satz('t9', 'neu')])).json()) as {
			abgelehnt: unknown[];
		};
		expect(b.abgelehnt).toEqual([['termine', 't1', 1, 2, 0, 'von A']]);
		const alle = await holen();
		expect(alle.saetze.map((x) => [x[1], x[5]])).toEqual([
			['t1', 'von A'],
			['t9', 'neu']
		]);
	});

	it('blättert durch viele Datensätze, ohne einen auszulassen', async () => {
		const id = (i: number) => `t${String(i).padStart(3, '0')}`;
		for (const ab of [0, 250, 500])
			expect(
				(await senden(Array.from({ length: 200 }, (_, i) => satz(id(ab + i), i)))).status
			).toBe(200);
		const ids: string[] = [];
		let frage = '';
		for (let i = 0; i < 9; i++) {
			const seite = await holen(frage);
			ids.push(...seite.saetze.map((x) => x[1]));
			if (!seite.voll) break;
			const [s, letzte] = seite.saetze.at(-1)!;
			frage = `?nachSammlung=${s}&nachId=${letzte}`;
		}
		expect(ids).toHaveLength(600);
		expect(new Set(ids).size).toBe(600);
	});
});

describe('Zurücksetzen', () => {
	it('leert den Raum; ein altes Gerät schreibt danach nicht mehr hinein', async () => {
		await senden([satz('t1', 'alt')]);
		const r = await app.request(
			'/api/testraum/zuruecksetzen',
			{ method: 'POST', headers: kopf },
			env
		);
		expect(await r.json()).toEqual({ stand: 2, epoche: 2 });
		const alt = await senden([satz('t2', 'spät')], 1);
		expect(alt.status).toBe(409);
		expect((await holen()).saetze).toEqual([]);
		expect((await senden([satz('t2', 'frisch')], 2)).status).toBe(200);
		expect((await holen()).saetze).toHaveLength(1);
	});
});

describe('Ungültiges wird abgelehnt', () => {
	it.each([
		['keine Liste', 'x'],
		['leer', []],
		['unbekannte Sammlung', [{ ...satz('a', 1), s: 'sqlite_master' }]],
		['ohne ID', [satz('', 1)]],
		['Position fehlt', [{ ...satz('a', 1), pos: null }]],
		['Stand negativ', [satz('a', 1, -1)]],
		['Datensatz kein Text', [{ ...satz('a', 1), j: { a: 1 } }]],
		['zu groß', [satz('a', 'x'.repeat(64_000))]],
		['Foto', [satz('a', { bild: 'data:image/jpeg;base64,AAAA' })]],
		['doppelt', [satz('a', 1), satz('a', 2)]],
		['zu viele', Array.from({ length: 251 }, (_, i) => satz(`a${i}`, 1))]
	])('%s', async (_, aenderungen) => {
		expect((await senden(aenderungen)).status).toBe(400);
		expect((await holen()).saetze).toEqual([]);
	});

	it('normaler Text mit „Data:“ ist kein Foto', async () => {
		expect((await senden([satz('a', { titel: 'Data: Spiel mit Zahlen' })])).status).toBe(200);
	});

	it('kaputtes JSON im Datensatz speichert nichts, auch nicht den Rest', async () => {
		expect((await senden([satz('gut', 1), { ...satz('a', 1), j: '{kaputt' }])).status).toBe(500);
		expect(await holen()).toMatchObject({ stand: 0, saetze: [] });
	});

	it('kaputte und riesige Anfragen', async () => {
		const roh = (body: string) =>
			app.request('/api/testraum', { method: 'POST', headers: kopf, body }, env);
		expect((await roh('{')).status).toBe(400);
		expect((await roh('x'.repeat(700_000))).status).toBe(413);
		expect((await app.request('/api/testraum?seit=x', { headers: kopf }, env)).status).toBe(400);
	});
});
