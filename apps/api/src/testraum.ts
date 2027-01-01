import type { D1Database } from '@cloudflare/workers-types';
import { BETRIEB_SAMMLUNGEN, SAMMLUNGEN } from './sammlungen';

/*
 * Testraum (Entscheidung 0005): speichert die Fantasiedaten der Testversion
 * Datensatz für Datensatz. Der Server prüft Form und Größe, aber keine
 * fachlichen Regeln. Darum ist er nur für erfundene Daten da und, für Admin
 * und Verantwortliche, für Inhalte ohne Personen (Entscheidung 0015). Alles
 * andere bekommt eigene Endpunkte, die jede Regel selbst durchsetzen.
 *
 * Gratis-Tarif: 10 ms Rechenzeit je Anfrage. Deshalb baut die Datenbank das
 * JSON zusammen und zerlegt es, nicht der Worker.
 */
export type Aenderung = {
	/** Sammlung */
	s: string;
	id: string;
	pos: number;
	/** Datensatz als JSON-Text, `null` = gelöscht */
	j: string | null;
	/** `stand` des Datensatzes, den das Gerät zuletzt gesehen hat (0 = neu) */
	basis: number;
};

export const HOECHSTENS_AENDERUNGEN = 250;
export const HOECHSTENS_ZEICHEN_JE_SATZ = 64_000;
export const HOECHSTENS_ZEICHEN_JE_ANFRAGE = 300_000;
const SEITE = 250;

export const ALLE: ReadonlySet<string> = new Set(SAMMLUNGEN);
export const NUR_INHALTE: ReadonlySet<string> = new Set(BETRIEB_SAMMLUNGEN);

