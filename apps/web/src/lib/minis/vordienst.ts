/**
 * Karte „Vor dem Dienst“ (Rework P9f2b, Spez. §1.2): reine Regeln. Sichtbar ab
 * dem Sonntag vor Beginn einer eigenen Dienstwoche bis zu deren Samstag.
 * Eigene Woche: eingeteilt, Woche für alle oder per bestätigter Vertretung
 * (wie `wannDran` in `leitung.ts`). Nur veröffentlichte Wochen.
 */
import { tagPlus, wochenEnde, type Dienstwoche, type Mini, type Vertretung } from './dienstwochen';

export const VOR_DIENST_MAX = 300;
export const VOR_DIENST_STANDARD =
	'Bitte 15 Minuten vor Beginn in der Sakristei sein. Gewand anziehen, Hände waschen, kurz besprechen, wer was macht.';

export type VorDienst = { woche: Dienstwoche; minis: string[] };

export function vorDemDienst(e: {
	wochen: readonly Dienstwoche[];
	vertretungen: readonly Vertretung[];
	miniIds: readonly string[];
	heute: string;
}): VorDienst | undefined {
	const eigene = (w: Dienstwoche): string[] =>
		w.alle
			? [...e.miniIds]
			: e.miniIds.filter(
					(id) =>
						w.minis.includes(id) ||
						e.vertretungen.some(
							(v) => v.dienstwocheId === w.id && v.bestaetigt && v.uebernimmt === id
						)
				);
	return e.wochen
		.filter((w) => w.veroeffentlicht)
		.filter((w) => tagPlus(w.beginn, -7) <= e.heute && e.heute <= wochenEnde(w.beginn))
		.sort((a, b) => a.beginn.localeCompare(b.beginn))
		.map((w) => ({ woche: w, minis: eigene(w) }))
		.find((x) => x.minis.length > 0);
}

export const vorDienstText = (text: string | null | undefined): string =>
	text?.trim() || VOR_DIENST_STANDARD;

export const vorDienstFehler = (text: string): string | null =>
	text.trim().length > VOR_DIENST_MAX ? `Höchstens ${VOR_DIENST_MAX} Zeichen.` : null;

/** Oberminis des Teams der Woche; in Wochen für alle gibt es kein Team. */
export const oberminisDerWoche = (
	w: Pick<Dienstwoche, 'minis' | 'alle'>,
	minis: readonly Pick<Mini, 'id' | 'obermini'>[]
): string[] => (w.alle ? [] : w.minis.filter((id) => minis.some((m) => m.id === id && m.obermini)));
