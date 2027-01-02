import { beforeEach, describe, expect, it } from 'vitest';
import app from '../src/index';
import { papierkorbLeeren } from '../src/papierkorb';
import { TAG_MS } from '../../web/src/lib/verwaltung/fristen';
import { RAUM, testWelt, type Person } from './welt';

const { w, person, satz, kind: neu } = testWelt('papierkorb', ['fristen', 'minis_saetze']);

type Leute = Record<'admin' | 'verantwortlich' | 'gl' | 'mutter' | 'andere' | 'schwach', Person>;
let p: Leute;
const NAME = 'Zwetschgenbert';
const KIND = 'kind-geheim-1';

const sql = (s: string, ...werte: unknown[]) =>
	w.db
		.prepare(s)
		.bind(...werte)
		.run();
const kind = async (id: string, vorname: string, familie: [Person, string?][] = []) => {
	await neu(id, 'eins', familie);
	await sql('UPDATE kinder SET vorname = ?2 WHERE id = ?1', id, vorname);
};
const zeile = (id = KIND) =>
	w.db.prepare('SELECT * FROM kinder WHERE id = ?1').bind(id).first<Record<string, unknown>>();
const aktionen = async () =>
	(await w.db.prepare('SELECT aktion FROM zugriffe ORDER BY aktion').all()).results.map(
		(r) => r.aktion as string
	);
const loeschen = (wer: Person, mehr: object = {}) =>
	wer.ruf('/loeschen', { id: KIND, stand: 1, grund: 'leitung', tage: 30, ...mehr });
const korb = async (wer = p.admin) => (await wer.ruf('')).d;

beforeEach(async () => {
	const [admin, verantwortlich, gl, mutter, andere, schwach] = await Promise.all([
		person('admin', [['admin']]),
		person('verantwortlich', [['verantwortlich']]),
		person('gl', [['gl', 'eins']]),
		person('mutter', [], { stark: false }),
		person('andere', [], { stark: false }),
		person('schwach', [['admin']], { stark: false })
	]);
	p = { admin, verantwortlich, gl, mutter, andere, schwach };
	await kind(KIND, NAME, [[mutter]]);
});

