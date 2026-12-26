import type { D1Database } from '@cloudflare/workers-types';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import app, { type Env } from '../src/index';
import { tagVor } from '../src/kindrechte';
import { abdruck, alsBase64 } from '../src/krypto';
import { schreiben } from '../src/testraum';
import { tabellenAnlegen } from './datenbank';

/* Anmeldungen zu Aktionen (Entscheidung 0016): wer darf was, und wer erfährt was. */
const B = 'https://app.example';
const RAUM = 'betrieb';
let db: D1Database;
let env: Env;
let schliessen: () => Promise<void>;

beforeAll(async () => {
	const p = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
	db = p.env.DB;
	schliessen = p.dispose;
	env = { ALLOWED_ORIGIN: '', DB: db, PFEFFER: btoa('p'.repeat(32)) };
	await tabellenAnlegen(db);
	await db.batch(
		['eins', 'zwei'].map((g) =>
			db.prepare('INSERT INTO gruppen (id, raum, name) VALUES (?1, ?2, ?1)').bind(g, RAUM)
		)
	);
}, 60_000);
afterAll(() => schliessen());
beforeEach(async () => {
	await db.batch(
		['kinder', 'zugaenge', 'zugriffe', 'saetze', 'aktion_anmeldungen'].map((t) =>
			db.prepare(`DELETE FROM ${t}`)
		)
	);
});

type Antwort = { status: number; d: Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
type Person = { id: string; ruf: (pfad: string, daten?: unknown) => Promise<Antwort> };
async function person(
	name: string,
	rollen: [string, string?][] = [],
	{ stark = true, raum = RAUM } = {}
): Promise<Person> {
	const id = `z-${name}`;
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
			.bind(alsBase64(await abdruck(name)), id, Date.now(), stark ? 1 : 0),
		...rollen.map(([art, gruppe = '']) =>
			db
				.prepare('INSERT INTO rollen (zugang, art, gruppe, erstellt) VALUES (?1, ?2, ?3, 0)')
				.bind(id, art, gruppe)
		)
	]);
	const ruf = async (pfad: string, daten?: unknown): Promise<Antwort> => {
		const r = await app.request(
			`${B}/api/aktionen${pfad}`,
			{
				method: daten === undefined ? 'GET' : 'POST',
				headers: {
					Origin: B,
					'Content-Type': 'application/json',
					Cookie: `__Host-sitzung=${name}`
				},
				body: daten === undefined ? undefined : JSON.stringify(daten)
			},
			env
		);
		return { status: r.status, d: (await r.json()) as Antwort['d'] };
	};
	return { id, ruf };
}
async function kind(
	id: string,
	gruppe: string,
	familie: [Person, string?][] = [],
	{ geboren = null as string | null, raum = RAUM } = {}
) {
	await db.batch([
		db
			.prepare(
				"INSERT INTO kinder (id, raum, vorname, nachname, geburtsdatum, erstellt) VALUES (?1, ?2, ?1, 'Muster', ?3, 0)"
			)
			.bind(id, raum, geboren),
		db.prepare('INSERT INTO kind_gruppen (kind, gruppe) VALUES (?1, ?2)').bind(id, gruppe),
		...familie.map(([p, art = 'eltern']) =>
			db
				.prepare('INSERT INTO kind_konten (kind, zugang, art, erstellt) VALUES (?1, ?2, ?3, 0)')
				.bind(id, p.id, art)
		)
	]);
}
const satz = (sammlung: string, id: string, inhalt: object, raum = RAUM) =>
	db
		.prepare(
			'INSERT OR REPLACE INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES (?1, ?2, ?3, ?4, 0, 1, 0)'
		)
		.bind(raum, sammlung, id, JSON.stringify({ id, ...inhalt }))
		.run();
const aktion = (mehr: object = {}, id = 'lager') =>
	satz('aktionen', id, {
		titel: 'Lager',
		plaetze: 2,
		angemeldet: 99,
		anmeldeschluss: tagVor(-1),
		...mehr
	});
const zahl = (sql: string) => db.prepare(`SELECT count(*) AS n FROM ${sql}`).first<number>('n');
const L = (k: string, a = 'lager') => ({ aktion: a, kind: k });

