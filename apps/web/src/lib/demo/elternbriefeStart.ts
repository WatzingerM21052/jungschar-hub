/**
 * Start-Elternbriefe der Testversion (Block F1), relativ zum Stichtag: ein
 * verschickter Jahresbrief an alle Gruppen (von Theresa, vor 12 Tagen), ein
 * Lagerbrief-Entwurf von Katrin an die Füchse und (Block F2) Katrins
 * Einladung zum Elternabend der Füchse, verschickt vor 6 Tagen (älter als die
 * frischen Neuigkeiten der Startseite); Familie Berger hat sie gelesen, aber
 * noch nicht geantwortet.
 */
import type { Elternbrief } from '../elternbriefe/modell';
import { briefAusVorlage } from '../elternbriefe/vorlagen';
import { aktionenAm } from './aktionen';
import { START_ABEND_KOMMEND } from './elternabendStart';

export const START_BRIEF_JAHR = 'b-jahr';
export const START_BRIEF_LAGER = 'b-lager';
export const START_BRIEF_ELTERNABEND = 'b-elternabend';

const tagMinus = (tag: string, tage: number) => {
	const [j, m, t] = tag.split('-').map(Number);
	const d = new Date(j, m - 1, t - tage);
	const zwei = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
};

export function startElternbriefe(heute: string): Elternbrief[] {
	let n = 0;
	const schluessel = () => `s${++n}`;
	const vorher = tagMinus(heute, 12);
	const jahr = briefAusVorlage(
		'jahr',
		{ art: 'keiner' },
		{
			id: START_BRIEF_JAHR,
			heute: vorher,
			zeit: `${vorher}T18:30:00`,
			von: 'Theresa',
			vonId: 'p-theresa',
			gruppen: 'alle',
			schluessel
		}
	);
	jahr.verschickt = { zeit: `${vorher}T19:05:00`, von: 'Theresa', vonId: 'p-theresa' };

	const lager = aktionenAm(heute).find((a) => a.id === 'lager-2027');
	const lagerbrief = briefAusVorlage(
		'lager',
		{ art: 'aktion', id: 'lager-2027' },
		{
			id: START_BRIEF_LAGER,
			heute,
			zeit: `${tagMinus(heute, 2)}T20:15:00`,
			von: 'Katrin',
			vonId: 'p-katrin',
			gruppen: ['fuechse'],
			aktion: lager,
			schluessel
		}
	);
	const vor6 = tagMinus(heute, 6);
	const einladung = briefAusVorlage(
		'elternabend',
		{ art: 'elternabend', id: START_ABEND_KOMMEND },
		{
			id: START_BRIEF_ELTERNABEND,
			heute: vor6,
			zeit: `${vor6}T21:00:00`,
			von: 'Katrin',
			vonId: 'p-katrin',
			gruppen: ['fuechse'],
			schluessel
		}
	);
	einladung.verschickt = { zeit: `${vor6}T21:20:00`, von: 'Katrin', vonId: 'p-katrin' };
	return [lagerbrief, einladung, jahr];
}

/** Zwei Familien haben den Jahresbrief gelesen, Familie Berger die Einladung zum Elternabend. */
export function startBriefBestaetigt(heute: string): Record<string, Record<string, string>> {
	const am = `${tagMinus(heute, 11)}T07:40:00`;
	return {
		[START_BRIEF_JAHR]: { 'k-familie-pichler': am, 'k-familie-moser': am },
		[START_BRIEF_ELTERNABEND]: { 'k-familie-berger': `${tagMinus(heute, 5)}T20:10:00` }
	};
}
