/**
 * Protokoll-Aktionen (Spez. §6, Paket 6): Admin-Protokoll, Kind-Protokoll,
 * Freigabe für die Familie, Archiv. Eigenes Modul, damit `zustand.svelte.ts`
 * schlank bleibt und nie eines der `*Aktionen.svelte.ts`-Module importiert
 * (siehe dort); dieses Modul importiert nur aus `zustand.svelte.ts`, nie
 * umgekehrt. Jede Aktion prüft ihre Rolle selbst.
 */
import { demo, protokollieren } from './zustand.svelte';
import { startProtokollVerlauf } from './protokollStart';
import { geraet } from '../testraum/art';
import {
	istLive,
	istLoeschbar,
	minusJahre,
	nichtGeloescht,
	protokollBuendeln,
	protokollFiltern,
	type ProtokollFilter,
	type ProtokollZeile
} from '../verwaltung/protokoll';
import { istAdmin, istVerwaltung } from '../verwaltung/rechte';
import { elternSehenAlles, mitgliedEntscheidetSelbst } from '../verwaltung/einwilligung';
import type { Kind, ProtokollEintrag } from '../verwaltung/modell';

/**
 * Verwaltung (Verantwortliche/Admin), nur in der Leitungsansicht. Sucht die
 * Person selbst (statt `ich()`), damit ein unbekanntes `demo.ichId` nie
 * versehentlich durchgelassen wird.
 */
function istVerwaltungAngemeldet(): boolean {
	if (demo.rolle !== 'leitung') return false;
	const person = demo.personen.find((p) => p.id === demo.ichId);
	return person !== undefined && istVerwaltung(person);
}

/** Nur der Admin, nur in der Leitungsansicht (Archiv herunterladen/löschen). */
function istAdminAngemeldet(): boolean {
	if (demo.rolle !== 'leitung') return false;
	const person = demo.personen.find((p) => p.id === demo.ichId);
	return person !== undefined && istAdmin(person);
}

const angemeldeterName = (): string =>
	demo.personen.find((p) => p.id === demo.ichId)?.name ?? demo.ichId;

/** Startverlauf (nur Testversion) + demo.protokoll, ohne gelöschtes Archiv, neueste zuerst. Keine Rollenprüfung (intern). */
export function alleProtokollEintraege(): ProtokollEintrag[] {
	const verlauf = geraet.echt ? [] : startProtokollVerlauf;
	return [...verlauf, ...demo.protokoll]
		.filter((e) => nichtGeloescht(e, demo.protokollArchivGeloeschtBis))
		.sort((a, b) => b.zeit - a.zeit);
}

const kindEintraege = (kindId: string): ProtokollEintrag[] =>
	alleProtokollEintraege().filter((e) => e.kindId === kindId);

/**
 * Verwaltung: ein Besuch der Protokoll-Seite (einmal pro Besuch bzw. pro
 * neuem Kind im Filter). Das „einmal“ ist Sache des Aufrufers (z. B. ein
 * `$effect`, der nur von der `kindId` abhängt, nicht vom restlichen Filter):
 * diese Funktion protokolliert bei jedem Aufruf, ohne eigenes Gedächtnis
 * (`zustand.svelte.ts` wird nicht um ein weiteres Feld erweitert). Sonst
 * false, kein Eintrag.
 */
export function protokollAngesehen(kindId?: string): boolean {
	if (!istVerwaltungAngemeldet()) return false;
	protokollieren('protokoll-angesehen', kindId ? { kindId } : {});
	return true;
}

/** Live-Zeilen für die Verwaltung, sonst null. Protokolliert selbst nichts. */
export function protokollAnsicht(
	filter: ProtokollFilter,
	stichtag: string
): ProtokollZeile[] | null {
	if (!istVerwaltungAngemeldet()) return null;
	const gefiltert = protokollFiltern(alleProtokollEintraege(), filter, stichtag);
	return protokollBuendeln(gefiltert);
}

/** Alle Einträge zu einem Kind (live UND Archiv, ohne gelöschte), neueste zuerst. Nur Verwaltung, sonst null. */
export function kindProtokoll(kindId: string): ProtokollEintrag[] | null {
	if (!istVerwaltungAngemeldet()) return null;
	return kindEintraege(kindId);
}

/**
 * Darf dieses Konto das freigegebene Kind-Protokoll sehen? Rein lesend, wird
 * bei jedem Lesen neu geprüft: Freigabe enthält das Konto UND (Konto ist
 * `kind.selbst` ODER Konto steht in `kind.eltern` UND
 * `!mitgliedEntscheidetSelbst(kind, stichtag)` UND (kein `kind.selbst` ODER
 * `elternSehenAlles(kind)`)). Konten aus `kind.infoEltern` nie (die werden
 * hier gar nicht geprüft). Heißt: Wählt ein*e Jugendliche*r mit eigenem Konto
 * „Nur Zustimmungen“, sehen die Eltern das Kind-Protokoll nicht.
 */
export function kontoDarfKindProtokoll(kind: Kind, kontoId: string, stichtag: string): boolean {
	const freigabe = kind.protokollFreigabe;
	if (!freigabe || !freigabe.kontoIds.includes(kontoId)) return false;
	if (kind.selbst === kontoId) return true;
	if (!kind.eltern.includes(kontoId)) return false;
	if (mitgliedEntscheidetSelbst(kind, stichtag)) return false;
	return !kind.selbst || elternSehenAlles(kind);
}

