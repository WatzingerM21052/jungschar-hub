/**
 * Lesende Zugriffe auf Gruppen, Kinder und Personen im Demo-Zustand. Die
 * Regeln selbst stehen rein in ../verwaltung/rechte.ts.
 */
import type { Kind, Person, Verwaltungsgruppe } from '../verwaltung/modell';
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
