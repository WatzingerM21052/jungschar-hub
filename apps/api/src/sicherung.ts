import type { D1Database, R2Bucket } from '@cloudflare/workers-types';
import {
	DAUER_HOECHSTENS,
	DAUER_MINDESTENS,
	DAUER_STANDARD
} from '../../web/src/lib/verwaltung/sicherung';
import { einpacken, pfefferAus, type Pfeffer } from './krypto';
import { wer } from './kindrechte';
import { daten, eingeloggt, ungueltig, weg } from './mitKonto';
import { BETRIEB } from './rollen';
import { IST_ADMIN } from './zustimmung';

/*
 * Verschlüsselte Sicherung der Datenbank (Entscheidung 0054). Ein Lauf darf im
 * Gratis-Tarif nur 10 ms rechnen, darum schreibt jeder nur ein kleines Stück
 * und merkt sich, wo es weitergeht. Zurück geht es mit `werkzeuge/wiederherstellen.mjs`.
 */
const TAG_MS = 24 * 60 * 60_000;
/** Länger ohne fertige Sicherung: Die Verwaltung warnt. */
const UEBERFAELLIG_MS = 2 * TAG_MS;

const STUECK_ZEICHEN = 250_000;
const ZEILEN_JE_ABFRAGE = 400;
/** Jede kostet eine Abfrage, erlaubt sind 50 je Lauf. */
const TABELLEN_JE_LAUF = 12;

/** Kurzlebiges und Geheimes: Ein ausgeloggtes Gerät darf aus einer Sicherung nicht zurückkommen. */
export const NICHT_GESICHERT = [
	...['sitzungen', 'halbe_anmeldungen', 'passwort_links', 'verbrauchte_aufgaben', 'fehlversuche'],
	...['einrichtung', 'd1_migrations', 'sicherungen', 'geloescht_merker'],
	// Nach einem Widerruf soll das Foto nirgends mehr liegen (0037). Die Familie lädt es neu hoch.
	...['erkennungsfotos'],
	...['push_geraete', 'push_meldungen', 'push_zustellung', 'push_ausweis', 'push_tage'],
	...['mail_codes', 'mail_tage', 'mail_stand']
];

const ORDNER = 'sicherung';
export const teilName = (id: string, nr: number) => `${ORDNER}/${id}/${nr}`;
export const fertigName = (id: string) => `${ORDNER}/${id}/fertig`;
export const MERKER_NAME = `${ORDNER}/geloescht`;

type Lager = Pick<R2Bucket, 'put' | 'delete'>;
type Stand = {
	id: string;
	tabelle: string;
	ab: string | null;
	teile: number;
	zeilen: number;
	bytes: number;
};
type Tabelle = { name: string; spalten: string[]; schluessel: string[] };

const alsBytes = (s: string) => new Uint8Array(new TextEncoder().encode(s));
const alsName = (s: string) => `"${s.replaceAll('"', '""')}"`;

async function tabellen(db: D1Database, ab: string): Promise<Tabelle[]> {
	const r = await db
		.prepare(
			`SELECT m.name, (SELECT json_group_array(json_array(name, pk)) FROM pragma_table_info(m.name)) AS spalten
			FROM sqlite_master m WHERE m.type = 'table' AND m.name >= ?1
				AND m.name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND m.name NOT LIKE '\\_cf%' ESCAPE '\\'
				AND m.name NOT IN (SELECT value FROM json_each(?2))
			ORDER BY m.name LIMIT ${TABELLEN_JE_LAUF + 1}`
		)
		.bind(ab, JSON.stringify(NICHT_GESICHERT))
		.all<{ name: string; spalten: string }>();
	return r.results.map(({ name, spalten }) => {
		const s = JSON.parse(spalten) as [string, number][];
		const schluessel = s.filter(([, pk]) => pk).sort((a, b) => a[1] - b[1]);
		if (!schluessel.length) throw new Error(`Tabelle ohne Schlüssel: ${name}`);
		return { name, spalten: s.map(([n]) => n), schluessel: schluessel.map(([n]) => n) };
	});
}

