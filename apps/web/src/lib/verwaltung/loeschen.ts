/**
 * Reine Regeln rund um Löschen, Papierkorb und Löschanfragen (Spez. §5,
 * global constraints „Löschen und Sperren“). Der Stichtag kommt immer von
 * außen, damit alles ohne Uhrzeit testbar ist. Keine Timer: Das Ablaufen des
 * Papierkorbs ist eine reine Regel mit Stichtag, die Oberfläche fragt sie bei
 * jedem Aufruf neu ab; das Backend leert den Papierkorb später nächtlich.
 */
import { tagPlus } from '../leitung';
import type { Loeschanfrage, Papierkorbeintrag } from './modell';

/** So lange bleibt ein gelöschter Eintrag wiederherstellbar (global constraints). */
export const PAPIERKORB_TAGE = 30;
/** Ab diesem Tag gilt ein Eltern-Antrag als überfällig (global constraints). */
export const LOESCHANTRAG_ERINNERN_TAGE = 14;
/** Pflicht-Begründung beim Ablehnen eines Eltern-Antrags (Spez. §5, Entscheidung 19.10.). */
export const BEGRUENDUNG_MIN = 10;
export const BEGRUENDUNG_MAX = 300;

/** Liegt der Eintrag schon `PAPIERKORB_TAGE` Tage im Papierkorb? */
export function papierkorbAbgelaufen(e: Papierkorbeintrag, stichtag: string): boolean {
	return stichtag >= tagPlus(e.geloeschtAm, PAPIERKORB_TAGE);
}

/** Verbleibende Tage im Papierkorb: 30 am Löschtag selbst, 1 am letzten sichtbaren Tag. */
export function papierkorbRestTage(e: Papierkorbeintrag, stichtag: string): number {
	const vergangen = Math.round(
		(new Date(stichtag + 'T12:00').getTime() - new Date(e.geloeschtAm + 'T12:00').getTime()) /
			86_400_000
	);
	return PAPIERKORB_TAGE - vergangen;
}

/** Nur Eltern-Anträge werden nach `LOESCHANTRAG_ERINNERN_TAGE` Tagen überfällig. */
export function loeschanfrageUeberfaellig(a: Loeschanfrage, stichtag: string): boolean {
	return a.grund === 'eltern' && stichtag >= tagPlus(a.datum, LOESCHANTRAG_ERINNERN_TAGE);
}

/**
 * Gleicher Tag `n` Monate später (Paket 5b Task 4). Gibt es den Tag im
 * Zielmonat nicht (z. B. 31.01. + 1 Monat oder 29.02. in einem Nicht-
 * Schaltjahr), gilt der letzte Tag dieses Monats.
 */
export function monatePlus(datum: string, n: number): string {
	const [jahrText, monatText, tagText] = datum.split('-');
	const jahr = Number(jahrText);
	// 0-basiert (0 = Jänner), wie bei Date.
	const monat0 = Number(monatText) - 1;
	const tag = Number(tagText);
	const zielMonat0 = monat0 + n;
	const zielJahr = jahr + Math.floor(zielMonat0 / 12);
	const zielMonatNorm = ((zielMonat0 % 12) + 12) % 12;
	// Tag 0 des übernächsten Monats ist der letzte Tag des Zielmonats.
	const letzterTagZielmonat = new Date(zielJahr, zielMonatNorm + 1, 0).getDate();
	const zielTag = Math.min(tag, letzterTagZielmonat);
	const mm = String(zielMonatNorm + 1).padStart(2, '0');
	const tt = String(zielTag).padStart(2, '0');
	return `${zielJahr}-${mm}-${tt}`;
}

/**
 * DSGVO-Frist (global constraints: 1 Monat ab Antrag): gleicher Tag im
 * Folgemonat. Gibt es den Tag im Folgemonat nicht (z. B. 31.01.), gilt der
 * letzte Tag dieses Monats (28./29.02.).
 */
export function loeschFrist(a: Loeschanfrage): string {
	return monatePlus(a.datum, 1);
}

/**
 * Prüft die Begründung beim Ablehnen eines Eltern-Antrags (Spez. §5,
 * Entscheidung 19.10.: Pflicht, 10–300 Zeichen). Leeres Ergebnis heißt
 * gültig.
 */
export function begruendungFehler(text: string): string | undefined {
	const laenge = text.trim().length;
	if (laenge === 0) return 'Bitte eine Begründung eingeben.';
	if (laenge < BEGRUENDUNG_MIN) return `Mindestens ${BEGRUENDUNG_MIN} Zeichen.`;
	if (laenge > BEGRUENDUNG_MAX) return `Höchstens ${BEGRUENDUNG_MAX} Zeichen.`;
	return undefined;
}
