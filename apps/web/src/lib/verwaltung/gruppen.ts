/**
 * Reine Regeln rund um Gruppen: Gültigkeit von Codes/Links, Jahreswechsel und
 * Wechselanfragen (Spez. §2, §4.1). Der Stichtag kommt immer von außen, damit
 * alles ohne Uhrzeit testbar ist.
 */
import { tagPlus } from '../leitung';
import { alterAm } from './stammblatt';
import type { Kind, Verwaltungsgruppe, Wechselanfrage } from './modell';

export const GUELTIG_TAGE = 14;
export const WECHSEL_ERINNERN_TAGE = 14;

/** Gültig von `erstellt` bis einschließlich erstellt + 13 Tage (14 Tage). */
export function istGueltig(erstellt: string, stichtag: string): boolean {
	return erstellt <= stichtag && stichtag <= gueltigBis(erstellt);
}

/** erstellt + 13 Tage, JJJJ-MM-TT. */
export function gueltigBis(erstellt: string): string {
	return tagPlus(erstellt, GUELTIG_TAGE - 1);
}

/** September und Oktober: Beginn des Jungscharjahrs. */
export function istJahreswechselZeit(stichtag: string): boolean {
	const monat = stichtag.slice(5, 7);
	return monat === '09' || monat === '10';
}

/**
 * Aktive Kinder der Gruppe, die am Stichtag älter als `alterBis` dieser
 * Gruppe sind; mit der ersten anderen Gruppe als Ziel, deren Altersbereich
 * das Alter enthält (falls es eine gibt). Kinder ohne Geburtsdatum und
 * gesperrte Kinder tauchen nie auf.
 */
export function jahreswechselVorschlaege(
	kinder: Kind[],
	gruppen: Verwaltungsgruppe[],
	gruppeId: string,
	stichtag: string
): { kind: Kind; alter: number; ziel?: Verwaltungsgruppe }[] {
	const quelle = gruppen.find((g) => g.id === gruppeId);
	if (!quelle) return [];
	return kinder
		.filter(
			(k) => k.status === 'aktiv' && k.gruppen.includes(gruppeId) && k.geburtsdatum !== undefined
		)
		.map((k) => ({ kind: k, alter: alterAm(k.geburtsdatum!, stichtag) }))
		.filter(({ alter }) => alter > quelle.alterBis)
		.map(({ kind, alter }) => ({
			kind,
			alter,
			ziel: gruppen.find((g) => g.id !== gruppeId && g.alterVon <= alter && alter <= g.alterBis)
		}));
}

/** Aktive Kinder ohne Gruppe („Nicht zugeordnet“, keine Gruppe!). */
export function nichtZugeordnet(kinder: Kind[]): Kind[] {
	return kinder.filter((k) => k.status === 'aktiv' && k.gruppen.length === 0);
}

/** Ab dem 14. Tag ohne Antwort gilt eine Wechselanfrage als überfällig. */
export function wechselUeberfaellig(a: Wechselanfrage, stichtag: string): boolean {
	return stichtag >= tagPlus(a.datum, WECHSEL_ERINNERN_TAGE);
}
