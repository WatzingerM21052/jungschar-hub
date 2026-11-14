/**
 * Wer sieht was (Spez. §1, §4). Reine Funktionen: Der Stichtag kommt immer
 * von außen, damit die Regeln ohne Uhrzeit testbar sind.
 */
import type { Rolle } from '../demo/konten';
import type { Einteilung, GlRecht, Kind, Konto, Person, Verwaltungsgruppe } from './modell';

/**
 * Verantwortliche und Admin sehen und verwalten alles (Spez. §1). Als
 * Positivliste formuliert: Eine unbekannte oder künftige Stufe landet nie
 * versehentlich bei den Rechten der Verwaltung, sondern bei denen einer GL.
 */
export function istVerwaltung(p: Person): boolean {
	return p.stufe === 'verantwortlich' || p.stufe === 'admin';
}

/** Minis-Verantwortliche*r: eigene Stufe oder Zusatzrolle (P0b). */
export function istMinisVerantwortlich(p: Person): boolean {
	return p.stufe === 'minis' || !!p.minis;
}

/**
 * Den Minis-Plan führen (Vertretungen bestätigen/ablehnen, ab P9b einteilen): die
 * Minis-Verantwortlichen und als Rückfall die Verwaltung, damit der Plan
 * nie verwaist (P0b, Entscheidung 6.11.). Eine normale GL nicht.
 */
export function darfMinisFuehren(p: Person): boolean {
	return istVerwaltung(p) || istMinisVerantwortlich(p);
}

/**
 * Gehört zur Jungschar-Leitung (GL, Verantwortliche, Admin), nicht nur zu den
 * Minis (P0b). Grenze für alles, was Jungschar-Kinder betrifft, z. B. wer
 * Galerie-Alben sehen darf oder Anmeldelisten.
 */
export function istJungscharLeitung(p: Person): boolean {
	return p.stufe !== 'minis';
}

/** Werkzeuge im Leitungsraum und unter Menü → Organisation (Rework P2). */
export type LeitungsWerkzeug = 'gruppe' | 'planen' | 'minis' | 'aktionen' | 'verwaltung';

/**
 * Welche Leitungswerkzeuge eine Person sieht. Eine Regel für Leitungsraum-Karten
 * und Menü, damit beide nie auseinanderlaufen. Reine Minis-Verantwortliche
 * sehen nur den Minis-Plan (P0b).
 */
export function leitungsWerkzeuge(p: Person): LeitungsWerkzeug[] {
	const jungschar = istJungscharLeitung(p);
	const liste: LeitungsWerkzeug[] = [];
	if (jungschar) liste.push('gruppe', 'planen');
	if (darfMinisFuehren(p)) liste.push('minis');
	if (jungschar) liste.push('aktionen');
	if (istVerwaltung(p)) liste.push('verwaltung');
	return liste;
}

/** Nur der Admin (Spez. §1.2). */
export function istAdmin(p: Person): boolean {
	return p.stufe === 'admin';
}

/**
 * Hat diese Person das GL-Recht `recht` (Spez. §1, Paket 5b Task 2)? Die
 * Verwaltung immer; eine GL, solange der Admin ihr `recht` nicht einzeln
 * entzogen hat (`person.eingeschraenkt`, fehlt oder leer = alle Rechte).
 */
export function hatGlRecht(person: Person, recht: GlRecht): boolean {
	// P0b: Reine Minis-Verantwortliche leiten keine Jungschar-Gruppe.
	if (person.stufe === 'minis') return false;
	return istVerwaltung(person) || !(person.eingeschraenkt ?? []).includes(recht);
}

/**
 * Zeigt die Oberfläche „GL (eingeschränkt)“ (Spez. §1, Paket 5b Task 2): nur
 * bei einer GL mit mindestens einem entzogenen Recht.
 */
export function istEingeschraenkt(person: Person): boolean {
	return person.stufe === 'gl' && (person.eingeschraenkt?.length ?? 0) > 0;
}

