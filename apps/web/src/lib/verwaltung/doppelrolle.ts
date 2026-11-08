/**
 * Gruppenleitung zugleich Elternteil (Entscheidung des Projektinitiators vom
 * 23.10. und 30.10.2026, Prüfliste V20): ein Konto mit beiden Rollen, kein
 * Umschalter. Welche Rolle wirkt, entscheidet der Bereich der Seite: Im
 * Familienbereich handelt die Person als Elternteil, überall sonst als
 * Leitung. So trennt das Protokoll die Rollen, und die Rechte addieren sich
 * nie zu mehr als der Summe. Reine Regeln ohne Zustand.
 */
import type { Rolle } from '../demo/konten';
import type { Kind, Konto } from './modell';

export type Bereich = 'leitung' | 'familie' | 'gemeinsam';

/** Das Eltern-Konto, das zu dieser Leitungsperson gehört (nur `art === 'eltern'`). */
export function elternKontoVon(personId: string, konten: readonly Konto[]): Konto | undefined {
	return konten.find((k) => k.art === 'eltern' && k.personId === personId);
}

/** Ist das Kind ein Kind dieser Leitungsperson (über ihr Eltern-Konto)? */
export function istKindVonPerson(kind: Kind, personId: string, konten: readonly Konto[]): boolean {
	const konto = elternKontoVon(personId, konten);
	return !!konto && kind.eltern.includes(konto.id);
}

/** Routen des Familienbereichs (ohne Basis), jeweils samt Unterseiten; dazu die Übersicht „Mein Bereich“ (Rework P3). */
const FAMILIE = ['/mehr/kinder', '/mehr/infos', '/mehr/pass', '/mein-bereich'];

/** Liegt `routeId` auf `wurzel` oder darunter (nicht nur gleich beginnend)? */
const unter = (routeId: string, wurzel: string) =>
	routeId === wurzel || routeId.startsWith(wurzel + '/');

/** Bereich einer Route (SvelteKit `page.route.id`, ohne Basis). null → 'gemeinsam'. */
export function bereichVon(routeId: string | null): Bereich {
	if (!routeId) return 'gemeinsam';
	if (unter(routeId, '/leitung')) return 'leitung';
	if (FAMILIE.some((w) => unter(routeId, w))) return 'familie';
	return 'gemeinsam';
}

/**
 * Wirkende Rolle. `leitung` = die Person steht (noch) in demo.personen,
 * `elternKonto` = zum Benutzerkonto gehört ein Eltern-Konto.
 */
export function wirkendeRolle(
	hauptrolle: Rolle,
	bereich: Bereich,
	hat: { leitung: boolean; elternKonto: boolean }
): Rolle {
	// Testversion: Wer den Leitungsbereich direkt aufruft, sieht ihn als Leitung.
	if (hauptrolle !== 'leitung') return bereich === 'leitung' ? 'leitung' : hauptrolle;
	if (hat.leitung) return bereich === 'familie' && hat.elternKonto ? 'eltern' : 'leitung';
	// Rolle genommen: Im Leitungsbereich bleibt es Leitung, damit das Layout
	// „Kein Zugriff“ zeigt. Sonst gilt das Eltern-Konto, falls vorhanden.
	if (bereich === 'leitung') return 'leitung';
	return hat.elternKonto ? 'eltern' : 'leitung';
}