/** Eine Zeile in jeder Tabelle, die auf das Kind zeigt. Neue Tabellen müssen hier dazu. */
async function ueberall() {
	const start = `${new Date().toISOString().slice(0, 10)}T17:00`;
	await satz('aktionen', 'lager', { titel: 'Lager' });
	await satz('termine', 'stunde', { gruppe: 'eins', start });
	await w.db.batch(
		[
			`INSERT INTO notfallkarten VALUES ('${KIND}', 'geheim', 1, 1, 'z-mutter', 1)`,
			`INSERT INTO aktion_anmeldungen (raum, aktion, kind, zugang, am, da_von) VALUES ('${RAUM}', 'lager', '${KIND}', 'z-mutter', 1, 'z-gl')`,
			`INSERT INTO aktion_fahrten VALUES ('${RAUM}', 'lager', '${KIND}', 'biete', 1, 'x', 1, 'z-mutter', 1)`,
			`INSERT INTO aktion_beitraege VALUES ('${RAUM}', 'lager', 'kuchen', '${KIND}', 1, 'z-mutter', 1)`,
			`INSERT INTO gruppen_wechsel (id, kind, von, nach, am) VALUES ('wechsel', '${KIND}', 'eins', 'zwei', 1)`,
			`INSERT INTO anwesenheit VALUES ('${RAUM}', 'stunde', '${KIND}', 'z-gl', 1)`,
			`INSERT INTO abzeichen_vergaben VALUES ('${RAUM}', '${KIND}', 'feuer', '2026-01-01', 'z-gl', 1)`,
			`INSERT INTO minis_kind (raum, sammlung, id, kind) VALUES ('${RAUM}', 'gewand', 'g', '${KIND}')`,
			`INSERT INTO minis_vertretungen (raum, id, woche, termin, tag, von) VALUES ('${RAUM}', 'v', 'w', 't', '2030-01-01', '${KIND}')`,
			`INSERT INTO protokoll_freigaben VALUES ('${KIND}', 'z-mutter', 1, 'z-admin')`,
			`INSERT INTO erkennung_zustimmungen VALUES ('${KIND}', 'eltern', 1, 'z-mutter')`,
			`INSERT INTO erkennungsfotos VALUES ('${KIND}', 'x', 1, 1, 'z-mutter')`,
			`INSERT INTO foto_zustimmungen (kind, seite, zugestimmt, fassung, am) VALUES ('${KIND}', 'eltern', 1, 'x', 1)`,
			`INSERT INTO einladungen (id, raum, pruefwert, art, von, erstellt, bis, kind) VALUES ('e', '${RAUM}', 'pw', 'person', 'z-gl', 1, 99999999999999, '${KIND}')`
		].map((s) => w.db.prepare(s))
	);
	// Verschlüsselt, darum über die echten Wege.
	const blatt = { id: KIND, stand: 0 };
	const abholung = [{ name: 'Oma', beziehung: 'Oma', telefon: '0660 1234567' }];
	for (const r of [
		await p.mutter.ruf('/../stammblatt/speichern', { ...blatt, erlaubnisse: {}, abholung }),
		await p.gl.ruf('/../stammblatt/hinweis', { ...blatt, hinweis: `${NAME} mag Kakao` })
	])
		expect(r.status).toBe(200);
}
const mitVerweis = async () => {
	const t = await w.db
		.prepare(
			`SELECT m.name AS tabelle, f."from" AS spalte FROM sqlite_master m, pragma_foreign_key_list(m.name) f
			WHERE m.type = 'table' AND f."table" = 'kinder'`
		)
		.all<{ tabelle: string; spalte: string }>();
	return t.results;
};
const anzahl = async () => {
	const n: Record<string, number> = {};
	for (const { tabelle, spalte } of await mitVerweis())
		n[`${tabelle}.${spalte}`] = (await w.db
			.prepare(`SELECT count(*) AS n FROM ${tabelle} WHERE ${spalte} = ?1`)
			.bind(KIND)
			.first<number>('n'))!;
	return n;
};

