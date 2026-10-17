/**
 * Startdaten „Gruppen und Kinder verwalten“ (Testversion, alles erfunden).
 * Im Echtbetrieb kommen Personen, Gruppen und Kinder aus dem Backend (#38).
 */
import type { Kind, Person, Stufe, Verwaltungsgruppe } from '../verwaltung/modell';
import { kinderRohdaten } from './gruppen';

export const startPersonen: Person[] = [
	{ id: 'p-katrin', name: 'Katrin', stufe: 'gl' },
	{ id: 'p-michael', name: 'Michael', stufe: 'gl' },
	{ id: 'p-sarah', name: 'Sarah', stufe: 'gl' },
	{ id: 'p-lukas', name: 'Lukas', stufe: 'gl' },
	{ id: 'p-theresa', name: 'Theresa', stufe: 'verantwortlich' },
	{ id: 'p-johanna', name: 'Johanna', stufe: 'admin', ursprung: true }
];

export const startVerwaltungsgruppen: Verwaltungsgruppe[] = [
	{
		id: 'fuechse',
		name: 'Füchse',
		symbol: '🦊',
		alterVon: 8,
		alterBis: 10,
		leitung: ['p-katrin', 'p-michael']
	},
	{
		id: 'wichtel',
		name: 'Wichtel',
		symbol: '🍄',
		alterVon: 6,
		alterBis: 7,
		leitung: ['p-sarah', 'p-lukas']
	}
];

export const startKinder: Kind[] = kinderRohdaten.flatMap(({ gruppe, kinder }) =>
	kinder.map((k) => ({ ...k, gruppen: [gruppe], status: 'aktiv' as const }))
);

/** Als wer man die Testversion je Stufe ansieht. */
export const ichIds: Record<Stufe, string> = {
	gl: 'p-katrin',
	verantwortlich: 'p-theresa',
	admin: 'p-johanna'
};