describe('Anmelden', () => {
	it('Familie meldet ihr Kind an, der Rest erfährt nur die Zahl', async () => {
		const [mutter, andere] = [await person('mutter'), await person('andere')];
		await kind('lena', 'eins', [[mutter]]);
		await kind('ben', 'eins', [[andere]]);
		await aktion();
		expect((await mutter.ruf('/anmelden', L('lena'))).d).toEqual({
			zahl: 1,
			dabei: true,
			wartet: false
		});
		const m = (await mutter.ruf('')).d;
		expect(m.aktionen).toMatchObject([{ id: 'lager', titel: 'Lager', angemeldet: 1 }]);
		expect(m.meine).toEqual([{ aktion: 'lager', kind: 'lena', wartet: false }]);
		expect(m.kinder).toEqual([{ id: 'lena', vorname: 'lena', selbst: false, karte: false }]);
		const a = await andere.ruf('');
		expect(a.d.aktionen[0].angemeldet).toBe(1);
		expect(JSON.stringify(a.d)).not.toContain('lena');
		expect(
			await db.prepare('SELECT aktion, kind, aktion_id, zugang FROM zugriffe').first()
		).toEqual({
			aktion: 'aktion-angemeldet',
			kind: 'lena',
			aktion_id: 'lager',
			zugang: 'z-mutter'
		});
	});

	it('nur für das eigene, aktive Kind im selben Raum', async () => {
		const mutter = await person('mutter');
		const admin = await person('admin', [['admin']]);
		const fremd = await person('fremd', [], { raum: 'testdaten' });
		await kind('lena', 'eins', [[mutter]]);
		await kind('ben', 'eins');
		await kind('alt', 'eins', [[fremd]], { raum: 'testdaten' });
		await aktion();
		expect((await mutter.ruf('/anmelden', L('ben'))).status).toBe(404);
		expect((await mutter.ruf('/anmelden', L('gibtsnicht'))).status).toBe(404);
		expect((await fremd.ruf('/anmelden', L('lena'))).status).toBe(404);
		expect((await fremd.ruf('/anmelden', L('alt'))).status).toBe(404);
		// Die Leitung sieht das Kind, meldet aber nicht für die Familie an.
		expect((await admin.ruf('/anmelden', L('ben'))).status).toBe(409);
		await db.prepare("UPDATE kinder SET status = 'gesperrt' WHERE id = 'lena'").run();
		expect((await mutter.ruf('/anmelden', L('lena'))).status).toBe(409);
		expect((await mutter.ruf('/anmelden', { aktion: 'lager' })).status).toBe(400);
		expect(await zahl('aktion_anmeldungen')).toBe(0);
		expect(await zahl('zugriffe')).toBe(0);
	});

	it('am Tag des Anmeldeschlusses noch, danach und ohne gültiges Datum nicht', async () => {
		const mutter = await person('mutter');
		await kind('lena', 'eins', [[mutter]]);
		await aktion({ anmeldeschluss: tagVor(0) }, 'heute');
		const gestern = new Date(Date.parse(tagVor(0)) - 86_400_000).toISOString().slice(0, 10);
		await aktion({ anmeldeschluss: gestern }, 'gestern');
		await aktion({ anmeldeschluss: undefined }, 'ohne');
		await aktion({ anmeldeschluss: 'zzz' }, 'falsch');
		expect((await mutter.ruf('/anmelden', L('lena', 'heute'))).status).toBe(200);
		for (const a of ['gestern', 'ohne', 'falsch']) {
			const r = await mutter.ruf('/anmelden', L('lena', a));
			expect([a, r.status, r.d.fehler]).toEqual([a, 409, 'geschlossen']);
		}
	});

	it('gelöschte Aktion gibt es nicht mehr', async () => {
		const mutter = await person('mutter');
		await kind('lena', 'eins', [[mutter]]);
		await aktion();
		await db.prepare('UPDATE saetze SET geloescht = 1').run();
		expect((await mutter.ruf('/anmelden', L('lena'))).status).toBe(404);
		expect((await mutter.ruf('')).d.aktionen).toEqual([]);
	});

	it('ab 18 mit eigenem Konto entscheidet das Mitglied allein', async () => {
		const [mutter, jonas] = [await person('mutter'), await person('jonas')];
		await kind('jonas', 'eins', [[mutter], [jonas, 'selbst']], { geboren: tagVor(18) });
		await aktion();
		expect((await mutter.ruf('/anmelden', L('jonas'))).status).toBe(404);
		expect((await jonas.ruf('/anmelden', L('jonas'))).status).toBe(200);
	});
});