/** Zeilen nach dem Schlüssel `ab`, so viele, wie in ein Stück passen, mindestens eine. */
async function zeilenAus(db: D1Database, t: Tabelle, ab: string | null, platz: number) {
	const key = t.schluessel.map(alsName).join(', ');
	const nach = t.schluessel.map((_, i) => `json_extract(?1, '$[${i}]')`).join(', ');
	const r = await db
		.prepare(
			`WITH roh AS (
				SELECT json_array(${t.spalten.map(alsName).join(', ')}) AS z, json_array(${key}) AS k,
					row_number() OVER (ORDER BY ${key}) AS n
				FROM ${alsName(t.name)} WHERE ?1 IS NULL OR (${key}) > (${nach})
				ORDER BY ${key} LIMIT ${ZEILEN_JE_ABFRAGE}),
			gezaehlt AS (SELECT z, k, n, sum(length(z)) OVER (ORDER BY n) AS summe FROM roh)
			SELECT z, k, (SELECT count(*) FROM roh) AS alle FROM gezaehlt
			WHERE n = 1 OR summe <= ?2 ORDER BY n`
		)
		.bind(ab, platz)
		.all<{ z: string; k: string; alle: number }>();
	const z = r.results;
	const ganz = !z.length || (z.length === z[0].alle && z[0].alle < ZEILEN_JE_ABFRAGE);
	return { zeilen: z.map((x) => x.z), bis: z.at(-1)?.k ?? ab, ganz };
}

const dauerVon = async (db: D1Database): Promise<number> =>
	(await db.prepare('SELECT tage FROM sicherung_dauer').first<number>('tage')) ?? DAUER_STANDARD;

/** Löscht Sicherungen, deren Zeit um ist, auch halbe. Zuerst die Dateien: Sonst wüsste niemand mehr von ihnen. */
export async function alteSicherungenLoeschen(
	db: D1Database,
	lager: Lager,
	jetzt = Date.now()
): Promise<void> {
	const grenze = jetzt - (await dauerVon(db)) * TAG_MS;
	const alt = await db
		.prepare('SELECT id, teile FROM sicherungen WHERE begonnen <= ?1 ORDER BY begonnen LIMIT 30')
		.bind(grenze)
		.all<{ id: string; teile: number }>();
	for (const { id, teile } of alt.results) {
		// Eines mehr als gezählt: Der Lauf kann nach dem Schreiben abgebrochen sein.
		const namen = [fertigName(id), ...Array.from({ length: teile + 1 }, (_, i) => teilName(id, i))];
		for (let i = 0; i < namen.length; i += 1000) await lager.delete(namen.slice(i, i + 1000));
		await db.prepare('DELETE FROM sicherungen WHERE id = ?1').bind(id).run();
	}
	await db
		.prepare('DELETE FROM geloescht_merker WHERE am <= ?1')
		.bind(jetzt - (DAUER_HOECHSTENS + 1) * TAG_MS)
		.run();
}

async function abschliessen(db: D1Database, lager: Lager, pfeffer: Pfeffer, s: Stand, am: number) {
	const merker = await db.prepare('SELECT art, id FROM geloescht_merker ORDER BY art, id').all();
	const packen = (name: string, was: unknown) =>
		einpacken(pfeffer, name, alsBytes(JSON.stringify(was))).then((b) => lager.put(name, b));
	await packen(MERKER_NAME, merker.results);
	await packen(fertigName(s.id), { teile: s.teile, zeilen: s.zeilen, am });
	await db.prepare('UPDATE sicherungen SET fertig = ?2 WHERE id = ?1').bind(s.id, am).run();
}

