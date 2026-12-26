/*
 * Anmeldungen zu Aktionen: Stand, An- und Abmelden, Liste der Leitung.
 * Jede Änderung prüft ihr Recht selbst (nur eigene Kinder, nur bis zum
 * Anmeldeschluss) und steht im Protokoll.
 */
import { elternKontoVon } from '../verwaltung/doppelrolle';
import { istEigenesKind } from '../verwaltung/rechte';
import type { Kind } from '../verwaltung/modell';
import { tagSchluessel } from '../kalender';
import { serverZahl } from '../echt/aktionen.svelte';
import { geraet } from '../testraum/art';
import { anmeldeStatus, type AnmeldeStatus } from './aktionen';
import { aktionVon } from './aktionenJetzt.svelte';
import { allergeneFuerAnmeldung, ernaehrungFuerAnmeldung, type Anmeldung } from './anmeldungen';
import { demo, demoJetzt, gruppenNameAufloesen, protokollieren } from './zustand.svelte';

/** Teilnehmende einer Aktion: vom Server, in der Testversion mit den Änderungen aus der App. */
export function angemeldetZahl(aktion: { id: string; angemeldet: number }): number {
	if (geraet.echt) return serverZahl(aktion.id);
	const an = demo.aktionAnmeldungen.filter((a) => a.aktionId === aktion.id).length;
	const ab = demo.aktionAbmeldungen.filter((a) => a.aktionId === aktion.id).length;
	return Math.max(0, aktion.angemeldet + an - ab);
}

/**
 * Anmeldestand einer Aktion mit den Anmeldungen aus der App: offen, fast
 * voll, Warteliste oder beendet zählen mit (Echtbetrieb wie Demo).
 */
export function aktionStatus(
	aktion: { id: string; angemeldet: number; plaetze: number; anmeldeschluss: string },
	heute: string
): AnmeldeStatus {
	return anmeldeStatus({ ...aktion, angemeldet: angemeldetZahl(aktion) }, heute);
}

/** Anmeldung zu: nach dem Anmeldeschluss nimmt das Backend nichts mehr an. */
function aktionGeschlossen(aktionId: string): boolean {
	const a = aktionVon(aktionId);
	return !a || anmeldeStatus(a, tagSchluessel(demoJetzt())) === 'geschlossen';
}

/** Eigenes Kind fürs An- und Abmelden: wie `kinderDesKontos` (auch GL zugleich Elternteil). */
function eigenesKindFuerAktion(kind: Kind): boolean {
	if (demo.hauptrolle === 'leitung') {
		const konto = elternKontoVon(demo.ichId, demo.konten);
		return !!konto && kind.eltern.includes(konto.id);
	}
	const konto = demo.kontoId ? demo.konten.find((k) => k.id === demo.kontoId) : undefined;
	return istEigenesKind(kind, demo.rolle, demo.kontoId, konto);
}

/**
 * Ein Kind zu einer Aktion anmelden (13.12.: echt statt „Noch nicht
 * verfügbar“): Es steht danach in allen Terminen der Aktion (Kalender, „Wer
 * ist dabei?“) und in der Anmeldeliste der Leitung; Allergien und Ernährung
 * kommen dort von der Notfallkarte (nur mit gültiger Einwilligung). Nur für
 * eigene Kinder. `false`, wenn nicht erlaubt oder schon angemeldet.
 */
export function aktionAnmelden(aktionId: string, kindId: string): boolean {
	// Echte Kinder stehen nie in Terminen oder Inhalten, sondern nur am Server (Entscheidung 0016).
	if (geraet.echt) return false;
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !eigenesKindFuerAktion(kind) || aktionGeschlossen(aktionId)) return false;
	if (angemeldetIn(aktionId, [kindId]).length) return false;
	// Termine der Aktion (Kalender, „Wer ist dabei?“) tragen das Kind mit;
	// Aktionen ohne Termin (z. B. Lager im Sommer) zählen über die Liste.
	for (const t of demo.termine)
		if (t.aktionId === aktionId && !t.fuer?.includes(kindId)) t.fuer = [...(t.fuer ?? []), kindId];
	const war = demo.aktionAbmeldungen.findIndex(
		(a) => a.aktionId === aktionId && a.kindId === kindId
	);
	if (war >= 0) demo.aktionAbmeldungen.splice(war, 1);
	else demo.aktionAnmeldungen.push({ aktionId, kindId, am: tagSchluessel(demoJetzt()) });
	// Mit der Anmeldung sieht das Küchenteam Allergien/Ernährung: nachvollziehbar.
	protokollieren('aktion-angemeldet', { kindId, aktionId });
	return true;
}

/**
 * Anmeldeliste der Leitung mit den Änderungen aus der App: Abgemeldete fallen
 * weg, neu Angemeldete kommen dazu (Allergien/Ernährung von der Notfallkarte,
 * nur mit gültiger Einwilligung). Über die Plätze hinaus: Warteliste.
 */
export function anmeldelisteMitApp(
	aktion: { id: string; plaetze: number },
	start: readonly Anmeldung[]
): Anmeldung[] {
	const ab = demo.aktionAbmeldungen.filter((a) => a.aktionId === aktion.id).map((a) => a.kindId);
	const liste = start.filter((a) => !a.kindId || !ab.includes(a.kindId));
	for (const a of demo.aktionAnmeldungen.filter((x) => x.aktionId === aktion.id)) {
		const kind = demo.kinder.find((k) => k.id === a.kindId);
		if (!kind || liste.some((l) => l.kindId === kind.id)) continue;
		liste.push({
			id: `app-${kind.id}`,
			vorname: kind.vorname,
			nachname: kind.nachname,
			kindId: kind.id,
			gruppe: kind.gruppen.map(gruppenNameAufloesen).join(' · '),
			status: liste.length >= aktion.plaetze ? 'warteliste' : 'angemeldet',
			allergene: allergeneFuerAnmeldung(kind, []),
			ernaehrung: ernaehrungFuerAnmeldung(kind, 'alles')
		});
	}
	return liste;
}

/**
 * Welche dieser Kinder bei der Aktion angemeldet sind: aus den Terminen der
 * Aktion (Startdaten) und den Anmeldungen aus der App, ohne Abgemeldete.
 */
export function angemeldetIn(aktionId: string, kindIds: readonly string[]): string[] {
	return kindIds.filter((id) => {
		if (demo.aktionAbmeldungen.some((a) => a.aktionId === aktionId && a.kindId === id))
			return false;
		return (
			demo.aktionAnmeldungen.some((a) => a.aktionId === aktionId && a.kindId === id) ||
			demo.termine.some((t) => t.aktionId === aktionId && t.fuer?.includes(id))
		);
	});
}

/** Ein Kind wieder abmelden (Gegenstück zu `aktionAnmelden`). */
export function aktionAbmelden(aktionId: string, kindId: string): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !eigenesKindFuerAktion(kind) || aktionGeschlossen(aktionId)) return false;
	if (!angemeldetIn(aktionId, [kindId]).length) return false;
	for (const t of demo.termine)
		if (t.aktionId === aktionId && t.fuer?.includes(kindId))
			t.fuer = t.fuer.filter((id) => id !== kindId);
	const neu = demo.aktionAnmeldungen.findIndex(
		(a) => a.aktionId === aktionId && a.kindId === kindId
	);
	if (neu >= 0) demo.aktionAnmeldungen.splice(neu, 1);
	else demo.aktionAbmeldungen.push({ aktionId, kindId, am: tagSchluessel(demoJetzt()) });
	protokollieren('aktion-abgemeldet', { kindId, aktionId });
	return true;
}
