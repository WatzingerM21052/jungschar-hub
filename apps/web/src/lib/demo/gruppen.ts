/**
 * Fantasie-Gruppen mit erfundenen Kindern (Testversion). Alle Namen, Kontakte
 * und Gesundheitsangaben sind erfunden, Telefonnummern sind keine echten Nummern.
 *
 * Im Echtbetrieb (Phase 2) sehen Leiter*innen nur ihre eigenen Gruppen, und
 * Notfalldaten nur mit Zustimmung der Eltern. Jeder Zugriff wird protokolliert.
 */
import type { AllergenId } from '../allergene';

export type Kind = {
	id: string;
	vorname: string;
	/** Voller Nachname nur für die Leitung der eigenen Gruppe (Kind-Detail). Listen nutzen anzeigeNamen(). */
	nachname: string;
	notfall: {
		kontakt: string;
		telefon: string;
		allergene: AllergenId[];
		hinweis?: string;
	};
};

export type JungscharGruppe = {
	id: 'fuechse' | 'wichtel';
	name: string;
	alter: string;
	treffen: string;
	leitung: string[];
	kinder: Kind[];
};

/** Die Leiterin, als die man die Testversion ansieht. */
export const ichLeitung = { name: 'Katrin', gruppen: ['fuechse'] as JungscharGruppe['id'][] };

const nr = (n: number) => `0000 000 00 ${String(n).padStart(2, '0')}`;

export const gruppen: JungscharGruppe[] = [
	{
		id: 'fuechse',
		name: 'Füchse',
		alter: '8–10 Jahre',
		treffen: 'Freitag, 16:00–17:30, Pfarrheim',
		leitung: ['Katrin', 'Michael'],
		kinder: [
			{
				id: 'k-lena',
				vorname: 'Lena',
				nachname: 'Berger',
				notfall: { kontakt: 'Mama (Sabine)', telefon: nr(1), allergene: ['H'] }
			},
			{
				id: 'k-anna',
				vorname: 'Anna',
				nachname: 'Bauer',
				notfall: { kontakt: 'Papa (Thomas)', telefon: nr(2), allergene: [] }
			},
			{
				id: 'k-ben',
				vorname: 'Ben',
				nachname: 'Huber',
				notfall: {
					kontakt: 'Mama (Julia)',
					telefon: nr(3),
					allergene: ['A', 'G'],
					hinweis: 'Zöliakie, nur glutenfreie Jause'
				}
			},
			{
				id: 'k-clara',
				vorname: 'Clara',
				nachname: 'Leitner',
				notfall: { kontakt: 'Oma (Gerlinde)', telefon: nr(4), allergene: [] }
			},
			{
				id: 'k-david',
				vorname: 'David',
				nachname: 'Wagner',
				notfall: {
					kontakt: 'Papa (Stefan)',
					telefon: nr(5),
					allergene: ['E'],
					hinweis: 'Notfallset im Rucksack'
				}
			},
			{
				id: 'k-emma',
				vorname: 'Emma',
				nachname: 'Pichler',
				notfall: { kontakt: 'Mama (Petra)', telefon: nr(6), allergene: [] }
			},
			{
				id: 'k-jonas',
				vorname: 'Jonas',
				nachname: 'Berger',
				notfall: { kontakt: 'Mama (Sabine)', telefon: nr(1), allergene: [] }
			},
			{
				id: 'k-anna-k',
				vorname: 'Anna',
				nachname: 'Kraml',
				notfall: { kontakt: 'Papa (Martin)', telefon: nr(8), allergene: ['G'] }
			},
			{
				id: 'k-felix',
				vorname: 'Felix',
				nachname: 'Moser',
				notfall: { kontakt: 'Mama (Andrea)', telefon: nr(7), allergene: ['C'] }
			}
		]
	},
	{
		id: 'wichtel',
		name: 'Wichtel',
		alter: '6–7 Jahre',
		treffen: 'Freitag, 17:30–18:30, Pfarrheim',
		leitung: ['Sarah', 'Lukas'],
		kinder: [
			{
				id: 'k-ida',
				vorname: 'Ida',
				nachname: 'Gruber',
				notfall: { kontakt: 'Mama (Eva)', telefon: nr(11), allergene: [] }
			},
			{
				id: 'k-jakob',
				vorname: 'Jakob',
				nachname: 'Steiner',
				notfall: { kontakt: 'Papa (Martin)', telefon: nr(12), allergene: ['G'] }
			},
			{
				id: 'k-lea',
				vorname: 'Lea',
				nachname: 'Hofer',
				notfall: { kontakt: 'Mama (Karin)', telefon: nr(13), allergene: [] }
			},
			{
				id: 'k-max',
				vorname: 'Max',
				nachname: 'Eder',
				notfall: { kontakt: 'Papa (Peter)', telefon: nr(14), allergene: [] }
			},
			{
				id: 'k-nora',
				vorname: 'Nora',
				nachname: 'Lang',
				notfall: { kontakt: 'Mama (Lisa)', telefon: nr(15), allergene: ['L', 'M'] }
			}
		]
	}
];

export const kindName = (id: string): string =>
	gruppen.flatMap((g) => g.kinder).find((k) => k.id === id)?.vorname ?? id;

/** Abzeichen für den Abenteuer-Pass. Es gibt sie für Erlebnisse, nicht für Leistung. */
export type AbzeichenArt = {
	id: string;
	titel: string;
	farbe: 'petrol' | 'gelb' | 'rot';
	wofuer: string;
};

export const abzeichenKatalog: AbzeichenArt[] = [
	{ id: 'lager-1', titel: '1. Lager', farbe: 'petrol', wofuer: 'Zum ersten Mal auf Lager' },
	{ id: 'sternsingen', titel: 'Stern­singen', farbe: 'gelb', wofuer: 'Beim Sternsingen dabei' },
	{ id: 'rallye', titel: 'Rallye', farbe: 'rot', wofuer: 'Bei einer Rätselrallye dabei' },
	{
		id: 'herbstwerkstatt',
		titel: 'Herbst­werkstatt',
		farbe: 'petrol',
		wofuer: 'Laternen gebastelt in der Herbstwerkstatt'
	},
	{ id: 'martinsfest', titel: 'Martins­fest', farbe: 'gelb', wofuer: 'Beim Laternenumzug dabei' },
	{ id: 'tierpark', titel: 'Tierpark', farbe: 'rot', wofuer: 'Beim Herbstausflug dabei' }
];

/** Bereits vergebene Abzeichen (Kind → Abzeichen). */
export const startAbzeichen: Record<string, string[]> = {
	'k-lena': ['lager-1', 'sternsingen', 'rallye'],
	'k-anna': ['rallye'],
	'k-ben': ['lager-1', 'rallye'],
	'k-david': ['sternsingen']
};

/** Anwesenheit bisheriger Gruppenstunden (Termin → anwesende Kinder). */
export const startAnwesenheit: Record<string, string[]> = {
	'w-1009': ['k-ida', 'k-jakob', 'k-lea', 'k-nora']
};
