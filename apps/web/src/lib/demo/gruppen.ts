/**
 * Rohdaten der Fantasie-Kinder und Abzeichen (Testversion). Alle Namen, Kontakte
 * und Gesundheitsangaben sind erfunden, Telefonnummern sind keine echten Nummern.
 * Gruppen, Personen und Kinder für die App entstehen daraus in ./verwaltung.ts.
 */
import type { AllergenId } from '../allergene';
import type { VergebenesAbzeichen } from '../verwaltung/modell';

export type RohKind = {
	id: string;
	vorname: string;
	nachname: string;
	notfall: {
		kontakt: string;
		telefon: string;
		allergene: AllergenId[];
		hinweis?: string;
	};
};

const nr = (n: number) => `0000 000 00 ${String(n).padStart(2, '0')}`;

export const kinderRohdaten: { gruppe: 'fuechse' | 'wichtel'; kinder: RohKind[] }[] = [
	{
		gruppe: 'fuechse',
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
					kontakt: 'Mama (Katrin)',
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
		gruppe: 'wichtel',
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

/** Abzeichen für den Abenteuer-Pass. Es gibt sie für Erlebnisse, nicht für Leistung. */
export type AbzeichenArt = {
	id: string;
	titel: string;
	farbe: 'petrol' | 'gelb' | 'rot';
	wofuer: string;
	/**
	 * Beschreibung beim Anlegen (User 12.12.): was bei dem Erlebnis passiert,
	 * steht im Pass im Dialog zum Abzeichen.
	 */
	beschreibung?: string;
	/** Bild auf dem Aufnäher (Datei in bilder/abzeichen); fehlt es, gilt die id. */
	motiv?: string;
	/**
	 * Aus dem Katalog gelöscht (User 30.11.): nicht mehr vergebbar, aber Kinder,
	 * die es haben, behalten es im Pass (einzeln abnehmen geht im Stammblatt).
	 */
	geloescht?: boolean;
};

export const abzeichenKatalog: AbzeichenArt[] = [
	{
		id: 'lager-1',
		titel: '1. Lager',
		farbe: 'petrol',
		wofuer: 'Zum ersten Mal auf Lager',
		beschreibung:
			'Eine ganze Woche mit der Gruppe unterwegs: Zelte aufbauen, am Lagerfeuer singen, Nachtwanderung mit Taschenlampen und am Ende ein bisschen Heimweh, das schnell vergeht.'
	},
	{
		id: 'sternsingen',
		titel: 'Stern­singen',
		farbe: 'gelb',
		wofuer: 'Beim Sternsingen dabei',
		beschreibung:
			'Als Sternsingerin oder Sternsinger von Haus zu Haus gezogen, den Segen an die Türen geschrieben und Spenden für Kinder in aller Welt gesammelt.'
	},
	{
		id: 'rallye',
		titel: 'Rallye',
		farbe: 'rot',
		wofuer: 'Bei einer Rätselrallye dabei',
		beschreibung:
			'Mit Karte, Kompass und kniffligen Rätseln quer durchs Dorf. Wer alle Hinweise findet, entdeckt am Ende den Schatz.'
	},
	{
		id: 'herbstwerkstatt',
		titel: 'Herbst­werkstatt',
		farbe: 'petrol',
		wofuer: 'Laternen gebastelt in der Herbstwerkstatt',
		beschreibung:
			'Im Pfarrheim wird geschnitten, geklebt und bemalt, bis die eigene Laterne fertig ist und für das Martinsfest bereitsteht.'
	},
	{
		id: 'martinsfest',
		titel: 'Martins­fest',
		farbe: 'gelb',
		wofuer: 'Beim Laternenumzug dabei',
		beschreibung:
			'Mit der selbst gebastelten Laterne durch den dunklen Ort gezogen, Martinslieder gesungen und zum Schluss das Martinskipferl geteilt.'
	},
	{
		id: 'tierpark',
		titel: 'Tierpark',
		farbe: 'rot',
		wofuer: 'Beim Herbstausflug dabei',
		beschreibung:
			'Ein Ausflugstag in den Tierpark: Luchse, Ziegen und Wildschweine aus der Nähe beobachtet und mittags zusammen gepicknickt.'
	}
];

/** Bereits vergebene Abzeichen (Kind → Abzeichen mit Datum). */
export const startAbzeichen: Record<string, VergebenesAbzeichen[]> = {
	'k-lena': [
		{ id: 'lager-1', datum: '2026-07-18' },
		{ id: 'sternsingen', datum: '2026-01-05' },
		{ id: 'rallye', datum: '2026-09-26' }
	],
	'k-anna': [{ id: 'rallye', datum: '2026-09-26' }],
	'k-ben': [
		{ id: 'lager-1', datum: '2026-07-18' },
		{ id: 'rallye', datum: '2026-09-26' }
	],
	'k-david': [{ id: 'sternsingen', datum: '2026-01-05' }]
};

/**
 * Seit wann ein Kind bei der Jungschar ist (ISO-Tag), für den Anfang der
 * Wanderkarte im Abenteuer-Pass (Entwurfsrunde 30.11.). Fehlt der Eintrag,
 * beginnt der Weg beim ersten Abzeichen oder am Start des Jungscharjahrs.
 */
export const dabeiSeit: Record<string, string> = {
	'k-lena': '2025-09-20',
	'k-jonas': '2026-09-26',
	'k-anna': '2026-09-12',
	'k-ben': '2025-10-04',
	'k-david': '2025-11-08'
};

/** Anwesenheit bisheriger Gruppenstunden (Termin → anwesende Kinder). */
export const startAnwesenheit: Record<string, string[]> = {
	'w-1009': ['k-ida', 'k-jakob', 'k-lea', 'k-nora'],
	// User 30.11.: Füchse mit Verlauf für die Punkte im Gruppen-Überblick; die
	// jüngste Stunde (27.11.) bleibt offen („Anwesenheit fehlt“).
	// f-1016 und f-1113 bleiben leer, Tests nutzen sie als leere Stunden.
	'f-1023': ['k-lena', 'k-ben', 'k-clara', 'k-david', 'k-emma', 'k-anna-k', 'k-felix'],
	'f-1120': ['k-lena', 'k-anna', 'k-ben', 'k-clara', 'k-david', 'k-emma', 'k-jonas', 'k-felix']
};