/** Welche Konten die Verwaltung im Dialog anbieten darf (gleiche Regel ohne Freigabe-Bedingung). */
export function freigabeKonten(kind: Kind, stichtag: string): { kontoId: string; name: string }[] {
	const ergebnis: { kontoId: string; name: string }[] = [];
	if (kind.selbst) {
		const konto = demo.konten.find((k) => k.id === kind.selbst);
		if (konto) ergebnis.push({ kontoId: konto.id, name: konto.name });
	}
	if (!mitgliedEntscheidetSelbst(kind, stichtag) && (!kind.selbst || elternSehenAlles(kind))) {
		for (const kontoId of kind.eltern) {
			const konto = demo.konten.find((k) => k.id === kontoId);
			if (konto) ergebnis.push({ kontoId: konto.id, name: konto.name });
		}
	}
	return ergebnis;
}

/** Verwaltung gibt frei (ersetzt eine bestehende Freigabe). Leere Liste oder fremde Konten → false. */
export function kindProtokollFreigeben(
	kindId: string,
	kontoIds: string[],
	stichtag: string
): boolean {
	if (!istVerwaltungAngemeldet()) return false;
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || kontoIds.length === 0) return false;
	const ohneDoppelte = kontoIds.filter((id, i) => kontoIds.indexOf(id) === i);
	const erlaubt = freigabeKonten(kind, stichtag).map((k) => k.kontoId);
	if (!ohneDoppelte.every((id) => erlaubt.includes(id))) return false;
	kind.protokollFreigabe = { kontoIds: ohneDoppelte, am: stichtag, vonName: angemeldeterName() };
	protokollieren('kind-protokoll-freigegeben', { kindId });
	return true;
}

/** Verwaltung nimmt die Freigabe zurück. Ohne Freigabe → false, kein Protokoll. */
export function kindProtokollZuruecknehmen(kindId: string): boolean {
	if (!istVerwaltungAngemeldet()) return false;
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind?.protokollFreigabe) return false;
	// Protokoll vor dem Entfernen (global constraints).
	protokollieren('kind-protokoll-zurueckgenommen', { kindId });
	kind.protokollFreigabe = undefined;
	return true;
}

/** Für das angemeldete Konto (demo.rolle !== 'leitung'): Einträge oder null. */
export function freigegebenesKindProtokoll(
	kindId: string,
	stichtag: string
): ProtokollEintrag[] | null {
	if (demo.rolle === 'leitung' || !demo.kontoId) return null;
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !kontoDarfKindProtokoll(kind, demo.kontoId, stichtag)) return null;
	return kindEintraege(kindId);
}

/**
 * Verwaltung: protokolliert 'kind-protokoll-geschickt' und gibt die Daten
 * fürs PDF zurück (Einträge VOR dem neuen Protokolleintrag). Sonst null.
 */
export function kindProtokollSchicken(kindId: string): ProtokollEintrag[] | null {
	if (!istVerwaltungAngemeldet()) return null;
	if (!demo.kinder.some((k) => k.id === kindId)) return null;
	const eintraege = kindEintraege(kindId);
	protokollieren('kind-protokoll-geschickt', { kindId });
	return eintraege;
}

/**
 * Alle Einträge, die nicht mehr live sind (Archiv 1–4 Jahre UND löschbar
 * älter als 4 Jahre), ohne bereits gelöschte, neueste zuerst. Keine
 * Rollenprüfung (intern und für die Anzeige des Admins).
 */
export function archivEintraege(stichtag: string): ProtokollEintrag[] {
	return alleProtokollEintraege().filter((e) => !istLive(e, stichtag));
}

/**
 * Admin: Archiv als JSON-Text (eingerückt), protokolliert. Enthält auch die
 * löschbaren Einträge (Fix-Runde 1, Controller-Entscheidung 25.10.): Nur so
 * sichert „Vorher das Archiv herunterladen?“ die zu löschenden Einträge.
 * Sonst null.
 */
export function archivHerunterladen(stichtag: string): string | null {
	if (!istAdminAngemeldet()) return null;
	const eintraege = archivEintraege(stichtag);
	protokollieren('protokoll-archiv-heruntergeladen');
	return JSON.stringify(eintraege, null, 2);
}

/** Admin: Anzahl löschbarer Einträge (für „Bitte erledigen“ und den Hinweis); andere Rollen 0. */
export function loeschbaresArchiv(stichtag: string): number {
	if (!istAdminAngemeldet()) return 0;
	return alleProtokollEintraege().filter((e) => istLoeschbar(e, stichtag)).length;
}

/** Admin: setzt `demo.protokollArchivGeloeschtBis` auf stichtag − 4 Jahre. Nichts löschbar → false. */
export function archivLoeschen(stichtag: string): boolean {
	if (!istAdminAngemeldet()) return false;
	if (loeschbaresArchiv(stichtag) === 0) return false;
	// Protokoll vor dem Entfernen (global constraints).
	protokollieren('protokoll-archiv-geloescht');
	demo.protokollArchivGeloeschtBis = minusJahre(stichtag, 4);
	return true;
}
