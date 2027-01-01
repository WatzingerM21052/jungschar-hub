/*
 * Mini-Führerschein (Entscheidung 0046). Ansehen wie der Verlauf: die eigene
 * Familie und wer den Minis-Plan führt. Abhaken nur, wer den Plan führt.
 */
import { gekonnt, type FuehrerscheinId } from '../minis/fuehrerschein';
import type { MiniMerkmale } from './minis';
import { alleMinis, darfPlanFuehren, istMeinKind } from './minisAktionen.svelte';
import { merkmaleSchreiben } from './minisPlanAktionen.svelte';
import { demo } from './zustand.svelte';

const inVorbereitung = (kindId: string): boolean =>
	!!demo.minisMerkmale[kindId]?.inVorbereitung && alleMinis().some((m) => m.id === kindId);

/** Was das Kind schon kann, `null` ohne Recht oder wenn es nicht in Vorbereitung ist. */
export function fuehrerscheinVon(kindId: string): FuehrerscheinId[] | null {
	if (!inVorbereitung(kindId) || (!darfPlanFuehren() && !istMeinKind(kindId))) return null;
	return gekonnt(demo.minisMerkmale[kindId]?.kann);
}

export function fuehrerscheinSetzen(kindId: string, punkt: FuehrerscheinId, an: boolean): boolean {
	if (!darfPlanFuehren() || !inVorbereitung(kindId)) return false;
	const { kann, ...rest }: MiniMerkmale = { ...demo.minisMerkmale[kindId] };
	const neu = gekonnt(an ? [...(kann ?? []), punkt] : (kann ?? []).filter((x) => x !== punkt));
	merkmaleSchreiben(kindId, { ...rest, ...(neu.length ? { kann: neu } : {}) });
	return true;
}
