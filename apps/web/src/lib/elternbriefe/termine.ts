/**
 * Termine im Elternbrief (Block F1): was Eltern der Empfängergruppen wissen
 * müssen. Die wöchentliche Gruppenstunde und die Minis-Dienste stehen nicht
 * einzeln drin, sonst wird die Liste lang und nichtssagend.
 */
import type { KalenderTermin } from '../demo/termine';

export type BriefTermin = { start: string; ende?: string; titel: string; ort: string };

/** Relevante Termine für die Gruppen, zeitlich sortiert (ohne Zeitraum-Filter). */
export function briefTermine(
	alle: readonly KalenderTermin[],
	gruppen: readonly string[]
): BriefTermin[] {
	return alle
		.filter(
			(t) =>
				(gruppen.includes(t.gruppe) || t.gruppe === 'aktion' || t.gruppe === 'pfarre') &&
				!t.gottesdienst &&
				!t.probe &&
				!t.extra &&
				!/^Gruppenstunde\b/.test(t.titel)
		)
		.map((t) => ({ start: t.start, ende: t.ende, titel: t.titel, ort: t.ort }))
		.sort((a, b) => a.start.localeCompare(b.start));
}

/** Termine zwischen zwei Tagen (JJJJ-MM-TT, beide eingeschlossen). */
export function termineImZeitraum(
	termine: readonly BriefTermin[],
	von: string,
	bis: string
): BriefTermin[] {
	return termine.filter((t) => {
		const tag = t.start.slice(0, 10);
		return tag >= von && tag <= bis;
	});
}
