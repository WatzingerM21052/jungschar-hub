/**
 * Gruppenleitung zugleich Elternteil (Entscheidung 23.10./30.10.2026): Welche
 * Rolle wirkt gerade? `demo.hauptrolle` ist die Rolle aus der Anmeldung,
 * `demo.rolle` die wirkende Rolle. Alle Rollenprüfungen und `protokollieren`
 * lesen weiter `demo.rolle`, `demo.ichId` und `demo.kontoId`. Darum genügt
 * es, beim Betreten eines Bereichs die wirkende Rolle zu setzen: im
 * Familienbereich als Elternteil (`kontoId` = das eigene Eltern-Konto),
 * überall sonst als Leitung. Navigation, Kopfzeile und Begrüßung richten sich
 * nach `kontoSicht()` bzw. `navRolle()`, nie nach der wirkenden Rolle.
 */
import { bereichVon, elternKontoVon, wirkendeRolle, type Bereich } from '../verwaltung/doppelrolle';
import type { Konto } from '../verwaltung/modell';
import type { Rolle } from './konten';
import { demo } from './zustand.svelte';

/** Was das angemeldete Benutzerkonto hat, für Navigation und Rahmen (unabhängig vom Bereich). */
export function kontoSicht(): { leitung: boolean; elternKonto: Konto | undefined } {
	// `demo.ichId` bleibt bei Eltern- und Jugendkonten auf dem alten Wert stehen
	// (Standard `p-katrin`): Nur bei Leitungskonten zählt die Person.
	if (demo.hauptrolle !== 'leitung') {
		const konto = demo.kontoId ? demo.konten.find((k) => k.id === demo.kontoId) : undefined;
		return { leitung: false, elternKonto: konto?.art === 'eltern' ? konto : undefined };
	}
	return {
		leitung: demo.personen.some((p) => p.id === demo.ichId),
		elternKonto: elternKontoVon(demo.ichId, demo.konten)
	};
}

/**
 * Welche Design-Bereiche die Person betreffen (User 6.12.): Leitung, wenn sie
 * eine Leitungsrolle hat; Familie, wenn sie kein Leitungskonto hat oder
 * zugleich Elternteil ist. Hängt nicht vom gerade betretenen Bereich ab.
 */
export function designSicht(): { leitung: boolean; familie: boolean } {
	const sicht = kontoSicht();
	if (demo.hauptrolle !== 'leitung') return { leitung: false, familie: true };
	return { leitung: sicht.leitung, familie: !sicht.leitung || !!sicht.elternKonto };
}

/** Rolle für Navigation, Begrüßung und Kontowechsel: 'leitung' nur mit Leitungsrolle, sonst Eltern bzw. Hauptrolle. */
export function navRolle(): Rolle {
	if (demo.hauptrolle !== 'leitung') return demo.hauptrolle;
	const sicht = kontoSicht();
	if (sicht.leitung) return 'leitung';
	return sicht.elternKonto ? 'eltern' : 'leitung';
}

/** Setzt `demo.rolle` (und bei Leitungskonten `demo.kontoId`) passend zum Bereich. Idempotent. */
export function bereichBetreten(bereich: Bereich): void {
	// Testversion: Wer den Leitungsbereich direkt aufruft, sieht ihn als Leitung
	// (die Person bleibt `demo.ichId`, Standard Katrin).
	if (demo.hauptrolle !== 'leitung' && bereich === 'leitung') demo.hauptrolle = 'leitung';
	if (demo.hauptrolle === 'leitung') {
		// Nie ein vorhandenes `kontoId` weiterverwenden: Nach dem Start steht es
		// auf Familie Berger, bei einem Direktaufruf wäre das sonst „ihr“ Konto.
		const kontoId = elternKontoVon(demo.ichId, demo.konten)?.id ?? null;
		if (demo.kontoId !== kontoId) demo.kontoId = kontoId;
	}
	const sicht = kontoSicht();
	const rolle = wirkendeRolle(demo.hauptrolle, bereich, {
		leitung: sicht.leitung,
		elternKonto: !!sicht.elternKonto
	});
	if (demo.rolle !== rolle) demo.rolle = rolle;
}

/**
 * Für das Root-Layout: den Bereich der Route anwenden, nach jedem
 * Routenwechsel und jedem Kontowechsel (Review M1: Kontowechsel direkt auf
 * /leitung ändert die Route nicht). Löst nie einen Direktaufruf aus: Wer zu
 * einem Eltern- oder Jugendkonto wechselt, während er im Leitungsbereich ist,
 * würde sonst sofort wieder zur Leitung. Den Direktaufruf beim Betreten macht
 * das Leitungs-Layout.
 */
export function bereichDerRoute(routeId: string | null): void {
	const bereich = bereichVon(routeId);
	if (bereich === 'leitung' && demo.hauptrolle !== 'leitung') return;
	bereichBetreten(bereich);
}
