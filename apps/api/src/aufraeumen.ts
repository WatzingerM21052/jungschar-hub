import type { D1Database } from '@cloudflare/workers-types';
import { tagVor } from './kindrechte';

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

/** Minis-Dienste bleiben zwölf Monate gespeichert (Konzept V10). */
export async function alteDiensteLoeschen(db: D1Database, jetzt = Date.now()): Promise<void> {
	const grenze = tagVor(1, jetzt);
	await db.batch(
		['minis_saetze', 'minis_kind', 'minis_vertretungen'].map((t) =>
			db.prepare(`DELETE FROM ${t} WHERE tag <> '' AND tag < ?1`).bind(grenze)
		)
	);
}
