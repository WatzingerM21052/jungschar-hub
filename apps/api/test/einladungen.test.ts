import type { D1Database } from '@cloudflare/workers-types';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { ANFRAGE_MS } from '../src/aufraeumen';
import { ANFRAGEN_HOECHSTENS, codeAus, GUELTIG_MS } from '../src/einladungen';
import app, { type Env } from '../src/index';
import { darfEinladen, type Rolle } from '../src/rollen';
import worker from '../src/worker';
import { tabellenAnlegen } from './datenbank';
import { testkontoAnlegen } from './testkonto';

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
	vi.useRealTimers();
	await db.batch(
		['zugaenge', 'fehlversuche', 'saetze', 'raeume', 'kinder', 'zugriffe'].map((t) =>
			db.prepare(`DELETE FROM ${t}`)
		)
	);
});

type Antwort = { status: number; d: Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
/** Ein Gerät mit eigenem Cookie. */
function geraet(ip = '10.0.0.1') {
	let cookie = '';
	const ruf = async (pfad: string, daten?: unknown, kopf = {}): Promise<Antwort> => {
		const r = await app.request(
			B + pfad,
			{
				method: daten === undefined ? 'GET' : 'POST',
				headers: {
					Origin: B,
					'Content-Type': 'application/json',
					'CF-Connecting-IP': ip,
					...(cookie ? { Cookie: cookie } : {}),
					...kopf
				},
				body: daten === undefined ? undefined : JSON.stringify(daten)
			},
			env
		);
		const neu = r.headers.get('set-cookie');
		if (neu) cookie = neu.split(';')[0];
		return { status: r.status, d: (await r.json()) as Antwort['d'] };
	};
	return { ruf };
}
type Geraet = ReturnType<typeof geraet>;
/** Wie nach dem Einloggen mit Code oder Passkey. */
const staerken = (email: string) =>
	db
		.prepare(
			'UPDATE sitzungen SET stark = 1 WHERE zugang = (SELECT id FROM zugaenge WHERE email = ?1)'
		)
		.bind(email)
		.run();
/** Um wen es geht: Pflicht beim Gruppen-Code. */
const KIND = { vorname: 'Lena', nachname: 'Muster' };
const zahl = (tabelle: string) =>
	db.prepare(`SELECT count(*) AS n FROM ${tabelle}`).first<number>('n');

async function admin(): Promise<Geraet> {
	const g = geraet();
	const daten = { email: 'admin@example.org', salz: b64(3, 16), schluessel: b64(1) };
	await testkontoAnlegen(db, env.PFEFFER!, daten);
	expect((await g.ruf('/api/konto/einloggen', daten)).status).toBe(200);
	await staerken('admin@example.org');
	return g;
}
const registrieren = (g: Geraet, code: string, name: string, mehr = {}) =>
	g.ruf('/api/einladung/registrieren', {
		code,
		name,
		email: `${name.toLowerCase()}@example.org`,
		salz: b64(4, 16),
		schluessel: b64(2),
		...mehr
	});
const link = async (von: Geraet, rolle: string, gruppe = ''): Promise<string> => {
	// Familien und Mitglieder werden immer für ein bestimmtes Kind eingeladen (0011).
	let kind: string | undefined;
	if (rolle === 'eltern' || rolle === 'jugend')
		kind = (await von.ruf('/api/kinder/anlegen', { ...KIND, gruppe })).d.id;
	const r = await von.ruf('/api/leitung/einladen', { rolle, gruppe, kind });
	expect(r.status).toBe(200);
	return r.d.code;
};
/** Eingeladen, registriert und mit zweitem Faktor eingeloggt. */
async function person(a: Geraet, rolle: string, name: string, gruppe = ''): Promise<Geraet> {
	const g = geraet();
	expect((await registrieren(g, await link(a, rolle, gruppe), name)).status).toBe(200);
	await staerken(`${name.toLowerCase()}@example.org`);
	return g;
}

describe('Testraum bleibt dem Testkonto vorbehalten', () => {
	it('ein eingeladenes Konto darf weder lesen noch schreiben noch zurücksetzen', async () => {
		const a = await admin();
		expect((await a.ruf('/api/testraum')).status).toBe(200);
		for (const [rolle, gruppe] of [
			['eltern', 'fuechse'],
			['verantwortlich', '']
		]) {
			const g = await person(a, rolle, rolle, gruppe);
			const satz = { s: 'spiele', id: 'x', pos: 1, j: '{}', basis: 0 };
			for (const r of [
				await g.ruf('/api/testraum'),
				await g.ruf('/api/testraum', { epoche: 1, aenderungen: [satz] }),
				await g.ruf('/api/testraum/zuruecksetzen', {})
			])
				expect([r.status, r.d.fehler]).toEqual([403, 'kein-zutritt']);
		}
		expect(await zahl('saetze')).toBe(0);
	});
});

describe('Persönlicher Link', () => {
	it('gibt die Rolle und gilt genau einmal', async () => {
		const a = await admin();
		const code = await link(a, 'gl', 'fuechse');
		const g = geraet();
		expect((await g.ruf('/api/einladung/ansehen', { code })).d).toMatchObject({
			art: 'person',
			rolle: 'gl',
			gruppenname: 'Füchse'
		});
		expect((await registrieren(g, code, 'Gabi')).status).toBe(200);
		expect((await g.ruf('/api/konto')).d).toMatchObject({
			name: 'Gabi',
			stark: false,
			rollen: [{ art: 'gl', gruppe: 'fuechse', gruppenname: 'Füchse' }]
		});
		expect((await registrieren(geraet(), code, 'Karl')).d.fehler).toBe('einladung-ungueltig');
		expect((await g.ruf('/api/einladung/ansehen', { code })).status).toBe(404);
	});
	it('gleichzeitig eingelöst entsteht genau ein Konto', async () => {
		const code = await link(await admin(), 'eltern', 'fuechse');
		const r = await Promise.all(
			['Ada', 'Bea', 'Cleo', 'Dora'].map((n) => registrieren(geraet(), code, n))
		);
		expect(r.map((x) => x.status).sort()).toEqual([200, 404, 404, 404]);
		// Testkonto und Familie; die Familie ist mit dem Kind verbunden und hat keine Rolle.
		expect([await zahl('zugaenge'), await zahl('rollen'), await zahl('kind_konten')]).toEqual([
			2, 1, 1
		]);
	});
	it('eine vergebene E-Mail verbraucht die Einladung nicht', async () => {
		const a = await admin();
		const code = await link(a, 'eltern', 'fuechse');
		const r = await registrieren(geraet(), code, 'Eva', { email: 'ADMIN@example.org' });
		expect([r.status, r.d.fehler]).toEqual([409, 'email-vergeben']);
		expect((await registrieren(geraet(), code, 'Eva')).status).toBe(200);
	});
	it('gilt nicht mehr, wenn er abgelaufen oder zurückgezogen ist', async () => {
		const a = await admin();
		const alt = await link(a, 'eltern', 'fuechse');
		await db.prepare('UPDATE einladungen SET bis = ?1').bind(Date.now()).run();
		expect((await registrieren(geraet(), alt, 'Eva')).status).toBe(404);
		const weg = await link(a, 'eltern', 'fuechse');
		const { id } = (await a.ruf('/api/leitung')).d.einladungen[0];
		expect((await a.ruf('/api/leitung/zurueckziehen', { id })).status).toBe(200);
		expect((await registrieren(geraet(), weg, 'Eva')).status).toBe(404);
		expect(await zahl('zugaenge')).toBe(1);
	});
	it('liegt nur als Prüfwert in der Datenbank', async () => {
		const code = await link(await admin(), 'eltern', 'fuechse');
		const alles = JSON.stringify((await db.prepare('SELECT * FROM einladungen').all()).results);
		expect(alles).not.toContain(code);
	});
	it('gibt einem bestehenden Konto die Rolle dazu, aber nicht dem Testkonto', async () => {
		const a = await admin();
		const g = await person(a, 'eltern', 'Eva', 'fuechse');
		const code = await link(a, 'gl', 'wichtel');
		expect((await a.ruf('/api/einladung/annehmen', { code })).d.fehler).toBe('testkonto');
		expect((await geraet().ruf('/api/einladung/annehmen', { code })).status).toBe(401);
		expect((await g.ruf('/api/einladung/annehmen', { code })).status).toBe(200);
		expect((await g.ruf('/api/konto')).d).toMatchObject({
			rollen: [{ art: 'gl', gruppe: 'wichtel' }],
			kinder: [{ vorname: 'Lena', art: 'eltern' }]
		});
		const doppelt = await link(a, 'gl', 'wichtel');
		expect((await g.ruf('/api/einladung/annehmen', { code: doppelt })).d.fehler).toBe(
			'schon-dabei'
		);
		// Nicht verbraucht: Eine andere Person kann ihn noch verwenden.
		expect((await registrieren(geraet(), doppelt, 'Karl')).status).toBe(200);
	});
	it('lehnt falsche Namen und Formen ab', async () => {
		const code = await link(await admin(), 'eltern', 'fuechse');
		for (const mehr of [
			{ name: ' ' },
			{ name: 'x'.repeat(81) },
			{ name: 'Eva\u202e' },
			{ email: 'keine' },
			{ schluessel: b64(1, 31) }
		])
			expect((await registrieren(geraet(), code, 'Eva', mehr)).status).toBe(400);
	});
});

describe('Gruppen-Code', () => {
	const gruppencode = async (g: Geraet, gruppe = 'fuechse') =>
		(await g.ruf('/api/leitung/gruppencode', { gruppe })).d.code as string;

	it('führt nur zu einer Anfrage, erst die Leitung gibt die Rolle', async () => {
		const a = await admin();
		const gl = await person(a, 'gl', 'Gabi', 'fuechse');
		const code = await gruppencode(gl);
		const g = geraet();
		expect(
			(
				await registrieren(g, code.toLowerCase(), 'Eva', {
					als: 'eltern',
					...KIND
				})
			).status
		).toBe(200);
		expect((await g.ruf('/api/konto')).d).toMatchObject({
			rollen: [],
			anfragen: [{ art: 'eltern', vorname: 'Lena', gruppenname: 'Füchse' }]
		});
		const { anfragen } = (await gl.ruf('/api/leitung')).d;
		expect(anfragen).toMatchObject([{ name: 'Eva', email: 'eva@example.org', gruppe: 'fuechse' }]);
		await gl.ruf('/api/leitung/anfrage', { id: anfragen[0].id, annehmen: true });
		expect((await g.ruf('/api/konto')).d).toMatchObject({
			rollen: [],
			kinder: [{ vorname: 'Lena', art: 'eltern' }],
			anfragen: []
		});
	});
	it('Ablehnen löscht ein Konto ohne andere Rolle, sonst nur die Anfrage', async () => {
		const a = await admin();
		const code = await gruppencode(a);
		const neu = geraet();
		await registrieren(neu, code, 'Eva', { als: 'eltern', ...KIND });
		const alt = await person(a, 'eltern', 'Karl', 'wichtel');
		await alt.ruf('/api/einladung/annehmen', { code, als: 'eltern', ...KIND });
		for (const x of (await a.ruf('/api/leitung')).d.anfragen)
			expect((await a.ruf('/api/leitung/anfrage', { id: x.id, annehmen: false })).status).toBe(200);
		expect((await neu.ruf('/api/konto')).status).toBe(401);
		expect((await alt.ruf('/api/konto')).d).toMatchObject({
			kinder: [{ vorname: 'Lena' }],
			anfragen: []
		});
	});
	it('ein neuer ersetzt den alten, und ohne Angabe „als wer“ geht es nicht', async () => {
		const a = await admin();
		const alt = await gruppencode(a);
		const neu = await gruppencode(a);
		expect((await registrieren(geraet(), alt, 'Eva', { als: 'eltern', ...KIND })).status).toBe(404);
		expect((await registrieren(geraet(), neu, 'Eva')).status).toBe(400);
		expect((await registrieren(geraet(), neu, 'Eva', { als: 'admin', ...KIND })).status).toBe(400);
		expect(
			(
				await registrieren(geraet(), neu, 'Eva', {
					als: 'jugend',
					...KIND,
					geburtsdatum: '2008-05-01'
				})
			).status
		).toBe(200);
	});
	it('mehr als die Höchstzahl offener Anfragen geht nicht', async () => {
		const code = await gruppencode(await admin());
		const id = await db.prepare('SELECT id FROM zugaenge').first<string>('id');
		await db
			.prepare(
				`WITH RECURSIVE z(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM z WHERE n < ?1)
					INSERT INTO zugaenge (id, email, raum, salz, verfahren, pruefwert, pfeffer, erstellt)
					SELECT 'z' || n, n || '@example.org', 'testdaten', '', '{}', '', 1, 0 FROM z`
			)
			.bind(ANFRAGEN_HOECHSTENS)
			.run();
		await db
			.prepare(
				"INSERT INTO anfragen (id, zugang, art, gruppe, erstellt) SELECT 'a' || id, id, 'eltern', 'fuechse', 0 FROM zugaenge WHERE id <> ?1"
			)
			.bind(id)
			.run();
		expect((await registrieren(geraet(), code, 'Eva', { als: 'eltern', ...KIND })).status).toBe(
			404
		);
		expect(await zahl('anfragen')).toBe(ANFRAGEN_HOECHSTENS);
	});
	it('unbeantwortet verschwindet sie nach 30 Tagen, samt einem Konto, das sonst nichts hat', async () => {
		await admin();
		const jetzt = Date.now();
		const alt = jetzt - ANFRAGE_MS - 1000;
		const konto = (id: string) =>
			db
				.prepare(
					`INSERT INTO zugaenge (id, email, raum, salz, verfahren, pruefwert, pfeffer, erstellt, name)
					VALUES (?1, ?1 || '@example.org', 'testdaten', '', '{}', '', 1, 0, ?1)`
				)
				.bind(id);
		const anfrage = (id: string, wer: string, gruppe: string, erstellt: number) =>
			db
				.prepare(
					"INSERT INTO anfragen (id, zugang, art, gruppe, erstellt) VALUES (?1, ?2, 'eltern', ?3, ?4)"
				)
				.bind(id, wer, gruppe, erstellt);
		await db.batch([
			...['leer', 'jung', 'beides', 'rolle', 'kind', 'ohne'].map(konto),
			anfrage('1', 'leer', 'fuechse', alt),
			anfrage('2', 'jung', 'fuechse', jetzt - ANFRAGE_MS + 60_000),
			anfrage('3', 'beides', 'fuechse', alt),
			anfrage('4', 'beides', 'adler', jetzt),
			anfrage('5', 'rolle', 'fuechse', alt),
			anfrage('6', 'kind', 'fuechse', alt),
			db.prepare("INSERT INTO rollen (zugang, art, erstellt) VALUES ('rolle', 'minis', 0)"),
			db.prepare(
				"INSERT INTO kinder (id, raum, vorname, nachname, erstellt) VALUES ('k', 'testdaten', 'Lena', 'Muster', 0)"
			),
			db.prepare(
				"INSERT INTO kind_konten (kind, zugang, art, erstellt) VALUES ('k', 'kind', 'eltern', 0)"
			)
		]);
		await worker.scheduled(null, env);
		const offen = await db.prepare('SELECT id FROM anfragen ORDER BY id').all<{ id: string }>();
		expect(offen.results.map((x) => x.id)).toEqual(['2', '4']);
		const da = await db
			.prepare('SELECT name FROM zugaenge WHERE testkonto = 0 ORDER BY name')
			.all<{ name: string }>();
		// „ohne“ hatte nie eine Anfrage: Darüber entscheidet weiter nur der Admin.
		expect(da.results.map((x) => x.name)).toEqual(['beides', 'jung', 'kind', 'ohne', 'rolle']);
		expect(await zahl('zugaenge')).toBe(6);
	});
	it('Durchprobieren wird gebremst, richtige Codes zählen nicht mit', async () => {
		const code = await gruppencode(await admin());
		const g = geraet('10.0.0.7');
		for (let i = 0; i < 25; i++)
			expect((await g.ruf('/api/einladung/ansehen', { code })).status).toBe(200);
		let r = await g.ruf('/api/einladung/ansehen', { code: 'AAAAA-AAAAA' });
		for (let i = 0; i < 25 && r.status === 404; i++)
			r = await g.ruf('/api/einladung/ansehen', { code: 'AAAAA-AAAAA' });
		expect([r.status, r.d.sekunden]).toEqual([429, 30]);
		expect((await geraet('10.0.0.8').ruf('/api/einladung/ansehen', { code })).status).toBe(200);
	}, 20_000);
	it('Schreibweise', () => {
		expect(codeAus(' abcde-fghjk ')).toBe('ABCDEFGHJK');
		expect(codeAus('ABCDE-FGHJ0')).toBeNull();
		expect(codeAus(null)).toBeNull();
	});
});

describe('Wer darf was', () => {
	it('Regeln zum Einladen', () => {
		const gl: Rolle[] = [{ art: 'gl', gruppe: 'fuechse' }];
		const alle = (art: Rolle['art']): Rolle[] => [{ art, gruppe: '' }];
		expect(darfEinladen(gl, 'eltern', 'fuechse')).toBe(true);
		expect(darfEinladen(gl, 'eltern', 'wichtel')).toBe(false);
		expect(darfEinladen(gl, 'gl', 'fuechse')).toBe(false);
		expect(darfEinladen(alle('verantwortlich'), 'jugend', 'wichtel')).toBe(true);
		expect(darfEinladen(alle('verantwortlich'), 'verantwortlich', '')).toBe(false);
		expect(darfEinladen(alle('minis'), 'eltern', 'fuechse')).toBe(false);
		expect(darfEinladen(alle('admin'), 'verantwortlich', '')).toBe(true);
		expect(darfEinladen(alle('admin'), 'admin', '')).toBe(false);
		expect(darfEinladen(alle('admin'), 'gl', '')).toBe(false);
	});
	it('ohne Login, als Familie oder nur mit Passwort gibt es keine Leitungsrechte', async () => {
		const a = await admin();
		const eva = await person(a, 'eltern', 'Eva', 'fuechse');
		const gabi = geraet();
		await registrieren(gabi, await link(a, 'gl', 'fuechse'), 'Gabi');
		// Ein Passkey am Konto reicht nicht: Diese Sitzung wurde nur mit Passwort geöffnet.
		await db
			.prepare(
				"INSERT INTO passkeys SELECT 'p', id, 's', 0, '[]', 'Handy', 0, NULL FROM zugaenge WHERE name = 'Gabi'"
			)
			.run();
		for (const [g, status, fehler] of [
			[geraet(), 401, 'ausgeloggt'],
			[eva, 403, 'kein-zutritt'],
			[gabi, 403, 'zweiter-faktor']
		] as const) {
			const pfade: [string, unknown?][] = [
				[''],
				['/einladen', { rolle: 'eltern', gruppe: 'fuechse' }],
				['/gruppencode', { gruppe: 'fuechse' }],
				['/zurueckziehen', { id: 'x' }],
				['/anfrage', { id: 'x', annehmen: true }],
				['/entfernen', { id: 'x', schluessel: b64(2) }]
			];
			for (const [p, d] of pfade) {
				const r = await g.ruf(`/api/leitung${p}`, d);
				expect([p, r.status, r.d.fehler]).toEqual([p, status, fehler]);
			}
		}
		// Und mit dem Passwort allein lässt sich kein eigener zweiter Faktor unterschieben.
		for (const p of ['/faktor/beginnen', '/passkeys/beginnen', '/passkeys/loeschen'])
			expect((await gabi.ruf(`/api/konto${p}`, { id: 'p', schluessel: b64(2) })).d.fehler).toBe(
				'passkey-noetig'
			);
		expect(await zahl('passkeys')).toBe(1);
	});
	it('eine Gruppenleitung bleibt in ihrer Gruppe', async () => {
		const a = await admin();
		const gl = await person(a, 'gl', 'Gabi', 'fuechse');
		await registrieren(
			geraet(),
			(await a.ruf('/api/leitung/gruppencode', { gruppe: 'wichtel' })).d.code,
			'Eva',
			{ als: 'eltern', ...KIND }
		);
		await link(a, 'eltern', 'fuechse');
		const alles = (await a.ruf('/api/leitung')).d;
		const wichtel = alles.einladungen.find((e: { gruppe: string }) => e.gruppe === 'wichtel');
		const vomAdmin = alles.einladungen.find((e: { art: string }) => e.art === 'person');
		const eva = alles.konten.find((k: { name: string }) => k.name === 'Eva');
		for (const [p, d] of [
			['/einladen', { rolle: 'gl', gruppe: 'fuechse' }],
			['/einladen', { rolle: 'verantwortlich' }],
			['/einladen', { rolle: 'admin' }],
			['/einladen', { rolle: 'eltern', gruppe: 'wichtel' }],
			['/gruppencode', { gruppe: 'wichtel' }],
			['/zurueckziehen', { id: wichtel.id }],
			['/zurueckziehen', { id: vomAdmin.id }],
			['/anfrage', { id: alles.anfragen[0].id, annehmen: true }],
			['/entfernen', { id: eva.id, schluessel: b64(2) }]
		] as const) {
			const r = await gl.ruf(`/api/leitung${p}`, d);
			expect([p, r.status]).toEqual([p, 403]);
		}
		const sicht = (await gl.ruf('/api/leitung')).d;
		expect(sicht).toMatchObject({
			admin: false,
			gruppen: [{ id: 'fuechse' }],
			einladungen: [],
			anfragen: [],
			konten: []
		});
	});
	it('niemand lädt für eine erfundene Gruppe oder als Admin ein', async () => {
		const a = await admin();
		for (const d of [{ rolle: 'gl', gruppe: 'gibt-es-nicht' }, { rolle: 'admin' }, { rolle: 'x' }])
			expect((await a.ruf('/api/leitung/einladen', d)).status).toBe(403);
	});
	it('Konto löschen: nur mit Passwort, nie das Testkonto, danach ist die Sitzung weg', async () => {
		const a = await admin();
		const eva = await person(a, 'eltern', 'Eva', 'fuechse');
		const { konten } = (await a.ruf('/api/leitung')).d;
		const id = (n: string) => konten.find((k: { name: string }) => k.name === n).id;
		const weg = (wer: string, schluessel: string) =>
			a.ruf('/api/leitung/entfernen', { id: id(wer), schluessel });
		expect((await weg('Eva', b64(7))).status).toBe(401);
		expect((await weg('Testkonto', b64(1))).status).toBe(403);
		expect((await weg('Eva', b64(1))).status).toBe(200);
		expect((await eva.ruf('/api/konto')).status).toBe(401);
		expect(await zahl('rollen')).toBe(1);
	});
	it('Einladungen gelten 14 Tage', async () => {
		const r = await (await admin()).ruf('/api/leitung/einladen', { rolle: 'minis' });
		expect(Math.abs(r.d.bis - Date.now() - GUELTIG_MS)).toBeLessThan(10_000);
	});
});

describe('Protokoll (Entscheidung 0027)', () => {
	/** Was seit dem letzten Aufruf dazukam, mit Gruppe. */
	let bisher = new Set<string>();
	const neues = async () => {
		const { results } = await db
			.prepare('SELECT id, aktion, gruppe FROM zugriffe')
			.all<{ id: string; aktion: string; gruppe: string }>();
		const neu = results.filter((x) => !bisher.has(x.id));
		bisher = new Set(results.map((x) => x.id));
		return neu.map((x) => `${x.aktion} ${x.gruppe}`.trim()).sort();
	};
	it('Einladungen, Anfragen und Konten stehen genau einmal darin, Abgewiesenes nie', async () => {
		const a = await admin();
		await neues();
		const fuerEva = await link(a, 'eltern', 'fuechse');
		expect(await neues()).toContain('einladung-erstellt fuechse');
		const eva = geraet();
		await registrieren(eva, fuerEva, 'Eva');
		expect(await neues()).toEqual(['einladung-eingeloest fuechse']);
		await registrieren(geraet(), fuerEva, 'Karl');
		expect(await neues()).toEqual([]);

		const fuerGl = await link(a, 'gl', 'fuechse');
		expect(await neues()).toEqual(['leitung-eingeladen fuechse']);
		await eva.ruf('/api/einladung/annehmen', { code: fuerGl });
		expect(await neues()).toEqual(['leitung-beigetreten fuechse']);

		await a.ruf('/api/leitung/einladen', { rolle: 'minis' });
		const offen = (await a.ruf('/api/leitung')).d.einladungen[0].id;
		await neues();
		await a.ruf('/api/leitung/zurueckziehen', { id: offen });
		await a.ruf('/api/leitung/zurueckziehen', { id: offen });
		expect(await neues()).toEqual(['einladung-zurueckgezogen']);

		const { code } = (await a.ruf('/api/leitung/gruppencode', { gruppe: 'wichtel' })).d;
		await registrieren(geraet(), code, 'Karl', { als: 'eltern', ...KIND });
		expect(await neues()).toEqual(['anfrage-gestellt wichtel', 'gruppencode-erstellt wichtel']);
		const { anfragen } = (await a.ruf('/api/leitung')).d;
		await a.ruf('/api/leitung/anfrage', { id: anfragen[0].id, annehmen: false });
		expect(await neues()).toEqual(['anmeldung-abgelehnt wichtel']);

		const evas = (await a.ruf('/api/leitung')).d.konten.find(
			(k: { name: string }) => k.name === 'Eva'
		).id;
		await a.ruf('/api/leitung/entfernen', { id: evas, schluessel: b64(7) });
		expect(await neues()).toEqual([]);
		await a.ruf('/api/leitung/entfernen', { id: evas, schluessel: b64(1) });
		expect(await neues()).toEqual(['konto-entfernt']);
	});
	it('Gruppen und die Minis-Gruppe', async () => {
		const a = await admin();
		await neues();
		const g = { name: 'Bären', symbol: '', alterVon: 8, alterBis: 10 };
		const { id, stand } = (await a.ruf('/api/kinder/gruppe/speichern', g)).d;
		expect(await neues()).toEqual([`gruppe-angelegt ${id}`]);
		await a.ruf('/api/kinder/gruppe/speichern', { ...g, id, stand, name: 'Dachse' });
		await a.ruf('/api/kinder/gruppe/speichern', { ...g, id, stand, name: 'Veraltet' });
		expect(await neues()).toEqual([`gruppe-bearbeitet ${id}`]);
		await a.ruf('/api/minis/gruppe', { gruppe: id });
		await a.ruf('/api/minis/gruppe', { gruppe: id });
		expect(await neues()).toEqual([`minis-gruppe-gesetzt ${id}`]);
		await a.ruf('/api/minis/gruppe', { gruppe: null });
		expect(await neues()).toEqual(['minis-gruppe-gesetzt']);
	});
});

describe('Link für ein vergessenes Passwort', () => {
	const NEU = { salz: b64(6, 16), schluessel: b64(5) };
	const idVon = (name: string) =>
		db.prepare('SELECT id FROM zugaenge WHERE name = ?1').bind(name).first<string>('id');
	const erstellen = async (a: Geraet, name: string, schluessel = b64(1)) =>
		a.ruf('/api/leitung/passwort-link', { id: await idVon(name), schluessel });
	const setzen = (code: string, ip?: string) =>
		geraet(ip).ruf('/api/neues-passwort/setzen', { code, ...NEU });
	const login = (schluessel: string) =>
		geraet().ruf('/api/konto/einloggen', { email: 'eva@example.org', schluessel });

	it('gilt einmal, setzt das Passwort, beendet alle Sitzungen und hebt die Wartezeit auf', async () => {
		const a = await admin();
		const eva = await person(a, 'eltern', 'Eva', 'fuechse');
		const { code, bis } = (await erstellen(a, 'Eva')).d;
		expect(Math.abs(bis - Date.now() - 24 * 60 * 60_000)).toBeLessThan(10_000);
		const gespeichert = JSON.stringify(
			(await db.prepare('SELECT * FROM passwort_links').all()).results
		);
		expect(gespeichert).not.toContain(code);
		expect((await geraet().ruf('/api/neues-passwort/ansehen', { code })).d).toEqual({
			email: 'eva@example.org'
		});
		for (let i = 0; i < 6; i++) await login(b64(9));
		expect((await login(b64(2))).status).toBe(429);
		const r = await Promise.all([setzen(code), setzen(code)]);
		expect(r.map((x) => x.status).sort()).toEqual([200, 404]);
		expect((await eva.ruf('/api/konto')).status).toBe(401);
		expect((await login(NEU.schluessel)).status).toBe(200);
		expect((await login(b64(2))).status).toBe(401);
		expect((await setzen(code)).d.fehler).toBe('link-ungueltig');
		expect(await zahl('kind_konten')).toBe(1);
		const spur = await db.prepare('SELECT aktion FROM konto_protokoll ORDER BY aktion').all();
		expect(spur.results.map((s) => s.aktion)).toEqual(['link-erstellt', 'link-verwendet']);
	});
	it('loggt nicht ein, und der zweite Faktor bleibt nötig', async () => {
		const a = await admin();
		await person(a, 'gl', 'Eva', 'fuechse');
		await db
			.prepare("INSERT INTO zweite_faktoren VALUES (?1, 'g', 1, 0, 3, 3)")
			.bind(await idVon('Eva'))
			.run();
		const g = geraet();
		const { code } = (await erstellen(a, 'Eva')).d;
		expect((await g.ruf('/api/neues-passwort/setzen', { code, ...NEU })).status).toBe(200);
		expect((await g.ruf('/api/konto')).status).toBe(401);
		expect((await login(NEU.schluessel)).d).toEqual({ weiter: 'code' });
	});
	it('nur der Admin mit Passwort, nie für sich selbst oder einen anderen Raum', async () => {
		const a = await admin();
		const gl = await person(a, 'gl', 'Gundi', 'fuechse');
		await person(a, 'eltern', 'Eva', 'fuechse');
		expect((await erstellen(gl, 'Eva', b64(2))).status).toBe(403);
		expect((await erstellen(geraet(), 'Eva')).status).toBe(401);
		expect((await erstellen(a, 'Eva', b64(7))).status).toBe(401);
		expect((await erstellen(a, 'Testkonto')).status).toBe(403);
		await db.prepare("UPDATE zugaenge SET raum = 'anders' WHERE name = 'Eva'").run();
		expect((await erstellen(a, 'Eva')).status).toBe(403);
		expect(await zahl('passwort_links')).toBe(0);
	});
	it('ein neuer ersetzt den alten, abgelaufen oder nach eigener Änderung gilt er nicht', async () => {
		const a = await admin();
		const eva = await person(a, 'eltern', 'Eva', 'fuechse');
		const alt = (await erstellen(a, 'Eva')).d.code;
		const neu = (await erstellen(a, 'Eva')).d.code;
		expect((await setzen(alt)).status).toBe(404);
		const aendern = { schluessel: b64(2), neuSalz: b64(8, 16), neuSchluessel: b64(8) };
		expect((await eva.ruf('/api/konto/passwort', aendern)).status).toBe(200);
		expect((await setzen(neu)).status).toBe(404);
		const spaet = (await erstellen(a, 'Eva')).d.code;
		await db.prepare('UPDATE passwort_links SET bis = 1').run();
		expect((await setzen(spaet)).status).toBe(404);
	});
	it('fremde Seiten dürfen nicht', async () => {
		for (const pfad of ['ansehen', 'setzen']) {
			const r = await geraet().ruf(
				`/api/neues-passwort/${pfad}`,
				{ code: 'x'.repeat(43), ...NEU },
				{ Origin: 'https://fremd.example' }
			);
			expect(r.status).toBe(403);
		}
	});
	it('Durchprobieren wird gebremst', async () => {
		let letzte = 0;
		for (let i = 0; i < 25; i++) letzte = (await setzen('x'.repeat(43), '10.9.9.9')).status;
		expect(letzte).toBe(429);
	});
});
