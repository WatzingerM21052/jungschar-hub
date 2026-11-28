/**
 * Rückmeldung nach einem Knopfdruck (User 28.11.: „passend zur Situation“,
 * Nachschärfung 28.11.: „je nach Aktion, was mit dem Knopfdruck passiert;
 * nicht jeder Knopf hat eine; professioneller“). Jede Art zeigt, was
 * gerade wirklich geschieht:
 *
 * - `speichern`: Speichern, Ändern, Eintragen – grüne Fläche wischt herein,
 *   der Haken zeichnet sich.
 * - `loeschen`: wirklich Löschen – ein Blatt fällt in den Mülleimer, der
 *   Deckel geht auf und zu.
 * - `zuruecknehmen`: Absagen, Ablehnen, Zurückziehen, Widerrufen, Abmelden –
 *   ruhig grau, der Text wird durchgestrichen. Nichts wird zerstört, kein Jubel.
 * - `senden`: an eine Stelle (Feedback, Antrag, Meldung an die Leitung) – der
 *   Papierflieger fliegt im Bogen zu einer Person, die einen Haken bekommt.
 * - `verteilen`: an viele (Info an die Gruppe, Plan veröffentlichen, Familien
 *   fragen, Erinnern) – der Flieger fliegt zu einer Gruppe, die Personen
 *   leuchten nacheinander auf.
 * - `aufnehmen`: jemand kommt dazu (Kind aufgenommen, Anmeldung bestätigt,
 *   Wechsel angenommen) – eine Person rückt zu den anderen in die Gruppe.
 * - `feiern`: wenige große Momente (Abzeichen, Admin, Übergabe) – ein Stern
 *   springt auf und funkelt.
 *
 * Kleine Listen-Handgriffe, deren Wirkung man ohnehin sieht (Zeile
 * entfernen, Rückgängig, Zurücksetzen), haben bewusst keine Rückmeldung.
 *
 * Gemeinsam genutzt von `ErfolgKnopf.svelte` und `Bestaetigung.svelte`, die
 * Anzeige selbst steht in `Rueckmeldung.svelte`.
 */
export type RueckArt =
	'speichern' | 'loeschen' | 'zuruecknehmen' | 'senden' | 'verteilen' | 'aufnehmen' | 'feiern';

/** Länge der Anzeige je Art in ms: höchstens gut eine Sekunde. */
export const RUECK_DAUER: Record<RueckArt, number> = {
	speichern: 800,
	loeschen: 950,
	zuruecknehmen: 750,
	senden: 1000,
	verteilen: 1050,
	aufnehmen: 950,
	feiern: 1100
};

/** Was ein Screenreader hört, wenn die Seite nichts Genaueres sagt. */
export const RUECK_ANSAGE: Record<RueckArt, string> = {
	speichern: 'Gespeichert',
	loeschen: 'Gelöscht',
	zuruecknehmen: 'Erledigt',
	senden: 'Gesendet',
	verteilen: 'Verschickt',
	aufnehmen: 'Aufgenommen',
	feiern: 'Geschafft'
};

/** Grau statt Grün: Hier wird etwas weggenommen, nicht geschafft. */
export const RUECK_NEUTRAL: readonly RueckArt[] = ['loeschen', 'zuruecknehmen'];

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
