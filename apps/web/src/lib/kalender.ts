import type { KalenderTermin } from './demo/termine';
import { tageZwischen } from './demo/lagerTage';

/** Lokales Datum als „JJJJ-MM-TT“ (ohne Zeitzonen-Verschiebung). */
export function tagSchluessel(datum: Date): string {
	const m = String(datum.getMonth() + 1).padStart(2, '0');
	const t = String(datum.getDate()).padStart(2, '0');
	return `${datum.getFullYear()}-${m}-${t}`;
}

/**
 * Monatsraster für die Monatsansicht: Wochen von Montag bis Sonntag,
 * inklusive der angrenzenden Tage aus Vor- und Folgemonat.
 */
export function monatsRaster(jahr: number, monat: number): Date[][] {
	const erster = new Date(jahr, monat, 1);
	const versatz = (erster.getDay() + 6) % 7; // Montag = 0
	const start = new Date(jahr, monat, 1 - versatz);
	const wochen: Date[][] = [];
	const cursor = new Date(start);
	do {
		const woche: Date[] = [];
		for (let i = 0; i < 7; i++) {
			woche.push(new Date(cursor));
			cursor.setDate(cursor.getDate() + 1);
		}
		wochen.push(woche);
	} while (cursor.getMonth() === monat);
	return wochen;
}

/** Termine nach Tag gruppieren, chronologisch sortiert. */
export function nachTag(termine: KalenderTermin[]): { tag: string; termine: KalenderTermin[] }[] {
	const sortiert = [...termine].sort((a, b) => a.start.localeCompare(b.start));
	const gruppen = new Map<string, KalenderTermin[]>();
	for (const t of sortiert) {
		const schluessel = t.start.slice(0, 10);
		gruppen.set(schluessel, [...(gruppen.get(schluessel) ?? []), t]);
	}
	return [...gruppen].map(([tag, liste]) => ({ tag, termine: liste }));
}

/** Letzter Tag eines Termins (ISO), meist derselbe wie der erste. */
export const letzterTag = (t: Pick<KalenderTermin, 'start' | 'ende'>): string =>
	(t.ende ?? t.start).slice(0, 10);

/** Dauert der Termin über mehrere Tage (Lager, Sternsingen)? */
export const mehrtaegig = (t: Pick<KalenderTermin, 'start' | 'ende'>): boolean =>
	letzterTag(t) > t.start.slice(0, 10);

/** Nur Termine, die an diesem Tag noch laufen oder später beginnen. */
export function abTag(termine: KalenderTermin[], tag: string): KalenderTermin[] {
	return termine.filter((t) => letzterTag(t) >= tag);
}

/** Termine je Tag fürs Monatsraster: Mehrtägige stehen an jedem ihrer Tage. */
export function jeTag(termine: KalenderTermin[]): Map<string, KalenderTermin[]> {
	const tage = new Map<string, KalenderTermin[]>();
	for (const t of [...termine].sort((a, b) => a.start.localeCompare(b.start)))
		for (const tag of tageZwischen(t.start.slice(0, 10), letzterTag(t)))
			tage.set(tag, [...(tage.get(tag) ?? []), t]);
	return tage;
}

/** „Heute“ oder „Morgen“ für einen Tag (ISO) relativ zu `heute` (ISO), sonst leer (Rework P8). */
export function tagName(tag: string, heute: string): '' | 'Heute' | 'Morgen' {
	if (tag === heute) return 'Heute';
	const [j, m, t] = heute.split('-').map(Number);
	return tag === tagSchluessel(new Date(j, m - 1, t + 1)) ? 'Morgen' : '';
}

/** Jahr und Monat (0–11) eines ISO-Tags, für den Startmonat der Monatsansicht. */
export function monatVon(tag: string): { jahr: number; monat: number } {
	const [jahr, monat] = tag.split('-').map(Number);
	return { jahr, monat: monat - 1 };
}

/**
 * Punkte eines Tags im Monatsraster: die ersten `max` Termine als Punkt, der
 * Rest als Zahl („+2“), damit das Feld auch an vollen Tagen ruhig bleibt.
 */
export function punkteFuer<T>(termine: readonly T[], max = 4): { sichtbar: T[]; mehr: number } {
	return { sichtbar: termine.slice(0, max), mehr: Math.max(0, termine.length - max) };
}