describe('Löschen und zurückholen', () => {
	it('nur die Verwaltung löscht, nur der Admin holt zurück', async () => {
		for (const wer of [p.gl, p.mutter, p.andere, p.schwach])
			expect((await loeschen(wer)).status).toBe(404);
		expect((await loeschen(p.verantwortlich)).status).toBe(200);
		for (const wer of [p.gl, p.mutter, p.schwach]) expect((await wer.ruf('')).status).toBe(404);
		const d = await korb(p.verantwortlich);
		expect(d.eintraege).toMatchObject([
			{ id: KIND, vorname: NAME, grund: 'leitung', vonName: 'verantwortlich' }
		]);
		for (const [weg, daten] of [
			['/zurueckholen', {}],
			['/endgueltig', {}],
			['/frist', { tage: 5 }],
			['/fristen', { leitung: 5, familie: 5 }]
		] as const)
			for (const wer of [p.verantwortlich, p.gl, p.mutter, p.schwach])
				expect([weg, (await wer.ruf(weg, { id: KIND, ...daten })).status]).toEqual([weg, 404]);
		expect((await p.admin.ruf('/zurueckholen', { id: KIND })).status).toBe(200);
		expect(await zeile()).toMatchObject({ status: 'aktiv', weg_am: null, weg_bis: null });
		expect(await aktionen()).toEqual(['kind-geloescht', 'wiederhergestellt']);
	});

	it('alles kommt zurück, auch die Notfallkarte, nur alte Einladungen und das Foto zum Erkennen nicht', async () => {
		await ueberall();
		const vorher = await anzahl();
		// Jede Tabelle mit Verweis auf ein Kind ist in diesem Test befüllt.
		expect(
			Object.entries(vorher)
				.filter(([, n]) => !n)
				.map(([t]) => t)
				.sort()
		).toEqual(['loeschantraege.kind', 'minis_vertretungen.uebernimmt']);
		await loeschen(p.admin);
		await p.admin.ruf('/zurueckholen', { id: KIND });
		expect(await anzahl()).toEqual({
			...vorher,
			'einladungen.kind': 0,
			'erkennungsfotos.kind': 0
		});
		// Ein offener Gruppenwechsel ist erledigt, sobald das Kind gelöscht wird.
		expect(await w.db.prepare('SELECT count(*) AS n FROM gruppen_wechsel').first('n')).toBe(0);
	});

	it('wer schon „nicht mehr dabei“ war, ist es nachher auch', async () => {
		await sql("UPDATE kinder SET status = 'gesperrt' WHERE id = ?1", KIND);
		await loeschen(p.admin);
		await p.admin.ruf('/zurueckholen', { id: KIND });
		expect(await zeile()).toMatchObject({ status: 'gesperrt' });
	});

	it('nach dem endgültigen Löschen steht das Kind nur noch im Protokoll', async () => {
		await ueberall();
		await loeschen(p.admin);
		expect((await p.admin.ruf('/endgueltig', { id: KIND })).status).toBe(200);
		const tabellen = await w.db
			.prepare(
				"SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'"
			)
			.all<{ name: string }>();
		const uebrig: string[] = [];
		for (const { name } of tabellen.results) {
			const alles = JSON.stringify((await w.db.prepare(`SELECT * FROM "${name}"`).all()).results);
			if (alles.includes(KIND) || alles.includes(NAME)) uebrig.push(name);
			expect(alles.includes(NAME), `Name in ${name}`).toBe(false);
		}
		// Der Merker hält nur die Kennung, damit eine alte Sicherung das Kind nicht zurückbringt (0054).
		expect(uebrig.sort()).toEqual(['geloescht_merker', 'zugriffe']);
	});
});

describe('Kein Weg zeigt ein gelöschtes Kind', () => {
	/** Antworten aller Lese-Wege als ein Text, je Person. */
	async function allesGelesen(wer: Person) {
		const wege = [
			...new Set(app.routes.filter((r) => r.method === 'GET').map((r) => r.path))
		].filter((x) => x.startsWith('/api/') && !x.includes('*') && x !== '/api/papierkorb');
		const texte: Record<string, string> = {};
		for (const weg of wege) {
			const pfad = weg.replace(':sammlung', 'extras').replace(/:[a-z]+(\{[^}]*\})?/gi, 'album');
			texte[weg] = await wer.ruf(`/../${pfad.replace('/api/', '')}`).then(
				(r) => JSON.stringify(r.d),
				(e: Error) => `kein JSON: ${e.message}`
			);
		}
		for (const [weg, daten] of [
			['anwesenheit/stunden', { gruppe: 'eins' }],
			['abzeichen/liste', { gruppe: 'eins' }],
			['aktionen/liste', { aktion: 'lager' }],
			['post/empfaenger', { gruppen: ['eins'] }],
			['stammblatt', { id: KIND }]
		] as const)
			texte[`POST ${weg}`] = JSON.stringify((await wer.ruf(`/../${weg}`, daten)).d);
		return texte;
	}
	const mit = (t: Record<string, string>) =>
		Object.keys(t).filter((k) => t[k].includes(KIND) || t[k].includes(NAME));

	it('vorher schon, nachher nirgends', async () => {
		await ueberall();
		await sql('UPDATE gruppen SET minis = 1 WHERE id = ?1', 'eins');
		const vorher = mit(await allesGelesen(p.admin));
		// Sonst prüft der Test nichts.
		expect(vorher).toEqual(
			expect.arrayContaining([
				'/api/kinder',
				'/api/leitung',
				'/api/minis',
				'/api/wechsel',
				'POST stammblatt',
				'POST anwesenheit/stunden',
				'POST abzeichen/liste',
				'POST aktionen/liste'
			])
		);
		expect(mit(await allesGelesen(p.mutter))).toEqual(
			expect.arrayContaining(['/api/kinder', '/api/konto'])
		);
		await loeschen(p.admin);
		for (const wer of Object.values(p)) expect(mit(await allesGelesen(wer))).toEqual([]);
		await sql('UPDATE gruppen SET minis = 0');
		// Fragt für jede Person alle Lese-Wege ab, das dauert mit jedem neuen Weg länger.
	}, 180_000);

	it('auch „wieder dabei“ und andere Änderungen gehen nicht', async () => {
		await loeschen(p.admin);
		for (const [weg, daten] of [
			['sperren', { gesperrt: false }],
			['name', { vorname: 'A', nachname: 'B' }],
			['gruppe', { gruppe: 'zwei', dabei: true }]
		] as const)
			expect(
				(await p.admin.ruf(`/../kinder/${weg}`, { id: KIND, stand: 2, ...daten })).status
			).toBe(404);
		expect((await loeschen(p.admin, { stand: 2 })).status).toBe(404);
	});
});