/** Gruppen, die eine Person leitet. */
export function eigeneGruppenIds(person: Person, gruppen: Verwaltungsgruppe[]): string[] {
	return gruppen.filter((g) => g.leitung.includes(person.id)).map((g) => g.id);
}

/**
 * Leitet diese Person mindestens eine Gruppe des Kindes (Spez. §1, Gesamt-
 * Review Paket 5b F1)? Die Gruppenverwaltung (Abzeichen entfernen,
 * Herausnehmen, Wechsel, Einladungen, „nicht mehr dabei“, Stammblatt pflegen
 * ohne Eltern-Konto, Papier-Erklärungen) bleibt bei den GL der eigenen
 * Gruppen (und der Verwaltung, das prüft der Aufrufer über `istVerwaltung`).
 * Mithelfen bei einer Aktion regelt `teamDarfKind` (Paket 5c).
 */
export function leitetGruppeVon(person: Person, kind: Kind, gruppen: Verwaltungsgruppe[]): boolean {
	const eigene = eigeneGruppenIds(person, gruppen);
	return kind.gruppen.some((g) => eigene.includes(g));
}

/** GL sehen ihre Gruppen, Verantwortliche und Admin alle. */
export function sichtbareGruppen(
	person: Person,
	gruppen: Verwaltungsgruppe[]
): Verwaltungsgruppe[] {
	if (istVerwaltung(person)) return gruppen;
	return gruppen.filter((g) => g.leitung.includes(person.id));
}

/**
 * GL: Kinder der eigenen Gruppen und Kinder, für die man am Stichtag
 * eingeteilt ist; gesperrte Kinder nie. Verantwortliche und Admin: alle.
 */
export function darfKindSehen(
	person: Person,
	kind: Kind,
	gruppen: Verwaltungsgruppe[],
	einteilungen: Einteilung[],
	stichtag: string
): boolean {
	if (istVerwaltung(person)) return true;
	if (kind.status === 'gesperrt') return false;
	if (leitetGruppeVon(person, kind, gruppen)) return true;
	return einteilungen.some(
		(e) =>
			e.personId === person.id &&
			e.kinder.includes(kind.id) &&
			e.von <= stichtag &&
			stichtag <= e.bis
	);
}

/**
 * Darf diese Person bei diesem Kind im Team mithelfen (Paket 5c, Entscheidung
 * des Projektinitiators vom 24.10.2026): Vorschläge machen, den Hinweis für
 * die Leitung schreiben, Abzeichen vergeben und die Anwesenheit bei einer
 * Aktion abhaken. Die GL der eigenen Gruppen und wer am Stichtag für das Kind
 * eingeteilt ist (`von ≤ stichtag ≤ bis`, `von` enthält den Vorlauf);
 * gesperrte Kinder nie. Die Verwaltung immer. Dieselbe Regel wie
 * `darfKindSehen`, mit Absicht eigener Name: Wer ein Kind über die Einteilung
 * sieht, hilft dort auch mit. Ob das einzelne Recht fehlt (`hatGlRecht`),
 * prüft der Aufrufer.
 */
export function teamDarfKind(
	person: Person,
	kind: Kind,
	gruppen: Verwaltungsgruppe[],
	einteilungen: Einteilung[],
	stichtag: string
): boolean {
	return darfKindSehen(person, kind, gruppen, einteilungen, stichtag);
}

/**
 * Gehört dieses Kind zum angemeldeten Konto (Paket 4 „Mein Kind“, Spez.
 * §4.2/§4.3): Eltern ihre Kinder (`kind.eltern`), Jugendliche und Mitglieder
 * nur sich selbst (`kind.selbst`). Die Leitung hat nie eigene Kinder, auch
 * wenn `kontoId` (z. B. in Tests) noch einen alten Wert trägt.
 */
export function istEigenesKind(
	kind: Kind,
	rolle: Rolle,
	kontoId: string | null,
	konto: Konto | undefined
): boolean {
	if (rolle === 'leitung' || !kontoId) return false;
	return konto?.art === 'eltern' ? kind.eltern.includes(kontoId) : kind.selbst === kontoId;
}
