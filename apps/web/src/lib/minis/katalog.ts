/**
 * Katalog des Minis-Plans (Rework P9c, Spez. §4): Ausgaben in aktuell,
 * künftig und Archiv teilen und „Gehe zu“ beantworten. Reine Logik ohne
 * Zustand. Das Archiv reicht 12 Monate zurück (Datenschutz-Prüfliste); was
 * älter ist, gilt als nicht mehr gespeichert.
 */
import type { Ausgabe } from './dienstwochen';
import { ausgabeTitel } from './kirchenjahr';

export const ARCHIV_MONATE = 12;
/** Höchstlänge des Grußes auf dem Titelblatt. */
export const GRUSS_MAX = 140;
/** Höchstlänge eines eigenen Titels (gilt auch ohne Eingabefeld, z. B. fürs Backend). */
export const TITEL_MAX = 60;

/** Die Wochen einer Ausgabe (ihr `beginn` liegt im Zeitraum), nach Beginn geordnet. */
export function wochenDerAusgabe<W extends { beginn: string }>(
	a: Pick<Ausgabe, 'beginn' | 'ende'>,
	wochen: readonly W[]
): W[] {
	return wochen
		.filter((w) => w.beginn >= a.beginn && w.beginn <= a.ende)
		.sort((x, y) => x.beginn.localeCompare(y.beginn));
}

/** Der eigene Titel der Leitung, sonst der automatische aus dem Kirchenjahr. */
export function ausgabeTitelVon(
	a: Pick<Ausgabe, 'beginn' | 'ende' | 'titel'>,
	wochen: readonly { beginn: string }[]
): string {
	return a.titel || ausgabeTitel(wochenDerAusgabe(a, wochen).map((w) => w.beginn));
}

/** Heute vor 12 Monaten (ISO-Tag); gibt es den Tag nicht (29.2.), der Monatsletzte. */
export function archivGrenze(heute: string): string {
	const jahr = Number(heute.slice(0, 4));
	const monat = Number(heute.slice(5, 7));
	const tag = Number(heute.slice(8, 10));
	const gesamt = jahr * 12 + (monat - 1) - ARCHIV_MONATE;
	const j = Math.floor(gesamt / 12);
	const m = (gesamt % 12) + 1;
	const letzter = new Date(j, m, 0).getDate();
	const zwei = (n: number) => String(n).padStart(2, '0');
	return `${j}-${zwei(m)}-${zwei(Math.min(tag, letzter))}`;
}

const nachBeginn = (a: Ausgabe, b: Ausgabe) => a.beginn.localeCompare(b.beginn);

/**
 * Aktuell ist die Ausgabe, die heute enthält, sonst die nächste künftige;
 * künftig sind alle anderen danach (aufsteigend); im Archiv die beendeten
 * der letzten 12 Monate, die neueste zuerst.
 */
export function katalog(e: { ausgaben: readonly Ausgabe[]; heute: string }): {
	archiv: Ausgabe[];
	aktuell: Ausgabe | null;
	kuenftig: Ausgabe[];
} {
	const { ausgaben, heute } = e;
	const grenze = archivGrenze(heute);
	const laufend = ausgaben.find((a) => a.beginn <= heute && heute <= a.ende);
	const spaeter = ausgaben.filter((a) => a.beginn > heute).sort(nachBeginn);
	const aktuell = laufend ?? spaeter[0] ?? null;
	return {
		archiv: ausgaben
			.filter((a) => a.ende < heute && a.ende >= grenze)
			.sort((a, b) => nachBeginn(b, a)),
		aktuell,
		kuenftig: spaeter.filter((a) => a !== aktuell)
	};
}

/** „Gehe zu“: die Ausgabe mit diesem Tag, sonst warum es keine gibt. */
export function ausgabeAm(
	ausgaben: readonly Ausgabe[],
	tag: string,
	heute: string
): { ausgabe: Ausgabe } | { ausgabe: null; grund: 'zu-alt' | 'kein-plan' } {
	const grenze = archivGrenze(heute);
	const treffer = ausgaben.find((a) => a.beginn <= tag && tag <= a.ende && a.ende >= grenze);
	if (treffer) return { ausgabe: treffer };
	return { ausgabe: null, grund: tag < grenze ? 'zu-alt' : 'kein-plan' };
}
