/**
 * Start-Elternabende der Testversion (Block F2), relativ zum Stichtag:
 *
 * - Ein kommender Elternabend der Füchse (in vier Wochen), von
 *   Katrin geplant, die Einladung ist seit drei Tagen verschickt
 *   (`elternbriefeStart.ts`), zwei Familien haben geantwortet, eine auf Papier.
 * - Ein vergangener Elternabend zum Jungscharstart (vor neun Wochen, alle
 *   Gruppen, von Theresa) mit Notizen, aber noch ohne Protokoll.
 *
 * Erfundene Daten; die Familien für die Zusagen werden aus den Start-Kindern
 * bestimmt, damit sie immer zu den eingeladenen Gruppen passen.
 */
import type { Elternabend, Zusage } from '../elternbriefe/elternabend';
import type { Kind, Konto } from '../verwaltung/modell';

export const START_ABEND_KOMMEND = 'ea-fruehjahr';
export const START_ABEND_HERBST = 'ea-herbst';

const tagPlus = (tag: string, tage: number) => {
	const [j, m, t] = tag.split('-').map(Number);
	const d = new Date(j, m - 1, t + tage);
	const zwei = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
};

export function startElternabende(heute: string): Elternabend[] {
	return [
		{
			id: START_ABEND_KOMMEND,
			titel: 'Elternabend der Füchse',
			datum: tagPlus(heute, 28),
			beginn: '19:30',
			ende: '21:00',
			ort: 'Pfarrheim, großer Saal',
			gruppen: ['fuechse'],
			tagesordnung: [
				{ k: 's1', titel: 'Begrüßung und Kennenlernen', dauer: 15, wer: 'Katrin' },
				{ k: 's2', titel: 'Rückblick auf den Herbst', dauer: 15, wer: 'Michael' },
				{ k: 's3', titel: 'Termine bis zum Sommer', dauer: 15 },
				{ k: 's4', titel: 'Das Lager im Sommer', dauer: 25, wer: 'Katrin' },
				{ k: 's5', titel: 'Eure Fragen und Ideen', dauer: 15 }
			],
			notizen: [],
			erstellt: `${tagPlus(heute, -6)}T20:40:00`,
			vonId: 'p-katrin'
		},
		{
			id: START_ABEND_HERBST,
			titel: 'Elternabend zum Jungscharstart',
			datum: tagPlus(heute, -63),
			beginn: '19:00',
			ende: '20:30',
			ort: 'Pfarrheim',
			gruppen: 'alle',
			tagesordnung: [
				{ k: 'h1', titel: 'Begrüßung', dauer: 10, wer: 'Theresa' },
				{ k: 'h2', titel: 'Das Leitungsteam stellt sich vor', dauer: 20 },
				{ k: 'h3', titel: 'Der Jungschar-Hub', dauer: 20, wer: 'Theresa' },
				{ k: 'h4', titel: 'Fragen', dauer: 20 }
			],
			notizen: [
				{ k: 'hn1', punktK: 'h1', text: 'Rund zwanzig Eltern waren da, danke!' },
				{
					k: 'hn2',
					punktK: 'h2',
					text: 'Neu im Team sind zwei Leiterinnen, die die Wichtel mitbetreuen.'
				},
				{
					k: 'hn3',
					punktK: 'h3',
					text: 'Termine, Infos und Anmeldungen gibt es im Hub. Wer lieber Papier hat, bekommt alles weiterhin ausgedruckt.'
				},
				{
					k: 'hn4',
					punktK: 'h4',
					text: 'Wunsch: Fahrgemeinschaften zum Lager im Hub absprechen. Wir schauen uns das an.'
				}
			],
			erstellt: `${tagPlus(heute, -80)}T18:00:00`,
			vonId: 'p-theresa'
		}
	];
}

/**
 * Zwei Antworten zum kommenden Elternabend: die erste eingeladene Familie
 * kommt (in der App), die zweite nicht (auf Papier abgegeben). Familie Berger
 * (das Eltern-Konto der Testversion) hat noch nicht geantwortet, damit die
 * Zusage im Brief zu sehen ist.
 */
export function startElternabendZusagen(
	heute: string,
	kinder: readonly Kind[],
	konten: readonly Konto[]
): Record<string, Record<string, Zusage>> {
	const gruppen = ['fuechse'];
	const familien = konten
		.filter(
			(k) =>
				k.art === 'eltern' &&
				kinder.some((c) => c.eltern.includes(k.id) && c.gruppen.some((g) => gruppen.includes(g)))
		)
		.map((k) => k.id)
		.filter((id) => id !== 'k-familie-berger')
		.sort();
	const am = `${tagPlus(heute, -2)}T18:10:00`;
	const zusagen: Record<string, Zusage> = {};
	if (familien[0]) zusagen[familien[0]] = { antwort: 'ja', am, herkunft: 'app' };
	if (familien[1])
		zusagen[familien[1]] = {
			antwort: 'nein',
			am: `${tagPlus(heute, -1)}T16:30:00`,
			herkunft: 'papier'
		};
	return { [START_ABEND_KOMMEND]: zusagen };
}
