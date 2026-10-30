/**
 * Passwort-Eingabe vor heiklen Aktionen (Entscheidung 0004, 30.10.2026:
 * Passwort ist für jedes Konto Pflicht). Die Testversion kennt keine echten
 * Passwörter, deshalb zählt jedes nicht leere. Im Backend prüft der Server
 * das Passwort (bzw. Passkey) und den zweiten Faktor.
 */
export const passwortStimmt = (passwort: string): boolean => passwort.length > 0;
