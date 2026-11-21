/**
 * Gewandgröße der Minis (Rework P9f2b, Spez. §1.1; P9f2c Issue #145): reine
 * Regeln ohne Zustand. Die Größe ist Freitext, weil Pfarren verschieden
 * messen: Länge in cm („170“), Konfektionsgröße („M“) oder Nummer („2“).
 * Erlaubt ist jeder getrimmte Text mit 1 bis 10 Zeichen; die Auswahl schlägt
 * nur vor. Verglichen wird ohne Groß/Klein und Leerzeichen. Ältere Werte (nur
 * Zahlen 100–180) bleiben gültig. Die Glocken-Texte nennen nie einen Namen
 * (E-P9e-6).
 */
export const GEWAND_MAX_ZEICHEN = 10;
export const GEWAND_MESSHINWEIS = 'Gemessen wird vom Hals bis knapp über den Knöchel.';

const LAENGEN = Array.from({ length: 17 }, (_, i) => String(100 + i * 5));
const KONFEKTION = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const NUMMERN = ['1', '2', '3', '4', '5', '6'];

/** Vorschläge im Auswahlfeld, in drei Gruppen. */
export const GEWAND_VORSCHLAEGE: readonly { wert: string; gruppe: string }[] = [
	...LAENGEN.map((wert) => ({ wert, gruppe: 'Länge in cm' })),
	...KONFEKTION.map((wert) => ({ wert, gruppe: 'Größe' })),
	...NUMMERN.map((wert) => ({ wert, gruppe: 'Nummer' }))
];

const schluessel = (s: string) => s.replace(/\s+/g, '').toLocaleLowerCase('de');

/** Gleiche Größe? Ohne Groß/Klein und Leerzeichen; beide unbekannt zählt als gleich. */
export const gewandGleich = (a: string | undefined, b: string | undefined): boolean =>
	a === undefined || b === undefined ? a === b : schluessel(a) === schluessel(b);

/** Getrimmt, Leerraum zusammengefasst; passt ein Vorschlag, dessen Schreibweise („m“ → „M“). */
export function gewandNormal(s: string): string {
	const t = s.trim().replace(/\s+/g, ' ');
	return GEWAND_VORSCHLAEGE.find((v) => gewandGleich(v.wert, t))?.wert ?? t;
}

/** Fehlertext zur Eingabe oder `null`. */
export function gewandFehler(s: string): string | null {
	const t = gewandNormal(s);
	if (!t) return 'Bitte eine Größe eingeben, z. B. 140, M oder 2.';
	if (t.length > GEWAND_MAX_ZEICHEN) return `Höchstens ${GEWAND_MAX_ZEICHEN} Zeichen.`;
	return null;
}

export const istGewandGroesse = (s: string): boolean =>
	typeof s === 'string' && gewandFehler(s) === null;

/**
 * Vorschlag „nächste Größe“ beim Erledigen von „Gewand wird zu klein“: Länge
 * +5 (höchstens 180), Konfektion eine weiter, Nummer +1 (höchstens 6); sonst
 * bleibt die Größe stehen. Unbekannt: 140.
 */
export function naechsteGewandGroesse(g: string | undefined): string {
	if (g === undefined) return '140';
	const t = gewandNormal(g);
	for (const reihe of [LAENGEN, KONFEKTION, NUMMERN]) {
		const i = reihe.indexOf(t);
		if (i >= 0) return reihe[Math.min(i + 1, reihe.length - 1)];
	}
	return t;
}

export const gewandText = (g: string | undefined): string =>
	g === undefined ? 'nicht bekannt' : g;

/** Eine Größenänderung mit Datum (für den Verlauf, Spez. §1.1/§4). */
export type GewandAenderung = {
	/** Eigene ID je Änderung (Review K1); ältere Einträge ohne ID: Index im Verlauf. */
	id?: string;
	miniId: string;
	am: string;
	groesse: string;
};

export type GewandErgebnis = { ergebnis: 'neu'; groesse: string } | { ergebnis: 'passt' };

/** „Gewand wird zu klein“ von der Familie; bleibt nach dem Erledigen gespeichert. */
export type GewandMeldung = {
	id: string;
	miniId: string;
	am: string;
	/** Größe zur Zeit der Meldung. */
	groesse?: string;
	erledigt?: { am: string } & GewandErgebnis;
};

export const gewandOffen = (m: GewandMeldung): boolean => !m.erledigt;

export const gewandMeldungTitel = (name: string, groesse: string | undefined): string =>
	`${name}: Gewand wird zu klein (${groesse === undefined ? 'Größe nicht bekannt' : `jetzt ${groesse}`})`;

export const gewandGlockeText = (e: GewandErgebnis): string =>
	e.ergebnis === 'neu'
		? `Gewandgröße aktualisiert: ${e.groesse}`
		: 'Das Gewand passt laut Minis-Verantwortlichen noch.';
