/**
 * Rückmeldung nach einem Knopfdruck (User-Entscheidung 28.11.: „Haken
 * app-weit, immer passend zum Knopf und zur Situation“). Dezent, Feiern nur
 * bei Großem:
 *
 * - `speichern`: Speichern, Ändern, Übernehmen, Eintragen – kurzer grüner Haken.
 * - `entfernen`: Löschen, Absagen, Entfernen, Zurückziehen – der Knopf wird
 *   ruhig grau, der Text wird durchgestrichen. Kein Jubel.
 * - `senden`: Senden, Veröffentlichen, Einladen, an andere melden – ein kleiner
 *   Papierflieger gleitet durch den Knopf, dann der Haken.
 * - `feiern`: große Momente (Plan veröffentlicht, Kind aufgenommen, Abzeichen
 *   vergeben, Admin-Übergabe) – Haken und wenige Konfetti-Teilchen.
 *
 * Gemeinsam genutzt von `ErfolgKnopf.svelte` und `Bestaetigung.svelte`, die
 * Anzeige selbst steht in `Rueckmeldung.svelte`.
 */
export type RueckArt = 'speichern' | 'entfernen' | 'senden' | 'feiern';

/** Länge der Anzeige je Art in ms: kurz, Feiern etwas länger. */
export const RUECK_DAUER: Record<RueckArt, number> = {
	speichern: 900,
	entfernen: 800,
	senden: 1000,
	feiern: 1300
};

/** Was ein Screenreader hört, wenn die Seite nichts Genaueres sagt. */
export const RUECK_ANSAGE: Record<RueckArt, string> = {
	speichern: 'Gespeichert',
	entfernen: 'Erledigt',
	senden: 'Gesendet',
	feiern: 'Geschafft'
};

/** Bei `prefers-reduced-motion: reduce` steht der fertige Zustand nur so lange da. */
export const RUHIG_HOECHSTENS = 500;

/**
 * In Unit-Tests ist die Dauer 0: Aktionen laufen sofort, bestehende Tests
 * warten nicht. Als Funktion, damit `vi.stubEnv('MODE', …)` im Test greift.
 */
export function imTest(): boolean {
	return import.meta.env.MODE === 'test';
}

/** Möchte die Person keine Bewegung? */
export function ruhig(): boolean {
	return (
		typeof window !== 'undefined' &&
		!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
	);
}

/** Tatsächliche Wartezeit: ohne Bewegung höchstens `RUHIG_HOECHSTENS`. */
export function wartezeit(dauer: number): number {
	return ruhig() ? Math.min(dauer, RUHIG_HOECHSTENS) : dauer;
}
