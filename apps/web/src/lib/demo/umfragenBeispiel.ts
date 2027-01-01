/** Beispiel-Umfrage der Testversion (Entscheidung 0052). */
import { tagSchluessel } from '../kalender';
import { tagPlus } from '../minis/dienstwochen';

export const startUmfragen = (heute = tagSchluessel(new Date())) => [
	{
		id: 'umfrage-ausflug',
		frage: 'Wohin geht unser nächster Ausflug?',
		antworten: [
			{ id: 'a1', text: 'Tierpark' },
			{ id: 'a2', text: 'Kletterhalle' },
			{ id: 'a3', text: 'Hallenbad' }
		],
		mehrfach: false,
		bis: tagPlus(heute, 10),
		von: 'Katrin',
		gruppen: ['fuechse']
	}
];
export const startUmfrageStimmen = () =>
	['a2', 'a2', 'a1', 'a3', 'a2'].map((a, i) => ({
		umfrageId: 'umfrage-ausflug',
		kontoId: `k-beispiel-${i + 1}`,
		antworten: [a]
	}));
