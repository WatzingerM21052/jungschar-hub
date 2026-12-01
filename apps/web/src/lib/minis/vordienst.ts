/**
 * Karte „Vor dem Dienst“ (Rework P9f2b, Spez. §1.2): reine Regeln. Sichtbar ab
 * dem Sonntag vor Beginn einer eigenen Dienstwoche bis zum Beginn ihres
 * letzten Gottesdienstes, für dieselbe Woche wie die Dienst-Karte (`dran`:
 * „davor“ oder „läuft“; nach „Geschafft“ nicht mehr). Eine Vertretung in einer
 * fremden Woche zählt dort nicht als eigene Woche (sie steht als eigene Zeile
 * in der Dienst-Karte). Wer alle Gottesdienste der Woche per bestätigter
 * Vertretung abgegeben hat, ist nicht dabei (`dientBei`).
 */
import type { PlanGottesdienst } from '../demo/minis';
import {
	dientBei,
	gottesdiensteDerWoche,
	tagPlus,
	type Dienstwoche,
	type Mini,
	type Vertretung
} from './dienstwochen';
import { dran } from './dran';

export const VOR_DIENST_MAX = 300;
export const VOR_DIENST_STANDARD =
	'Bitte 15 Minuten vor Beginn in der Sakristei sein. Gewand anziehen, Hände waschen, kurz besprechen, wer was macht.';

/** `minis`: die eigenen Kinder der Woche; `dienende`: das Team ohne die, die alles abgegeben haben. */
export type VorDienst = { woche: Dienstwoche; minis: string[]; dienende: string[] };

export function vorDemDienst(e: {
	wochen: readonly Dienstwoche[];
	gottesdienste: readonly PlanGottesdienst[];
	vertretungen: readonly Vertretung[];
	miniIds: readonly string[];
	/** Lokale Zeit „JJJJ-MM-TTTHH:MM“. */
	jetzt: string;
}): VorDienst | undefined {
	const d = dran(e);
	if (d.zustand !== 'davor' && d.zustand !== 'laeuft') return undefined;
	const w = d.woche;
	if (e.jetzt.slice(0, 10) < tagPlus(w.beginn, -7)) return undefined;
	if (w.alle) return { woche: w, minis: [...e.miniIds], dienende: [] };
	const gds = gottesdiensteDerWoche(e.gottesdienste, w.beginn);
	const dient = (id: string) =>
		gds.length
			? gds.some((g) => dientBei(w, g.id, e.vertretungen).includes(id))
			: w.minis.includes(id);
	const dienende = w.minis.filter(dient);
	const minis = e.miniIds.filter((id) => dienende.includes(id));
	return minis.length ? { woche: w, minis, dienende } : undefined;
}

export const vorDienstText = (text: string | null | undefined): string =>
	text?.trim() || VOR_DIENST_STANDARD;

export const vorDienstFehler = (text: string): string | null =>
	text.trim().length > VOR_DIENST_MAX ? `Höchstens ${VOR_DIENST_MAX} Zeichen.` : null;

/** Oberminis des Teams, die in der Woche noch dienen; in Wochen für alle gibt es kein Team. */
export const oberminisDerWoche = (
	v: Pick<VorDienst, 'woche' | 'dienende'>,
	minis: readonly Pick<Mini, 'id' | 'obermini'>[]
): string[] =>
	v.woche.alle ? [] : v.dienende.filter((id) => minis.some((m) => m.id === id && m.obermini));
