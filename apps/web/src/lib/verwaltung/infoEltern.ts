/**
 * Reine Regeln: Eltern freiwillig informiert halten (Paket 5d, Entscheidung
 * des Projektinitiators vom 24.10.2026). Die Kopplung ist kein Eintrag in
 * `kind.eltern` (der gibt volle Eltern-Rechte), sondern eine eigene, nur
 * lesende Sicht in `kind.infoEltern`. Der Stichtag kommt immer von außen,
 * damit alles ohne Uhrzeit testbar ist.
 */
import { mitgliedEntscheidetSelbst } from './einwilligung';
import type { Kind, InfoKopplung } from './modell';

/** Höchstlänge der Anmerkung der Eltern. */
export const ANMERKUNG_MAX = 200;

/**
 * Darf dieses Mitglied eine Info-Kopplung erzeugen bzw. ändern (Spez.,
 * Entscheidung 24.10.: nur ein volljähriges Mitglied mit eigenem Konto, und
 * nur freiwillig durch das Mitglied selbst — nie die GL oder die Verwaltung).
 */
export function infoKopplungErlaubt(kind: Kind, stichtag: string): boolean {
	return mitgliedEntscheidetSelbst(kind, stichtag);
}

/**
 * Fehlermeldung für die Anmerkung der Eltern (leeres Ergebnis = gültig):
 * getrimmt leer oder länger als `ANMERKUNG_MAX` Zeichen.
 */
export function anmerkungFehler(text: string): string | undefined {
	const getrimmt = text.trim();
	if (!getrimmt) return 'Bitte schreib eine Anmerkung.';
	if (getrimmt.length > ANMERKUNG_MAX) return 'Höchstens 200 Zeichen.';
	return undefined;
}

/** Die Info-Kopplung dieses Kontos bei diesem Kind, falls vorhanden. */
export function infoSichtFuer(kind: Kind, kontoId: string): InfoKopplung | undefined {
	return kind.infoEltern?.find((k) => k.kontoId === kontoId);
}
