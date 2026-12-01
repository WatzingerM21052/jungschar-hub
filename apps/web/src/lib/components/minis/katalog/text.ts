/**
 * Texte des Minis-Katalogs (Rework P9c): Zeiträume und Jahreszahlen der
 * Ausgaben, wie sie auf Titelblatt, Buchrücken und Band stehen.
 */
import type { Dienstwoche } from '../../../minis/dienstwochen';
import { zeitName, type Zeit } from '../../../minis/kirchenjahr';
import { tagLang } from '../../../demo/minis';

/** Ausführlich (Regal und Heft) oder kompakt (Farbbänder). */
export type KatalogAnsicht = 'ausfuehrlich' | 'kompakt';

/** Eine Ausgabe (oder der Entwurf), wie Regal, Band und Heft sie zeigen. */
export type RegalEintrag = {
	id: string;
	titel: string;
	beginn: string;
	ende: string;
	zeit: Zeit;
	gruss?: string;
	wochen: Dienstwoche[];
	entwurf?: boolean;
};

/**
 * P9f1 (nur Leitung): ein vergangener Gottesdienst einer Woche im Plan, noch
 * offen („Wer war da?“) oder erfasst („4 von 5 da“).
 */
export type WocheAbhaken = {
	gottesdienstId: string;
	start: string;
	erfasst?: { da: number; gesamt: number };
};

/** „11. Oktober – 9. Jänner · 13 Wochen“ */
export function ausgabeZeitraum(beginn: string, ende: string, anzahl: number): string {
	return `${tagLang(beginn)} – ${tagLang(ende)} · ${anzahl} ${anzahl === 1 ? 'Woche' : 'Wochen'}`;
}

/**
 * „Advent → Weihnachtszeit“: die Zeiten einer Woche in ihrer Reihenfolge
 * (E-P9c2-1). Der Pfeil ist hier Text zwischen zwei Namen, kein Bedienzeichen.
 */
export function zeitenText(zeiten: readonly { zeit: Zeit }[]): string {
	return zeiten.map((z) => zeitName[z.zeit]).join(' → ');
}

/** „2026“ bzw. „2026/27“, wenn die Ausgabe über den Jahreswechsel geht. */
export function ausgabeJahr(beginn: string, ende: string): string {
	const a = beginn.slice(0, 4);
	const b = ende.slice(0, 4);
	return a === b ? a : `${a}/${b.slice(2)}`;
}

const monatKurz = new Intl.DateTimeFormat('de-AT', { month: 'short' });
const monat = (tag: string) => monatKurz.format(new Date(`${tag}T12:00`));

/** „Okt. – Jän. 2026/27“: kurz für den Buchrücken. */
export function ausgabeKurz(beginn: string, ende: string): string {
	return `${monat(beginn)} – ${monat(ende)} ${ausgabeJahr(beginn, ende)}`;
}