describe('Fristen', () => {
	it('Standard: Leitung 30 Tage, Familie sofort. Der Admin stellt um', async () => {
		expect((await korb()).fristen).toEqual({ leitung: 30, familie: 0 });
		expect((await p.admin.ruf('/fristen', { leitung: 5, familie: 10 })).status).toBe(200);
		expect((await korb()).fristen).toEqual({ leitung: 5, familie: 10 });
		for (const falsch of [
			{ leitung: 91, familie: 0 },
			{ leitung: 30, familie: 29 },
			{ leitung: -1, familie: 0 },
			{ leitung: 1.5, familie: 0 },
			{ leitung: '5', familie: 0 }
		])
			expect((await p.admin.ruf('/fristen', falsch)).status).toBe(400);
	});
	it('eine andere Frist als die eingestellte wählt nur der Admin', async () => {
		expect((await loeschen(p.verantwortlich, { tage: 0 })).status).toBe(409);
		expect((await loeschen(p.verantwortlich, { tage: 90 })).status).toBe(409);
		expect(await zeile()).toMatchObject({ weg_am: null });
		expect((await loeschen(p.admin, { tage: 5 })).status).toBe(200);
		const z = (await zeile())!;
		expect((z.weg_bis as number) - (z.weg_am as number)).toBe(5 * TAG_MS);
	});
	it('eine neue Einstellung ändert nichts, was schon im Papierkorb liegt', async () => {
		await loeschen(p.admin);
		const vorher = (await zeile())!.weg_bis;
		await p.admin.ruf('/fristen', { leitung: 1, familie: 0 });
		expect((await zeile())!.weg_bis).toBe(vorher);
	});
	it('die Frist eines Kindes lässt sich kürzen, aber nicht über 90 Tage strecken', async () => {
		await loeschen(p.admin);
		expect((await p.admin.ruf('/frist', { id: KIND, tage: 5 })).status).toBe(200);
		expect((await korb()).eintraege[0].bis).toBeLessThanOrEqual(Date.now() + 5 * TAG_MS);
		await sql('UPDATE kinder SET weg_am = weg_am - ?1', 60 * TAG_MS);
		expect((await p.admin.ruf('/frist', { id: KIND, tage: 31 })).status).toBe(400);
		expect((await p.admin.ruf('/frist', { id: KIND, tage: 30 })).status).toBe(200);
	});
	it('0 Tage: sofort ganz weg', async () => {
		expect((await loeschen(p.admin, { tage: 0 })).status).toBe(200);
		expect(await zeile()).toBeNull();
		expect(await aktionen()).toEqual(['endgueltig-geloescht', 'kind-geloescht']);
	});
	it('abgelaufen: unsichtbar, nicht zurückzuholen und in der Nacht weg', async () => {
		await kind('bleibt', 'Berta');
		await loeschen(p.admin);
		await sql('UPDATE kinder SET weg_bis = ?1 WHERE id = ?2', Date.now() - 1, KIND);
		expect((await korb()).eintraege).toEqual([]);
		expect((await p.admin.ruf('/zurueckholen', { id: KIND })).status).toBe(404);
		await papierkorbLeeren(w.db);
		expect(await zeile()).toBeNull();
		expect(await zeile('bleibt')).not.toBeNull();
	});
});