describe('Warteliste und Abmelden', () => {
	it('wer zuerst kommt, hat den Platz; wird einer frei, rückt jemand nach', async () => {
		const mutter = await person('mutter');
		for (const k of ['a', 'b', 'c']) await kind(k, 'eins', [[mutter]]);
		await aktion({ plaetze: 2 });
		const wartet = [];
		for (const k of ['c', 'a', 'b']) {
			wartet.push((await mutter.ruf('/anmelden', L(k))).d.wartet);
			await db
				.prepare('UPDATE aktion_anmeldungen SET am = ?2 WHERE kind = ?1')
				.bind(k, wartet.length)
				.run();
		}
		expect(wartet).toEqual([false, false, true]);
		// Noch einmal anmelden ändert den Platz in der Reihe nicht.
		expect((await mutter.ruf('/anmelden', L('c'))).d).toMatchObject({ zahl: 3, wartet: false });
		expect(await zahl('zugriffe')).toBe(3);
		expect((await mutter.ruf('/abmelden', L('c'))).d).toEqual({
			zahl: 2,
			dabei: false,
			wartet: false
		});
		expect((await mutter.ruf('')).d.meine.map((m: { wartet: boolean }) => m.wartet)).toEqual([
			false,
			false
		]);
	});

	it('nach dem Anmeldeschluss nur noch die Leitung der Gruppe', async () => {
		const mutter = await person('mutter');
		const gl = await person('gl', [['gl', 'eins']]);
		const andereGl = await person('andereGl', [['gl', 'zwei']]);
		const schwach = await person('schwach', [['gl', 'eins']], { stark: false });
		await kind('lena', 'eins', [[mutter]]);
		await aktion();
		await mutter.ruf('/anmelden', L('lena'));
		await aktion({ anmeldeschluss: '2020-01-01' });
		expect((await mutter.ruf('/abmelden', L('lena'))).status).toBe(409);
		expect((await andereGl.ruf('/abmelden', L('lena'))).status).toBe(404);
		expect((await schwach.ruf('/abmelden', L('lena'))).status).toBe(404);
		expect(await zahl('aktion_anmeldungen')).toBe(1);
		expect((await gl.ruf('/abmelden', L('lena'))).status).toBe(200);
		expect(await zahl("zugriffe WHERE aktion = 'aktion-abgemeldet' AND zugang = 'z-gl'")).toBe(1);
	});
});

describe('Wer sieht was?', () => {
	it('ohne Bestätigung keine Aktionen, ohne Login gar nichts', async () => {
		await aktion();
		const neu = await person('neu');
		expect((await neu.ruf('')).d).toEqual({ aktionen: [], meine: [], kinder: [] });
		expect((await app.request(`${B}/api/aktionen`, {}, env)).status).toBe(401);
	});

	it('Liste: GL nur die eigene Gruppe und die Zahl aller, Familien nie', async () => {
		const mutter = await person('mutter', [['eltern', 'eins']]);
		const gl = await person('gl', [['gl', 'eins']]);
		const admin = await person('admin', [['admin']]);
		const schwach = await person('schwach', [['admin']], { stark: false });
		await kind('lena', 'eins', [[mutter]]);
		await kind('ben', 'zwei', [[mutter]]);
		await aktion();
		await mutter.ruf('/anmelden', L('lena'));
		await mutter.ruf('/anmelden', L('ben'));
		const namen = async (p: Person) => {
			const r = await p.ruf('/liste', { aktion: 'lager' });
			return [r.status, r.d.zahl, r.d.kinder?.map((k: { kind: string }) => k.kind).sort()];
		};
		expect(await namen(gl)).toEqual([200, 2, ['lena']]);
		expect(await namen(admin)).toEqual([200, 2, ['ben', 'lena']]);
		expect(await namen(mutter)).toEqual([404, undefined, undefined]);
		expect(await namen(schwach)).toEqual([404, undefined, undefined]);
	});
});

describe('Löschen', () => {
	const loeschen = (s: string, id: string) =>
		schreiben(db, RAUM, 1, [{ s, id, j: null, pos: 0, basis: 1 }] as never);
	it('Aktion und Termin bleiben, solange jemand angemeldet ist', async () => {
		const mutter = await person('mutter');
		await kind('lena', 'eins', [[mutter]]);
		await aktion();
		await satz('termine', 't1', { aktionId: 'lager' });
		await satz('termine', 't2', {});
		await db
			.prepare('INSERT OR REPLACE INTO raeume (raum, stand, epoche) VALUES (?1, 1, 1)')
			.bind(RAUM)
			.run();
		await mutter.ruf('/anmelden', L('lena'));
		const da = () => zahl('saetze WHERE geloescht = 0');
		await loeschen('aktionen', 'lager');
		await loeschen('termine', 't1');
		expect(await da()).toBe(3);
		await loeschen('termine', 't2');
		expect(await da()).toBe(2);
		await mutter.ruf('/abmelden', L('lena'));
		await loeschen('termine', 't1');
		await loeschen('aktionen', 'lager');
		expect(await da()).toBe(0);
	});

	it('mit dem Kind verschwindet auch seine Anmeldung', async () => {
		const mutter = await person('mutter');
		await kind('lena', 'eins', [[mutter]]);
		await aktion();
		await mutter.ruf('/anmelden', L('lena'));
		await db.prepare("DELETE FROM kinder WHERE id = 'lena'").run();
		expect(await zahl('aktion_anmeldungen')).toBe(0);
	});
});
