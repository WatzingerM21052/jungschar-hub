/**
 * Prüfung von Formulareingaben im Leitungsbereich. Reine Funktionen, damit
 * sie im Browser und später im Backend gleich prüfen (nie nur im Browser
 * verlassen: das Backend prüft im Echtbetrieb noch einmal).
 */

export const grenzen = {
	titel: 80,
	ort: 60,
	hinweis: 140,
	betreff: 80,
	nachricht: 1000
} as const;

/** Vorschläge im Feld „Ort“ (Termin anlegen und bearbeiten); Freitext bleibt erlaubt. */
export const ORT_VORSCHLAEGE: readonly string[] = [
	'Pfarrheim',
	'Pfarrkirche',
	'Pfarrsaal',
	'Kirchenplatz'
];

export type TerminEingabe = {
	titel: string;
	datum: string; // JJJJ-MM-TT
	beginn: string; // HH:MM
	ende: string; // HH:MM oder leer
	ort: string;
	hinweis: string;
};

export type Fehler<T> = Partial<Record<keyof T, string>>;

export const DATUM = /^\d{4}-\d{2}-\d{2}$/;
export const ZEIT = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Gibt es das Datum wirklich (kein 31. Februar)? */
export function gueltigesDatum(datum: string): boolean {
	if (!DATUM.test(datum)) return false;
	const [j, m, t] = datum.split('-').map(Number);
	const d = new Date(j, m - 1, t);
	return d.getFullYear() === j && d.getMonth() === m - 1 && d.getDate() === t;
}

/**
 * Prüft einen neuen oder geänderten Termin. Leeres Ergebnis heißt: alles in
 * Ordnung. `vergangenErlaubt`: Die Verwaltung korrigiert einen vergangenen
 * Termin (Rework P12b, E-P12b-5), dann entfällt die Regel „Datum in der
 * Vergangenheit“.
 */
export function pruefeTermin(
	e: TerminEingabe,
	heute: string,
	vergangenErlaubt = false
): Fehler<TerminEingabe> {
	const f: Fehler<TerminEingabe> = {};
	const titel = e.titel.trim();
	if (!titel) f.titel = 'Bitte gib einen Titel ein.';
	else if (titel.length > grenzen.titel) f.titel = `Höchstens ${grenzen.titel} Zeichen.`;

	if (!e.datum) f.datum = 'Bitte wähle ein Datum.';
	else if (!gueltigesDatum(e.datum)) f.datum = 'Dieses Datum gibt es nicht.';
	else if (!vergangenErlaubt && e.datum < heute) f.datum = 'Das Datum liegt in der Vergangenheit.';

	if (!e.beginn) f.beginn = 'Bitte gib eine Uhrzeit ein.';
	else if (!ZEIT.test(e.beginn)) f.beginn = 'Bitte im Format 16:00.';

	if (e.ende) {
		if (!ZEIT.test(e.ende)) f.ende = 'Bitte im Format 17:30.';
		else if (ZEIT.test(e.beginn) && e.ende <= e.beginn)
			f.ende = 'Das Ende muss nach dem Beginn liegen.';
	}

	const ort = e.ort.trim();
	if (!ort) f.ort = 'Bitte gib einen Ort ein.';
	else if (ort.length > grenzen.ort) f.ort = `Höchstens ${grenzen.ort} Zeichen.`;

	if (e.hinweis.trim().length > grenzen.hinweis)
		f.hinweis = `Höchstens ${grenzen.hinweis} Zeichen.`;
	return f;
}

/** Ein gespeicherter Termin als Eingabe, zum Vorbefüllen von „Bearbeiten…“ (Rework P12b). */
export function terminAlsEingabe(t: {
	start: string;
	ende?: string;
	titel: string;
	ort: string;
	hinweis?: string;
}): TerminEingabe {
	return {
		titel: t.titel,
		datum: t.start.slice(0, 10),
		beginn: t.start.slice(11, 16),
		ende: t.ende?.slice(11, 16) ?? '',
		ort: t.ort,
		hinweis: t.hinweis ?? ''
	};
}

/**
 * Betrifft eine Änderung die Familien (E-P12b-4)? Nur Datum, Beginn, Ende und
 * Ort; Titel und Hinweis lösen keine Nachricht aus.
 */
export function familienBetroffen(alt: TerminEingabe, neu: TerminEingabe): boolean {
	return (
		alt.datum !== neu.datum ||
		alt.beginn !== neu.beginn ||
		alt.ende.trim() !== neu.ende.trim() ||
		alt.ort.trim() !== neu.ort.trim()
	);
}

export type InfoEingabe = { betreff: string; nachricht: string };

/** Prüft eine Info an die Gruppe. */
export function pruefeInfo(e: InfoEingabe): Fehler<InfoEingabe> {
	const f: Fehler<InfoEingabe> = {};
	const betreff = e.betreff.trim();
	if (!betreff) f.betreff = 'Bitte gib einen Betreff ein.';
	else if (betreff.length > grenzen.betreff) f.betreff = `Höchstens ${grenzen.betreff} Zeichen.`;
	const text = e.nachricht.trim();
	if (!text) f.nachricht = 'Bitte schreib eine Nachricht.';
	else if (text.length > grenzen.nachricht) f.nachricht = `Höchstens ${grenzen.nachricht} Zeichen.`;
	return f;
}

export const hatFehler = (f: object): boolean => Object.values(f).some(Boolean);