/** Ein Lauf: das nächste Stück der heutigen Sicherung. `true`, wenn sie fertig ist. */
export async function sichern(
	db: D1Database,
	lager: Lager | undefined,
	geheimnis: string | undefined,
	jetzt = Date.now()
): Promise<boolean> {
	const pfeffer = await pfefferAus(geheimnis);
	if (!lager || !pfeffer) throw new Error('Sicherung nicht eingerichtet');
	const tag = new Date(jetzt).toISOString().slice(0, 10);
	const da = await db
		.prepare('SELECT id, tabelle, ab, teile, zeilen, bytes, fertig FROM sicherungen WHERE tag = ?1')
		.bind(tag)
		.first<Stand & { fertig: number | null }>();
	if (da?.fertig) return true;
	if (!da) {
		await alteSicherungenLoeschen(db, lager, jetzt);
		await db
			.prepare('INSERT INTO sicherungen (id, tag, begonnen) VALUES (?1, ?2, ?3)')
			.bind(crypto.randomUUID(), tag, jetzt)
			.run();
		return false;
	}

	const s: Stand = { ...da };
	const liste = await tabellen(db, s.tabelle);
	const stueck: string[] = [];
	let platz = STUECK_ZEICHEN;
	let fertig = liste.length <= TABELLEN_JE_LAUF;
	for (const [i, t] of liste.slice(0, TABELLEN_JE_LAUF).entries()) {
		const { zeilen, bis, ganz } = await zeilenAus(db, t, t.name === s.tabelle ? s.ab : null, platz);
		if (zeilen.length)
			stueck.push(
				`{"t":${JSON.stringify(t.name)},"s":${JSON.stringify(t.spalten)},"z":[${zeilen.join(',')}]}`
			);
		s.zeilen += zeilen.length;
		platz -= zeilen.reduce((n, z) => n + z.length, 0);
		const naechste = liste[i + 1]?.name;
		if (ganz && naechste) [s.tabelle, s.ab] = [naechste, null];
		else [s.tabelle, s.ab] = [t.name, bis];
		if (!ganz || (platz <= 0 && naechste)) {
			fertig = false;
			break;
		}
	}
	if (stueck.length) {
		const name = teilName(s.id, s.teile);
		const b = await einpacken(pfeffer, name, alsBytes(stueck.join('\n')));
		await lager.put(name, b);
		s.teile++;
		s.bytes += b.length;
	}
	await db
		.prepare(
			'UPDATE sicherungen SET tabelle = ?2, ab = ?3, teile = ?4, zeilen = ?5, bytes = ?6 WHERE id = ?1'
		)
		.bind(s.id, s.tabelle, s.ab, s.teile, s.zeilen, s.bytes)
		.run();
	if (fertig) await abschliessen(db, lager, pfeffer, s, jetzt);
	return fertig;
}

/* ---------- Für die Verwaltung: Stand und Dauer, nur der Admin ---------- */

export const sicherung = eingeloggt();
sicherung.use('*', async (c, next) =>
	c.get('ich').raum === BETRIEB ? next() : c.json({ fehler: 'kein-zutritt' }, 403)
);

sicherung.get('/', async (c) => {
	const werte = wer(c.get('ich')).slice(0, 3);
	const r = await c.env.DB.prepare(
		`SELECT (SELECT max(fertig) FROM sicherungen) AS letzte,
			(SELECT count(*) FROM sicherungen WHERE fertig IS NOT NULL) AS anzahl,
			(SELECT min(begonnen) FROM sicherungen) AS erste,
			(SELECT tage FROM sicherung_dauer) AS tage
		WHERE ?1 IS NOT NULL AND ${IST_ADMIN}`
	)
		.bind(...werte)
		.first<{ letzte: number | null; anzahl: number; erste: number | null; tage: number | null }>();
	if (!r) return weg(c);
	const zuletzt = r.letzte ?? r.erste;
	return c.json({
		letzte: r.letzte,
		anzahl: r.anzahl,
		tage: r.tage ?? DAUER_STANDARD,
		ueberfaellig: zuletzt !== null && Date.now() - zuletzt > UEBERFAELLIG_MS
	});
});

/** Kürzer wirkt sofort: Ältere Sicherungen sind danach weg. */
sicherung.post('/dauer', async (c) => {
	const { tage } = await daten(c);
	if (!Number.isInteger(tage)) return ungueltig(c);
	if ((tage as number) < DAUER_MINDESTENS || (tage as number) > DAUER_HOECHSTENS)
		return ungueltig(c);
	const r = await c.env.DB.prepare(
		`INSERT INTO sicherung_dauer (einzig, tage) SELECT 1, ?4 WHERE ?1 IS NOT NULL AND ${IST_ADMIN}
		ON CONFLICT (einzig) DO UPDATE SET tage = excluded.tage`
	)
		.bind(...wer(c.get('ich')).slice(0, 3), tage)
		.run();
	if (!r.meta.changes) return weg(c);
	if (c.env.DATEIEN) await alteSicherungenLoeschen(c.env.DB, c.env.DATEIEN);
	return c.json({ ok: true });
});
