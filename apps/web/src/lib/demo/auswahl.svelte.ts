/**
 * Lesende Zugriffe auf Gruppen, Kinder und Personen im Demo-Zustand. Die
 * Regeln selbst stehen rein in ../verwaltung/rechte.ts.
 */
import type {
	Kind,
	Person,
	Verwaltungsgruppe,
	WartendeAnmeldung,
	Wechselanfrage
} from '../verwaltung/modell';
import { nichtZugeordnet } from '../verwaltung/gruppen';
import {
	darfKindSehen,
	eigeneGruppenIds,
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
	ich().stufe === 'gl' ? [] : nichtZugeordnet(demo.kinder);

/** Eingehende Wechselanfragen: deren Ziel eine eigene Gruppe ist (GL), sonst alle. */
export const eingehendeWechsel = (): Wechselanfrage[] => {
	const person = ich();
	if (person.stufe !== 'gl') return demo.wechsel;
	const eigene = eigeneGruppenIds(person, demo.gruppen);
	return demo.wechsel.filter((w) => eigene.includes(w.nachGruppe));
};

/** Ausgehende Wechselanfragen: deren Ursprung eine eigene Gruppe ist (GL), sonst alle. */
export const ausgehendeWechsel = (): Wechselanfrage[] => {
	const person = ich();
	if (person.stufe !== 'gl') return demo.wechsel;
	const eigene = eigeneGruppenIds(person, demo.gruppen);
	return demo.wechsel.filter((w) => eigene.includes(w.vonGruppe));
};

/** Wartende Anmeldungen einer Gruppe. */
export const wartendeAnmeldungen = (gruppeId: string): WartendeAnmeldung[] =>
	demo.wartend.filter((w) => w.gruppeId === gruppeId);

/** Darf diese Gruppe verwalten: GL der Gruppe, Verantwortliche oder Admin. */
export const darfGruppeVerwalten = (gruppeId: string): boolean => {
	const person = ich();
	if (person.stufe !== 'gl') return true;
	return eigeneGruppenIds(person, demo.gruppen).includes(gruppeId);
};
