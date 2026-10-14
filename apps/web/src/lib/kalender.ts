import type { KalenderTermin } from './demo/termine';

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

/** Nur Termine ab einem Tag (inklusive). */
export function abTag(termine: KalenderTermin[], tag: string): KalenderTermin[] {
	return termine.filter((t) => t.start.slice(0, 10) >= tag);
}
