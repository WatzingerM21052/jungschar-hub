/**
 * Gewandgröße der Minis (Rework P9f2b, Spez. §1.1): reine Regeln ohne
 * Zustand. Die Größe ist die Länge in cm, 100 bis 180 in 5er-Schritten. Die
 * Glocken-Texte nennen nie einen Namen (E-P9e-6).
 */
export const GEWAND_MIN = 100;
export const GEWAND_MAX = 180;
export const GEWAND_SCHRITT = 5;
export const GEWAND_GROESSEN: readonly number[] = Array.from(
	{ length: (GEWAND_MAX - GEWAND_MIN) / GEWAND_SCHRITT + 1 },
	(_, i) => GEWAND_MIN + i * GEWAND_SCHRITT
);
export const GEWAND_MESSHINWEIS = 'Gemessen wird vom Hals bis knapp über den Knöchel.';

export const istGewandGroesse = (n: number): boolean =>
	Number.isInteger(n) && GEWAND_GROESSEN.includes(n);

export const gewandText = (g: number | undefined): string =>
	g === undefined ? 'nicht bekannt' : String(g);

/** Eine Größenänderung mit Datum (für den Verlauf, Spez. §1.1/§4). */
export type GewandAenderung = {
	/** Eigene ID je Änderung (Review K1); ältere Einträge ohne ID: Index im Verlauf. */
	id?: string;
	miniId: string;
	am: string;
	groesse: number;
};

export type GewandErgebnis = { ergebnis: 'neu'; groesse: number } | { ergebnis: 'passt' };

/** „Gewand wird zu klein“ von der Familie; bleibt nach dem Erledigen gespeichert. */
export type GewandMeldung = {
	id: string;
	miniId: string;
	am: string;
	/** Größe zur Zeit der Meldung. */
	groesse?: number;
	erledigt?: { am: string } & GewandErgebnis;
};

export const gewandOffen = (m: GewandMeldung): boolean => !m.erledigt;

export const gewandMeldungTitel = (name: string, groesse: number | undefined): string =>
	`${name}: Gewand wird zu klein (${groesse === undefined ? 'Größe nicht bekannt' : `jetzt ${groesse}`})`;

export const gewandGlockeText = (e: GewandErgebnis): string =>
	e.ergebnis === 'neu'
		? `Gewandgröße aktualisiert: ${e.groesse}`
		: 'Das Gewand passt laut Minis-Verantwortlichen noch.';
