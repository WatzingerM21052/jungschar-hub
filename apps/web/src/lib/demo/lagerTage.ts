/** Tage eines Lagers passend zu Beginn und Ende der Aktion. Reine Funktionen. */
import type { Essen } from './lagerorga';
import type { LagerTag } from './lagerplan';

/** Alle Tage von `von` bis `bis` (JJJJ-MM-TT, beide inklusive). */
export function tageZwischen(von: string, bis: string): string[] {
	const tage: string[] = [];
	// UTC, damit die Zeitumstellung keinen Tag verschluckt.
	for (let t = Date.parse(von); t <= Date.parse(bis); t += 86_400_000)
		tage.push(new Date(t).toISOString().slice(0, 10));
	return tage;
}

/**
 * Neue Lagertage: Der erste Tag bleibt der erste, sein Programm wandert mit.
 * Dazugekommene Tage sind leer. `null`, wenn ein verplanter Tag wegfiele.
 */
export function tageAnpassen(
	tage: readonly LagerTag[],
	von: string,
	bis: string
): LagerTag[] | null {
	const daten = tageZwischen(von, bis);
	if (tage.slice(daten.length).some((t) => Object.keys(t.bloecke).length > 0)) return null;
	return daten.map((datum, i) => ({ ...(tage[i] ?? { bloecke: {} }), datum }));
}

/** Der Speiseplan (`datum|mahlzeit`) wandert mit seinen Tagen mit. */
export function essenAnpassen(
	essen: Record<string, Essen>,
	alt: readonly LagerTag[],
	neu: readonly LagerTag[]
): Record<string, Essen> {
	const ergebnis: Record<string, Essen> = {};
	for (const [schluessel, gericht] of Object.entries(essen)) {
		const [datum, mahlzeit] = schluessel.split('|');
		const tag = neu[alt.findIndex((t) => t.datum === datum)];
		if (tag) ergebnis[`${tag.datum}|${mahlzeit}`] = gericht;
	}
	return ergebnis;
}
