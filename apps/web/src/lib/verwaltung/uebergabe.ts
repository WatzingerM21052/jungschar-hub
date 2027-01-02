/**
 * Reine Regeln der Admin-Übergabe (Spez. §1.2, Paket 7): Fristen, Sperre,
 * Fälligkeit. Der `stichtag` kommt immer als Parameter, kein Zugriff auf
 * `demo`. Die Aktionen dazu stehen in `demo/uebergabeAktionen.svelte.ts`.
 */
import { tagPlus } from '../minis/dienstwochen';
import type { Uebergabeantrag } from './modell';

/** Ohne Bestätigung verfällt ein Entwurf nach so vielen Tagen. */
export const ENTWURF_TAGE = 7;
/** So lange kann jeder Admin nach der Bestätigung widersprechen. */
export const FRIST_TAGE = 14;
/** Nach einem Widerspruch kann dasselbe Paar so lange keinen Antrag gemeinsam stellen. */
export const SPERRE_TAGE = 90;

/** Ein Entwurf verfällt, wenn stichtag >= gestellt + 7 Tage. */
export function entwurfVerfallen(a: Uebergabeantrag, stichtag: string): boolean {
	return a.status === 'entwurf' && stichtag >= tagPlus(a.gestellt, ENTWURF_TAGE);
}

/** Tag des Vollzugs: bestaetigt + 14 Tage (ohne Bestätigung noch keiner: ''). */
export function vollzugAm(a: Uebergabeantrag): string {
	return a.bestaetigt ? tagPlus(a.bestaetigt, FRIST_TAGE) : '';
}

/** Läuft und stichtag >= vollzugAm. */
export function vollzugFaellig(a: Uebergabeantrag, stichtag: string): boolean {
	return a.status === 'laeuft' && !!a.bestaetigt && stichtag >= vollzugAm(a);
}

/** Benachrichtigungstage 1, 7, 13: bestaetigt + 0, + 6, + 12 Tage. */
export function benachrichtigungen(a: Uebergabeantrag): string[] {
	if (!a.bestaetigt) return [];
	return [0, 6, 12].map((t) => tagPlus(a.bestaetigt!, t));
}

/** Gehört der Antrag dem Paar {x, y}, egal in welcher Reihenfolge? */
const istPaar = (a: Uebergabeantrag, x: string, y: string): boolean =>
	(a.vonId === x && a.bestaetigtVonId === y) || (a.vonId === y && a.bestaetigtVonId === x);

/**
 * Ist das Paar {x, y} (Reihenfolge egal) gesperrt? Gesperrt, wenn ein
 * widersprochener Antrag dieses Paars mit erledigt + 90 Tage > stichtag
 * existiert und die Sperre nicht aufgehoben ist. Ergebnis: der **letzte**
 * gesperrte Tag (erledigt + 89, bei mehreren der späteste), sonst `null`.
 * So stimmt „… können bis {Datum} keinen neuen Antrag stellen“ aufs Datum:
 * Am Tag danach (erledigt + 90) ist das Paar wieder frei.
 */
export function paarGesperrtBis(
	antraege: readonly Uebergabeantrag[],
	x: string,
	y: string,
	stichtag: string
): string | null {
	let bis: string | null = null;
	for (const a of antraege) {
		if (a.status !== 'widersprochen' || !a.erledigt || a.sperreAufgehoben) continue;
		if (!istPaar(a, x, y)) continue;
		if (tagPlus(a.erledigt, SPERRE_TAGE) <= stichtag) continue;
		const letzter = tagPlus(a.erledigt, SPERRE_TAGE - 1);
		if (bis === null || letzter > bis) bis = letzter;
	}
	return bis;
}

/** Offen = 'entwurf' oder 'laeuft'. */
export function offenerAntrag(antraege: readonly Uebergabeantrag[]): Uebergabeantrag | undefined {
	return antraege.find((a) => a.status === 'entwurf' || a.status === 'laeuft');
}
