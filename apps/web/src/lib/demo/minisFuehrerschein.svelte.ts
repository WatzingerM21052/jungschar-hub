/*
 * Mini-Führerschein (Entscheidung 0046). Ansehen wie der Verlauf: die eigene
 * Familie und wer den Minis-Plan führt. Abhaken nur, wer den Plan führt.
 */
import {
	FUEHRERSCHEIN,
	gekonnt,
	punkteGeprueft,
	type FuehrerscheinPunkt
} from '../minis/fuehrerschein';
import type { MiniMerkmale } from './minis';
import { alleMinis, darfPlanFuehren, istMeinKind } from './minisAktionen.svelte';
import { merkmaleSchreiben } from './minisPlanAktionen.svelte';
import { demo, type Umkehr } from './zustand.svelte';

const inVorbereitung = (kindId: string): boolean =>
	!!demo.minisMerkmale[kindId]?.inVorbereitung && alleMinis().some((m) => m.id === kindId);

/** Die Punkte, die gelten: eigene oder der Standard. */
export const fuehrerscheinPunkte = (): readonly FuehrerscheinPunkt[] =>
	demo.minisFuehrerschein ?? FUEHRERSCHEIN;

/** Ändert die Punkte für alle Neulinge, `null`: wieder der Standard. `null` zurück: nichts geändert. */
export function punkteSetzen(punkte: readonly FuehrerscheinPunkt[] | null): Umkehr | null {
	if (!darfPlanFuehren()) return null;
	const geprueft = punkte && punkteGeprueft(punkte);
	if (typeof geprueft === 'string') return null;
	const neu = JSON.stringify(geprueft) === JSON.stringify(FUEHRERSCHEIN) ? null : geprueft;
	const alt = demo.minisFuehrerschein;
	if (JSON.stringify(neu) === JSON.stringify(alt)) return null;
	demo.minisFuehrerschein = neu;
	return () => {
		if (JSON.stringify(demo.minisFuehrerschein) === JSON.stringify(neu))
			demo.minisFuehrerschein = alt;
	};
}

/** Was das Kind schon kann, `null` ohne Recht oder wenn es nicht in Vorbereitung ist. */
export function fuehrerscheinVon(kindId: string): string[] | null {
	if (!inVorbereitung(kindId) || (!darfPlanFuehren() && !istMeinKind(kindId))) return null;
	return gekonnt(demo.minisMerkmale[kindId]?.kann, fuehrerscheinPunkte());
}

export function fuehrerscheinSetzen(kindId: string, punkt: string, an: boolean): boolean {
	if (!darfPlanFuehren() || !inVorbereitung(kindId)) return false;
	const { kann, ...rest }: MiniMerkmale = { ...demo.minisMerkmale[kindId] };
	const neu = gekonnt(
		an ? [...(kann ?? []), punkt] : (kann ?? []).filter((x) => x !== punkt),
		fuehrerscheinPunkte()
	);
	merkmaleSchreiben(kindId, { ...rest, ...(neu.length ? { kann: neu } : {}) });
	return true;
}