/** Prüft die Form einer Schreibanfrage. Gibt einen Fehlertext oder `null` zurück. */
export function formFehler(x: unknown, bekannt: ReadonlySet<string> = ALLE): string | null {
	if (!Array.isArray(x)) return 'aenderungen fehlt';
	if (x.length === 0) return 'nichts zu speichern';
	if (x.length > HOECHSTENS_AENDERUNGEN) return 'zu viele Änderungen';
	const gesehen = new Set<string>();
	for (const a of x as Partial<Aenderung>[]) {
		if (!a || typeof a !== 'object') return 'ungültige Änderung';
		if (typeof a.s !== 'string' || !bekannt.has(a.s)) return 'unbekannte Sammlung';
		if (typeof a.id !== 'string' || !a.id || a.id.length > 300) return 'ungültige ID';
		if (typeof a.pos !== 'number' || !Number.isFinite(a.pos)) return 'ungültige Position';
		if (!Number.isSafeInteger(a.basis) || a.basis! < 0) return 'ungültiger Stand';
		if (a.j !== null) {
			if (typeof a.j !== 'string') return 'ungültiger Datensatz';
			if (a.j.length > HOECHSTENS_ZEICHEN_JE_SATZ) return 'Datensatz zu groß';
			// Keine Fotos und Dateien im Testraum.
			if (/"(data:[a-z]+\/|blob:)/i.test(a.j)) return 'Dateien sind hier nicht erlaubt';
		}
		const schluessel = `${a.s}\n${a.id}`;
		if (gesehen.has(schluessel)) return 'Datensatz doppelt';
		gesehen.add(schluessel);
	}
	return null;
}

export type Kopf = { stand: number; epoche: number };

async function kopf(db: D1Database, raum: string): Promise<Kopf> {
	const z = await db
		.prepare('SELECT stand, epoche FROM raeume WHERE raum = ?1')
		.bind(raum)
		.first<Kopf>();
	return z ?? { stand: 0, epoche: 1 };
}

/**
 * Eine Seite aller Datensätze, die nach `seit` geändert wurden, als fertiger
 * JSON-Text: `[sammlung, id, pos, stand, geloescht, datensatz]` je Eintrag.
 * `weiter` ist die Marke für die nächste Seite.
 */
export async function lesen(
	db: D1Database,
	raum: string,
	seit: number,
	nach: { s: string; id: string } | null,
	/** Nur diese Sammlungen, sonst alle. */
	nur: readonly string[] | null = null
): Promise<string> {
	const k = await kopf(db, raum);
	const z = await db
		.prepare(
			`SELECT json_group_array(json_array(sammlung, id, pos, stand, geloescht, json(json))) AS saetze,
				count(*) AS zahl
			FROM (
				SELECT sammlung, id, pos, stand, geloescht, json FROM saetze
				WHERE raum = ?1 AND stand > ?2 AND (sammlung, id) > (?3, ?4)
					AND (?5 IS NULL OR sammlung IN (SELECT value FROM json_each(?5)))
				ORDER BY sammlung, id LIMIT ${SEITE}
			)`
		)
		.bind(raum, seit, nach?.s ?? '', nach?.id ?? '', nur && JSON.stringify(nur))
		.first<{ saetze: string; zahl: number }>();
	const voll = (z?.zahl ?? 0) === SEITE;
	return `{"stand":${k.stand},"epoche":${k.epoche},"voll":${voll},"saetze":${z?.saetze ?? '[]'}}`;
}

/**
 * Eine Aktion mit Anmeldungen, ihr Kalendertermin und eine Gruppenstunde mit
 * eingetragener Anwesenheit lassen sich nicht löschen (`d` ist der Datensatz).
 * Er kommt dann wie bei einem Konflikt zurück.
 */
const IN_VERWENDUNG = `(EXISTS (
	SELECT 1 FROM aktion_anmeldungen n JOIN kinder x ON x.id = n.kind AND x.status = 'aktiv'
	WHERE n.raum = d.raum AND n.aktion = CASE d.sammlung
		WHEN 'aktionen' THEN d.id WHEN 'termine' THEN d.json ->> '$.aktionId' END)
	OR (d.sammlung = 'termine' AND EXISTS (
		SELECT 1 FROM anwesenheit_listen l WHERE l.raum = d.raum AND l.termin = d.id)))`;

export type SchreibErgebnis =
	| { art: 'epoche'; epoche: number }
	| { art: 'ok'; stand: number; epoche: number; abgelehnt: string };

/**
 * Speichert Änderungen in einem Zug. Hat inzwischen jemand anderes einen
 * Datensatz geändert (`stand` passt nicht zu `basis`), bleibt dessen Fassung
 * stehen und kommt unter `abgelehnt` zurück.
 */
export async function schreiben(
	db: D1Database,
	raum: string,
	epoche: number,
	aenderungen: Aenderung[]
): Promise<SchreibErgebnis> {
	const liste = JSON.stringify(aenderungen);
	const [, , abgelehnt, neu] = await db.batch<Record<string, unknown>>([
		// Nur in der Epoche, die das Gerät kennt: Nach „Zurücksetzen“ schreibt kein altes Gerät weiter.
		db
			.prepare(
				`INSERT INTO raeume (raum, stand, epoche) VALUES (?1, 1, 1)
				ON CONFLICT (raum) DO UPDATE SET stand = stand + 1 WHERE epoche = ?2`
			)
			.bind(raum, epoche),
		db
			.prepare(
				`INSERT INTO saetze (raum, sammlung, id, pos, json, stand, geloescht)
				SELECT ?1, e.value ->> '$.s', e.value ->> '$.id', e.value ->> '$.pos',
					coalesce(e.value ->> '$.j', 'null'), r.stand, (e.value ->> '$.j') IS NULL
				FROM json_each(?2) e
				JOIN raeume r ON r.raum = ?1 AND r.epoche = ?3
				LEFT JOIN saetze d ON d.raum = ?1 AND d.sammlung = e.value ->> '$.s' AND d.id = e.value ->> '$.id'
				WHERE coalesce(d.stand, 0) = e.value ->> '$.basis'
					AND NOT ((e.value ->> '$.j') IS NULL AND ${IN_VERWENDUNG})
				ON CONFLICT (raum, sammlung, id) DO UPDATE SET
					pos = excluded.pos, json = excluded.json,
					stand = excluded.stand, geloescht = excluded.geloescht`
			)
			.bind(raum, liste, epoche),
		db
			.prepare(
				`SELECT json_group_array(json_array(d.sammlung, d.id, d.pos, d.stand, d.geloescht, json(d.json))) AS saetze
				FROM json_each(?2) e
				JOIN raeume r ON r.raum = ?1
				JOIN saetze d ON d.raum = ?1 AND d.sammlung = e.value ->> '$.s' AND d.id = e.value ->> '$.id'
				WHERE d.stand <> r.stand`
			)
			.bind(raum, liste),
		db.prepare('SELECT stand, epoche FROM raeume WHERE raum = ?1').bind(raum)
	]);
	const k = neu.results[0] as unknown as Kopf;
	if (k.epoche !== epoche) return { art: 'epoche', epoche: k.epoche };
	return {
		art: 'ok',
		...k,
		abgelehnt: String(abgelehnt.results[0]?.saetze ?? '[]')
	};
}

/** Leert den Raum und beginnt eine neue Epoche. Das Gerät füllt ihn danach frisch. */
export async function leeren(db: D1Database, raum: string): Promise<Kopf> {
	await db.batch([
		db.prepare('DELETE FROM saetze WHERE raum = ?1').bind(raum),
		...[
			'aktion_anmeldungen',
			'anwesenheit',
			'anwesenheit_listen',
			'abzeichen_vergaben',
			'post',
			'zusagen'
		].map((t) => db.prepare(`DELETE FROM ${t} WHERE raum = ?1`).bind(raum)),
		db
			.prepare(
				`INSERT INTO raeume (raum, stand, epoche) VALUES (?1, 1, 2)
				ON CONFLICT (raum) DO UPDATE SET stand = stand + 1, epoche = epoche + 1`
			)
			.bind(raum)
	]);
	return kopf(db, raum);
}
