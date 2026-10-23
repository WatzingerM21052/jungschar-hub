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
	const eigene = eigeneGruppenIds(person, gruppen);
	if (kind.gruppen.some((g) => eigene.includes(g))) return true;
	return einteilungen.some(
		(e) =>
			e.personId === person.id &&
			e.kinder.includes(kind.id) &&
			e.von <= stichtag &&
			stichtag <= e.bis
	);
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
