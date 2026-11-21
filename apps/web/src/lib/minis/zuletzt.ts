/**
 * „Zuletzt dran“ auf den Mini-Karten im Reiter „Minis“ (P9f2c Nachschliff,
 * ersetzt das Wochenband): reine Logik ohne Zustand. Vergangene Dienste
 * zählen nach denselben Regeln wie `einsaetze` (Gerechtigkeit, Spez. §2):
 * vergangene Gottesdienste veröffentlichter Wochen, wo abgehakt ist, wer da
 * war, sonst wer eingeteilt war; dazu bestätigte Extra-Dienste. Ohne `seit`
 * gibt es keine Archivgrenze: „Noch kein Dienst“ heißt dann wirklich nie.
 *
 * Der nächste Dienst: der erste künftige Gottesdienst einer veröffentlichten
 * Woche, bei dem der Mini laut Plan dient (bestätigte Vertretungen
 * eingerechnet), oder ein künftiger bestätigter Extra-Dienst.
 */
import {
	gottesdiensteDerWoche,
	kannMelden,
	type Dienstwoche,
	type Gottesdienst,
	type Vertretung
} from './dienstwochen';
import { eingeteiltBei, erfassungVon, type MinisAnwesenheit } from './gerechtigkeit';

/** Beginn (lokale Zeit „JJJJ-MM-TTTHH:MM“) des letzten und des nächsten Dienstes. */
export type Dran = { zuletzt?: string; naechster?: string };

export function zuletztDran(e: {
	wochen: readonly Dienstwoche[];
	gottesdienste: readonly Gottesdienst[];
	vertretungen: readonly Vertretung[];
	anwesenheiten: readonly MinisAnwesenheit[];
	jetzt: string;
	extraDienste?: readonly { start: string; minis: readonly string[] }[];
	/** Ab diesem Tag (ISO); ohne Angabe alles. */
	seit?: string;
}): Map<string, Dran> {
	const karte = new Map<string, Dran>();
	const von = (id: string): Dran => {
		let d = karte.get(id);
		if (!d) karte.set(id, (d = {}));
		return d;
	};
	const dienst = (ids: Iterable<string>, start: string) => {
		const vorbei = !kannMelden({ start }, e.jetzt);
		if (vorbei && e.seit && start.slice(0, 10) < e.seit) return;
		for (const id of ids) {
			const d = von(id);
			if (vorbei) {
				if (!d.zuletzt || start > d.zuletzt) d.zuletzt = start;
			} else if (!d.naechster || start < d.naechster) d.naechster = start;
		}
	};
	for (const woche of e.wochen) {
		if (!woche.veroeffentlicht) continue;
		for (const g of gottesdiensteDerWoche(e.gottesdienste, woche.beginn)) {
			const erfassung = kannMelden(g, e.jetzt) ? undefined : erfassungVon(e.anwesenheiten, g.id);
			dienst(erfassung ? erfassung.da : eingeteiltBei(woche, g.id, e.vertretungen), g.start);
		}
	}
	for (const x of e.extraDienste ?? []) dienst(x.minis, x.start);
	return karte;
}

/**
 * „Zuletzt dran: So., 15. Nov. · nächster: So., 29. Nov.“ bzw. „Noch kein
 * Dienst“. Nach „dran:“ und „nächster:“ steht ein geschütztes Leerzeichen:
 * Die Zeile bricht dann am Trenner, nicht zwischen Wort und Datum.
 */
export function dranText(d: Dran | undefined, tag: (start: string) => string): string {
	const zuletzt = d?.zuletzt ? `Zuletzt dran:\u00a0${tag(d.zuletzt)}` : 'Noch kein Dienst';
	return d?.naechster ? `${zuletzt} · nächster:\u00a0${tag(d.naechster)}` : zuletzt;
}
