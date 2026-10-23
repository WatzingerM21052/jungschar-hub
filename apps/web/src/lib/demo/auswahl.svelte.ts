/**
 * Lesende Zugriffe auf Gruppen, Kinder und Personen im Demo-Zustand. Die
 * Regeln selbst stehen rein in ../verwaltung/rechte.ts.
 */
import type {
	Aufloesungsanfrage,
	Kind,
	Loeschanfrage,
	Papierkorbeintrag,
	Person,
	Verwaltungsgruppe,
	WartendeAnmeldung,
	Wechselanfrage
} from '../verwaltung/modell';
import { nichtZugeordnet, wechselUeberfaellig } from '../verwaltung/gruppen';
import { papierkorbAbgelaufen } from '../verwaltung/loeschen';
import { alterAm } from '../verwaltung/stammblatt';
import {
	darfKindSehen,
	eigeneGruppenIds,
	istVerwaltung,
	sichtbareGruppen as regelSichtbareGruppen
} from '../verwaltung/rechte';
import { demo } from './zustand.svelte';

/** Die Person, als die man die Leitungsansicht gerade sieht. */
export const ich = (): Person => demo.personen.find((p) => p.id === demo.ichId)!;

/** Gruppen, die man als Leitung sehen darf (GL: eigene; Verantwortliche/Admin: alle). */
export const sichtbareGruppen = (): Verwaltungsgruppe[] =>
	regelSichtbareGruppen(ich(), demo.gruppen);

/** Gruppen, die man selbst leitet (unabhängig davon, wer sonst noch alles sieht). */
export const eigeneGruppen = (): Verwaltungsgruppe[] => {
	const ids = eigeneGruppenIds(ich(), demo.gruppen);
	return demo.gruppen.filter((g) => ids.includes(g.id));
};

export const gruppePerId = (id: string): Verwaltungsgruppe | undefined =>
	demo.gruppen.find((g) => g.id === id);

export const kindPerId = (id: string): Kind | undefined => demo.kinder.find((k) => k.id === id);

/** Aktive Kinder einer Gruppe, in der Reihenfolge der Startdaten. */
export const kinderDerGruppe = (gruppeId: string): Kind[] =>
	demo.kinder.filter((k) => k.status === 'aktiv' && k.gruppen.includes(gruppeId));

export const leitungNamen = (g: Verwaltungsgruppe): string[] =>
	g.leitung.map((id) => demo.personen.find((p) => p.id === id)?.name ?? id);

export const darfIchSehen = (kind: Kind, stichtag: string): boolean =>
	darfKindSehen(ich(), kind, demo.gruppen, demo.einteilungen, stichtag);

/** Aktive Kinder ohne Gruppe: nur für Verantwortliche und Admin, GL sieht keine. */
export const nichtZugeordneteKinder = (): Kind[] =>
	istVerwaltung(ich()) ? nichtZugeordnet(demo.kinder) : [];

/** Eingehende Wechselanfragen: deren Ziel eine eigene Gruppe ist (GL), sonst alle. */
export const eingehendeWechsel = (): Wechselanfrage[] => {
	const person = ich();
	if (istVerwaltung(person)) return demo.wechsel;
	const eigene = eigeneGruppenIds(person, demo.gruppen);
	return demo.wechsel.filter((w) => eigene.includes(w.nachGruppe));
};

/** Ausgehende Wechselanfragen: deren Ursprung eine eigene Gruppe ist (GL), sonst alle. */
export const ausgehendeWechsel = (): Wechselanfrage[] => {
	const person = ich();
	if (istVerwaltung(person)) return demo.wechsel;
	const eigene = eigeneGruppenIds(person, demo.gruppen);
	return demo.wechsel.filter((w) => eigene.includes(w.vonGruppe));
};

/**
 * Was die neue Gruppe über ein Kind sieht, bevor sie den Wechsel annimmt
 * (Datenschutz durch Technik): nur Vorname, Nachnamen-Initial und Alter, nie
 * Stammblatt-Daten und nicht einmal die Kind-ID. Die Oberfläche für
 * eingehende Wechsel liest ausschließlich diese Projektion.
 */
export type EingehenderWechsel = {
	id: string;
	vorname: string;
	nachnameInitial: string;
	alter?: number;
	vonGruppeName: string;
	vonName: string;
	datum: string;
	ueberfaellig: boolean;
};

/** Eingehende Wechsel in genau diese Gruppe, als schmale Projektion (siehe oben). */
export const eingehendeWechselAnsicht = (
	gruppeId: string,
	stichtag: string
): EingehenderWechsel[] =>
	eingehendeWechsel()
		.filter((w) => w.nachGruppe === gruppeId)
		.flatMap((w) => {
			const kind = demo.kinder.find((k) => k.id === w.kindId);
			if (!kind) return [];
			const ansicht: EingehenderWechsel = {
				id: w.id,
				vorname: kind.vorname,
				nachnameInitial: kind.nachname.slice(0, 1),
				vonGruppeName: gruppePerId(w.vonGruppe)?.name ?? w.vonGruppeName ?? w.vonGruppe,
				vonName: w.vonName,
				datum: w.datum,
				ueberfaellig: wechselUeberfaellig(w, stichtag)
			};
			if (kind.geburtsdatum) ansicht.alter = alterAm(kind.geburtsdatum, stichtag);
			return [ansicht];
		});

/** Ausgehende Wechsel aus genau dieser Gruppe (eigene Kinder, daher mit Kind-ID). */
export const ausgehendeWechselAus = (gruppeId: string): Wechselanfrage[] =>
	ausgehendeWechsel().filter((w) => w.vonGruppe === gruppeId);

/** Wartende Anmeldungen einer Gruppe. */
export const wartendeAnmeldungen = (gruppeId: string): WartendeAnmeldung[] =>
	demo.wartend.filter((w) => w.gruppeId === gruppeId);

/** Darf diese Gruppe verwalten: GL der Gruppe, Verantwortliche oder Admin. */
export const darfGruppeVerwalten = (gruppeId: string): boolean => {
	const person = ich();
	if (istVerwaltung(person)) return true;
	return eigeneGruppenIds(person, demo.gruppen).includes(gruppeId);
};

/** Offene Löschanfragen (Spez. §5), für „Bitte erledigen“. */
export const offeneLoeschanfragen = (): Loeschanfrage[] => demo.loeschanfragen;

/** Offene Anfragen, eine Gruppe mit Kindern aufzulösen (Spez. §2.3). */
export const offeneAufloesungen = (): Aufloesungsanfrage[] => demo.aufloesungen;

/**
 * Massen-Löschungs-Hinweise, die man selbst noch nicht zur Kenntnis genommen
 * hat (global constraints „Massen-Löschung“): nicht abgelaufen, mit Kindern,
 * und `ich().id` noch nicht in `gesehenVon`.
 */
export const ungeseheneMassenHinweise = (stichtag: string): Papierkorbeintrag[] =>
	demo.papierkorb.filter(
		(e) =>
			!papierkorbAbgelaufen(e, stichtag) &&
			e.art === 'gruppe' &&
			e.kinder.length > 0 &&
			!e.gesehenVon.includes(ich().id)
	);

/** Gruppe ohne Gruppenleitung (z. B. nach `glEntfernen` der letzten GL). */
export const gruppeOhneLeitung = (g: Verwaltungsgruppe): boolean => g.leitung.length === 0;