describe('Die Familie verlangt die Löschung', () => {
	const antrag = () => p.mutter.ruf('/antrag', { id: KIND });
	const imKonto = async () => (await p.mutter.ruf('/../kinder')).d.kinder[0]?.loeschantrag;

	it('nur die eigene Familie, höchstens ein offener Antrag, zurückziehen geht', async () => {
		for (const wer of [p.andere, p.gl, p.admin])
			expect((await wer.ruf('/antrag', { id: KIND })).status).toBe(404);
		expect((await antrag()).status).toBe(200);
		expect((await antrag()).status).toBe(404);
		expect(await imKonto()).toMatchObject({ abgelehntAm: null });
		expect((await p.andere.ruf('/antrag/zurueckziehen', { id: KIND })).status).toBe(404);
		expect((await p.mutter.ruf('/antrag/zurueckziehen', { id: KIND })).status).toBe(200);
		expect(await imKonto()).toBeNull();
	});
	it('bestätigt heißt: sofort endgültig', async () => {
		await antrag();
		expect((await korb(p.verantwortlich)).antraege).toMatchObject([
			{ id: KIND, tage: 0, vonName: 'mutter', gruppen: ['eins'] }
		]);
		// Der Dialog „Löschen“ beim Kind weiß noch nichts vom Antrag: Dann geschieht nichts.
		expect((await loeschen(p.verantwortlich)).status).toBe(409);
		const r = await loeschen(p.verantwortlich, { grund: 'familie', tage: 0 });
		expect(r.status).toBe(200);
		expect(await zeile()).toBeNull();
		expect(await aktionen()).toEqual(
			expect.arrayContaining(['loeschung-bestaetigt', 'endgueltig-geloescht'])
		);
	});
	it('mit eingestellter Frist nie länger als 28 Tage ab dem Antrag', async () => {
		await p.admin.ruf('/fristen', { leitung: 30, familie: 28 });
		await antrag();
		await sql('UPDATE loeschantraege SET am = am - ?1', 20 * TAG_MS);
		expect((await korb()).antraege[0]).toMatchObject({ tage: 8, hoechstens: 8 });
		expect((await loeschen(p.admin, { grund: 'familie', tage: 9 })).status).toBe(409);
		expect((await loeschen(p.admin, { grund: 'familie', tage: 8 })).status).toBe(200);
		expect((await p.admin.ruf('/frist', { id: KIND, tage: 9 })).status).toBe(400);
		// Zurückgeholt ist der Antrag wieder offen, die Familie wartet ja noch.
		await p.admin.ruf('/zurueckholen', { id: KIND });
		expect((await korb()).antraege).toHaveLength(1);
	});
	it('ablehnen nur mit Begründung, die Familie liest sie und kann es neu beantragen', async () => {
		await antrag();
		const nein = (begruendung: string, wer = p.verantwortlich) =>
			wer.ruf('/antrag/ablehnen', { id: KIND, begruendung });
		expect((await nein('kurz')).status).toBe(400);
		expect((await nein('Das geht noch nicht.', p.gl)).status).toBe(404);
		expect((await nein('Das geht noch nicht.')).status).toBe(200);
		expect(await imKonto()).toMatchObject({ begruendung: 'Das geht noch nicht.' });
		expect((await korb()).antraege).toEqual([]);
		expect((await loeschen(p.admin, { grund: 'familie', tage: 0 })).status).toBe(409);
		expect((await antrag()).status).toBe(200);
		expect(await imKonto()).toMatchObject({ abgelehntAm: null, begruendung: null });
	});
});
