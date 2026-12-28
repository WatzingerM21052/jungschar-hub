import type { D1Database } from '@cloudflare/workers-types';
import { tagPlus } from '../../web/src/lib/minis/dienstwochen';
import { EXTRA_LOESCH_TAGE } from '../../web/src/lib/minis/extras';
import { tagVor } from './kindrechte';
import { jetztInWien } from './minisLage';

/** So lange wartet eine Anfrage auf Antwort. Dieselbe Zahl steht in der App (`ANFRAGE_TAGE`). */
export const ANFRAGE_TAGE = 30;
export const ANFRAGE_MS = ANFRAGE_TAGE * 24 * 60 * 60_000;

/**
 * Namen und Adressen fremder Leute sollen nicht ewig herumliegen (Entscheidung
 * 0010): Unbeantwortete Anfragen verschwinden, und mit ihnen Konten, die sonst
 * nichts haben. Wer eine Rolle, ein Kind oder eine jüngere Anfrage hat, bleibt.
 */
export async function alteAnfragenLoeschen(db: D1Database, jetzt = Date.now()): Promise<void> {
	const grenze = jetzt - ANFRAGE_MS;
	await db.batch([
		// Zuerst die Konten: Danach wüsste niemand mehr, wessen Anfrage abgelaufen ist.
		db
			.prepare(
				`DELETE FROM zugaenge WHERE testkonto = 0
					AND id IN (SELECT zugang FROM anfragen WHERE erstellt <= ?1)
					AND NOT EXISTS (SELECT 1 FROM anfragen WHERE zugang = zugaenge.id AND erstellt > ?1)
					AND NOT EXISTS (SELECT 1 FROM rollen WHERE zugang = zugaenge.id)
					AND NOT EXISTS (SELECT 1 FROM kind_konten WHERE zugang = zugaenge.id)`
			)
			.bind(grenze),
		db.prepare('DELETE FROM anfragen WHERE erstellt <= ?1').bind(grenze)
	]);
}

/** Gelöschte Fundstücke lassen sich kurz zurückholen, danach verschwinden sie ganz, samt Meldungen. */
export async function alteFundeLoeschen(db: D1Database, jetzt = Date.now()): Promise<void> {
	await db
		.prepare("DELETE FROM fundstuecke WHERE weg = 'geloescht' AND weg_am <= ?1")
		.bind(jetzt - ANFRAGE_MS)
		.run();
}

/** So lange weiß die Leitung noch, welche Familie sich gemeldet hatte (Entscheidung 0025). */
export const FUND_NAMEN_MS = 365 * 24 * 60 * 60_000;
/** Danach bleibt nur der Gegenstand im Archiv. */
export async function alteFundNamenLoeschen(db: D1Database, jetzt = Date.now()): Promise<void> {
	await db
		.prepare(
			`DELETE FROM fund_meldungen
			WHERE fund IN (SELECT id FROM fundstuecke WHERE weg = 'abgeholt' AND weg_am <= ?1)`
		)
		.bind(jetzt - FUND_NAMEN_MS)
		.run();
}

/** So lange bleibt eine erledigte Rückmeldung (Entscheidung 0026). Offenes verschwindet nie von selbst. */
export const RUECKMELDUNG_MS = 365 * 24 * 60 * 60_000;
export async function alteRueckmeldungenLoeschen(
	db: D1Database,
	jetzt = Date.now()
): Promise<void> {
	await db
		.prepare('DELETE FROM rueckmeldungen WHERE erledigt_am <= ?1')
		.bind(jetzt - RUECKMELDUNG_MS)
		.run();
}

/**
 * Protokoll (Entscheidung 0027): vier Jahre, Änderungen an Konten und Rollen
 * eines. Dieselben Fristen stehen in der Datenschutzerklärung.
 */
export async function altesProtokollLoeschen(db: D1Database, jetzt = Date.now()): Promise<void> {
	const vor = (jahre: number) => Date.parse(tagVor(jahre, jetzt));
	await db.batch([
		db.prepare('DELETE FROM zugriffe WHERE am < ?1').bind(vor(4)),
		db.prepare('DELETE FROM konto_protokoll WHERE am < ?1').bind(vor(1))
	]);
}

/** Gelöschte Alben lassen sich gleich lang zurückholen. Solange noch Fotos da sind, warten sie auf `alteFotosLoeschen`. */
export async function alteAlbenLoeschen(db: D1Database, jetzt = Date.now()): Promise<void> {
	await db
		.prepare(
			'DELETE FROM alben WHERE weg_am <= ?1 AND NOT EXISTS (SELECT 1 FROM fotos WHERE album = alben.id)'
		)
		.bind(jetzt - ANFRAGE_MS)
		.run();
}

/** Bis wann eine Zeile gilt: der Tag ihres Kalendertermins, sonst ihr eigener. Termine verschieben sich. */
export const giltBis = (
	t: string
) => `coalesce((SELECT substr(s.json ->> '$.start', 1, 10) FROM saetze s
	WHERE s.raum = ${t}.raum AND s.sammlung = 'termine' AND s.id = ${t}.id), ${t}.tag)`;

/**
 * Minis-Dienste bleiben zwölf Monate gespeichert (Konzept V10), Notizen zu
 * Extra-Diensten nur ein paar Tage: Bei einem Begräbnis stehen dort Namen.
 */
export async function alteDiensteLoeschen(db: D1Database, jetzt = Date.now()): Promise<void> {
	const grenze = tagVor(1, jetzt);
	const notizen = tagPlus(jetztInWien(jetzt).slice(0, 10), -EXTRA_LOESCH_TAGE);
	await db.batch([
		...['minis_saetze', 'minis_kind'].map((t) =>
			db.prepare(`DELETE FROM ${t} WHERE tag <> '' AND ${giltBis(t)} < ?1`).bind(grenze)
		),
		db.prepare('DELETE FROM minis_vertretungen WHERE tag < ?1').bind(grenze),
		db
			.prepare(
				`UPDATE minis_saetze SET json = json_remove(json, '$.notiz')
				WHERE sammlung = 'extras' AND json ->> '$.notiz' IS NOT NULL
					AND ${giltBis('minis_saetze')} < ?1`
			)
			.bind(notizen)
	]);
}
