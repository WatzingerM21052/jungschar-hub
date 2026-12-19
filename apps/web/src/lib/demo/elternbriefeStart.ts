/**
 * Start-Elternbriefe der Testversion (Block F1), relativ zum Stichtag: ein
 * verschickter Jahresbrief an alle Gruppen (von Theresa, vor 60 Tagen) und ein
 * Lagerbrief-Entwurf von Katrin an die Füchse.
 */
import type { Elternbrief } from '../elternbriefe/modell';
import { briefAusVorlage } from '../elternbriefe/vorlagen';
import { aktionenAm } from './aktionen';

export const START_BRIEF_JAHR = 'b-jahr';
export const START_BRIEF_LAGER = 'b-lager';

const tagMinus = (tag: string, tage: number) => {
	const [j, m, t] = tag.split('-').map(Number);
	const d = new Date(j, m - 1, t - tage);
	const zwei = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
};

export function startElternbriefe(heute: string): Elternbrief[] {
	let n = 0;
	const schluessel = () => `s${++n}`;
	const vorher = tagMinus(heute, 60);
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
	return [lagerbrief, jahr];
}

/** Zwei Familien haben den Jahresbrief schon gelesen. */
export function startBriefBestaetigt(heute: string): Record<string, Record<string, string>> {
	const am = `${tagMinus(heute, 58)}T07:40:00`;
	return { [START_BRIEF_JAHR]: { 'k-familie-pichler': am, 'k-familie-moser': am } };
}
