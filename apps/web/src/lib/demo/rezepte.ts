/*
 * Rezeptsammlung (Block E2b, 19.12.2026): übergreifend für alle Lager und
 * Anlässe, verwaltet unter „Anmeldungen & Küche“ → Rezepte. Mengen je
 * Kinderportion in g, ml oder Stück; die Lager-Organisation verweist nur auf
 * die Rezept-IDs. Nicht mehr gebrauchte Rezepte kommen ins Archiv (Wunsch
 * 20.11.: Archiv statt Löschen), damit geplante Mahlzeiten lesbar bleiben.
 * Keine Personendaten.
 */
import type { AllergenId } from '../allergene';

export type Einheit = 'g' | 'ml' | 'Stk';
export const EINHEITEN: readonly Einheit[] = ['g', 'ml', 'Stk'];

export const ABTEILUNGEN = [
	'Obst & Gemüse',
	'Brot & Gebäck',
	'Kühlregal',
	'Fleisch & Wurst',
	'Trockenware',
	'Konserven & Gläser',
	'Gewürze & Öl',
	'Tiefkühl',
	'Getränke',
	'Haushalt',
	'Sonstiges'
] as const;
export type Abteilung = (typeof ABTEILUNGEN)[number];
/** Eigene Abteilung für „Zu besorgen“ aus der Materialliste des Programms. */
export const PROGRAMM_ABTEILUNG = 'Programm-Material';

export type Zutat = { name: string; menge: number; einheit: Einheit; abteilung: Abteilung };
/** Kern eines Rezepts, so wie Essensplan und Einkauf ihn brauchen. */
export type Gericht = {
	id: string;
	name: string;
	vegetarisch: boolean;
	vegan: boolean;
	allergene: AllergenId[];
	/** Menge je Person (Kinderportion); 0 = nach Bedarf, nicht auf der Einkaufsliste. */
	zutaten: Zutat[];
};
// ---------- Startrezepte ----------

const z = (name: string, menge: number, einheit: Einheit, abteilung: Abteilung): Zutat => ({
	name,
	menge,
	einheit,
	abteilung
});

const START_GERICHTE: Gericht[] = [
	{
		id: 'fruehstueck',
		name: 'Frühstücksbuffet',
		vegetarisch: true,
		vegan: false,
		allergene: ['A', 'G'],
		zutaten: [
			z('Brot', 80, 'g', 'Brot & Gebäck'),
			z('Butter', 15, 'g', 'Kühlregal'),
			z('Marmelade', 25, 'g', 'Konserven & Gläser'),
			z('Milch', 200, 'ml', 'Kühlregal'),
			z('Kakaopulver', 10, 'g', 'Trockenware'),
			z('Äpfel', 0.5, 'Stk', 'Obst & Gemüse')
		]
	},
	{
		id: 'bolognese',
		name: 'Spaghetti Bolognese',
		vegetarisch: false,
		vegan: false,
		allergene: ['A', 'G'],
		zutaten: [
			z('Spaghetti', 100, 'g', 'Trockenware'),
			z('Faschiertes', 80, 'g', 'Fleisch & Wurst'),
			z('Passierte Tomaten', 120, 'ml', 'Konserven & Gläser'),
			z('Zwiebeln', 0.2, 'Stk', 'Obst & Gemüse'),
			z('Parmesan', 10, 'g', 'Kühlregal')
		]
	},
	{
		id: 'tomatensosse',
		name: 'Spaghetti mit Tomatensoße',
		vegetarisch: true,
		vegan: true,
		allergene: ['A'],
		zutaten: [
			z('Spaghetti', 100, 'g', 'Trockenware'),
			z('Passierte Tomaten', 150, 'ml', 'Konserven & Gläser'),
			z('Zwiebeln', 0.2, 'Stk', 'Obst & Gemüse'),
			z('Olivenöl', 10, 'ml', 'Gewürze & Öl')
		]
	},
	{
		id: 'kaiserschmarrn',
		name: 'Kaiserschmarrn mit Apfelmus',
		vegetarisch: true,
		vegan: false,
		allergene: ['A', 'C', 'G'],
		zutaten: [
			z('Mehl', 70, 'g', 'Trockenware'),
			z('Eier', 1.5, 'Stk', 'Kühlregal'),
			z('Milch', 150, 'ml', 'Kühlregal'),
			z('Zucker', 15, 'g', 'Trockenware'),
			z('Apfelmus', 100, 'g', 'Konserven & Gläser')
		]
	},
	{
		id: 'curry',
		name: 'Gemüsecurry mit Reis',
		vegetarisch: true,
		vegan: true,
		allergene: [],
		zutaten: [
			z('Reis', 80, 'g', 'Trockenware'),
			z('Kokosmilch', 80, 'ml', 'Konserven & Gläser'),
			z('Gemüsemischung', 150, 'g', 'Tiefkühl'),
			z('Currypaste', 5, 'g', 'Gewürze & Öl')
		]
	},
	{
		id: 'wuerstel',
		name: 'Würstel mit Semmel',
		vegetarisch: false,
		vegan: false,
		allergene: ['A', 'M'],
		zutaten: [
			z('Frankfurter', 1.5, 'Stk', 'Fleisch & Wurst'),
			z('Semmeln', 1, 'Stk', 'Brot & Gebäck'),
			z('Senf', 10, 'g', 'Gewürze & Öl'),
			z('Ketchup', 15, 'ml', 'Gewürze & Öl')
		]
	},
	{
		id: 'grillabend',
		name: 'Grillabend mit Kartoffelsalat',
		vegetarisch: false,
		vegan: false,
		allergene: ['C', 'M'],
		zutaten: [
			z('Grillwürstel', 2, 'Stk', 'Fleisch & Wurst'),
			z('Kartoffelsalat', 150, 'g', 'Kühlregal'),
			z('Maiskolben', 0.5, 'Stk', 'Obst & Gemüse')
		]
	},
	{
		id: 'laibchen',
		name: 'Gemüselaibchen mit Erdäpfeln',
		vegetarisch: true,
		vegan: false,
		allergene: ['A', 'C', 'G'],
		zutaten: [
			z('Gemüselaibchen', 2, 'Stk', 'Tiefkühl'),
			z('Erdäpfel', 200, 'g', 'Obst & Gemüse'),
			z('Joghurt', 50, 'g', 'Kühlregal')
		]
	},
	{
		id: 'jause',
		name: 'Wanderjause',
		vegetarisch: false,
		vegan: false,
		allergene: ['A', 'G'],
		zutaten: [
			z('Brot', 60, 'g', 'Brot & Gebäck'),
			z('Käse', 30, 'g', 'Kühlregal'),
			z('Extrawurst', 30, 'g', 'Fleisch & Wurst'),
			z('Gurken', 0.25, 'Stk', 'Obst & Gemüse'),
			z('Äpfel', 1, 'Stk', 'Obst & Gemüse')
		]
	},
	{
		id: 'palatschinken',
		name: 'Palatschinken mit Marmelade',
		vegetarisch: true,
		vegan: false,
		allergene: ['A', 'C', 'G'],
		zutaten: [
			z('Mehl', 60, 'g', 'Trockenware'),
			z('Eier', 1, 'Stk', 'Kühlregal'),
			z('Milch', 150, 'ml', 'Kühlregal'),
			z('Marmelade', 40, 'g', 'Konserven & Gläser')
		]
	}
];

// ---------- Rezept ----------

export const MAHLZEIT_ARTEN = ['Frühstück', 'Mittag', 'Abend', 'Jause', 'Nachspeise'] as const;
export type MahlzeitArt = (typeof MAHLZEIT_ARTEN)[number];

export type Rezept = Gericht & {
	mahlzeiten: MahlzeitArt[];
	/** Für wie viele Personen die Vorlage gedacht war (nur Anzeige; intern je Portion). */
	portionen: number;
	/** Arbeitsschritte, je Eintrag ein Schritt. */
	zubereitung: string[];
	/** Minuten, ungefähr. */
	dauer?: number;
	/** Woher das Rezept stammt: Text oder http(s)-Adresse. */
	quelle?: string;
	archiviert?: boolean;
	/** Zuletzt geändert (JJJJ-MM-TT). */
	geaendert: string;
};

/** Extra-Angaben der Startrezepte (gleiche IDs wie die Gerichte aus Block E2). */
const EXTRA: Record<string, Omit<Rezept, keyof Gericht | 'geaendert' | 'portionen'>> = {
	fruehstueck: {
		mahlzeiten: ['Frühstück'],
		zubereitung: [
			'Brot aufschneiden, Butter und Marmelade bereitstellen.',
			'Kakao mit warmer Milch anrühren, Äpfel spalten.'
		],
		dauer: 20
	},
	bolognese: {
		mahlzeiten: ['Mittag', 'Abend'],
		zubereitung: [
			'Zwiebeln fein hacken und anschwitzen.',
			'Faschiertes krümelig braten, Tomaten dazu, 30 Minuten köcheln.',
			'Spaghetti kochen, mit Parmesan servieren.'
		],
		dauer: 45
	},
	tomatensosse: {
		mahlzeiten: ['Mittag', 'Abend'],
		zubereitung: ['Zwiebeln anschwitzen, Tomaten dazu, 20 Minuten köcheln.', 'Spaghetti kochen.'],
		dauer: 30
	},
	kaiserschmarrn: {
		mahlzeiten: ['Mittag', 'Nachspeise'],
		zubereitung: [
			'Mehl, Milch und Eier zu einem Teig rühren.',
			'In Butter backen, zerreißen, mit Apfelmus servieren.'
		],
		dauer: 40
	},
	curry: {
		mahlzeiten: ['Mittag', 'Abend'],
		zubereitung: [
			'Gemüse schneiden und anbraten.',
			'Mit Kokosmilch und Currypaste köcheln.',
			'Reis dazu kochen.'
		],
		dauer: 40
	},
	wuerstel: {
		mahlzeiten: ['Mittag', 'Abend', 'Jause'],
		zubereitung: ['Würstel im heißen Wasser ziehen lassen.'],
		dauer: 15
	},
	grillabend: {
		mahlzeiten: ['Abend'],
		zubereitung: [
			'Kartoffelsalat am Nachmittag vorbereiten.',
			'Grill anheizen, Fleisch und Maiskolben grillen.'
		],
		dauer: 90
	},
	laibchen: {
		mahlzeiten: ['Mittag', 'Abend'],
		zubereitung: ['Laibchen formen und braten.', 'Erdäpfel kochen.'],
		dauer: 45
	},
	jause: {
		mahlzeiten: ['Jause'],
		zubereitung: ['Alles einzeln einpacken, Wasser auffüllen.'],
		dauer: 20
	},
	palatschinken: {
		mahlzeiten: ['Abend', 'Nachspeise'],
		zubereitung: [
			'Teig rühren, 15 Minuten rasten lassen.',
			'Dünn ausbacken, mit Marmelade füllen.'
		],
		dauer: 45
	}
};

export const START_REZEPTE: Rezept[] = START_GERICHTE.map((g) => ({
	...g,
	portionen: 1,
	geaendert: '2026-12-19',
	...(EXTRA[g.id] ?? { mahlzeiten: [], zubereitung: [] })
}));

/** Sichere Quelle: nur http(s) wird zum Link, alles andere bleibt Text. */
export function quellenLink(quelle: string | undefined): string | null {
	if (!quelle) return null;
	try {
		const u = new URL(quelle.trim());
		return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
	} catch {
		return null;
	}
}

/**
 * Menge für die Anzeige im Rezept (für N Personen): fein genug zum Kochen,
 * anders als die Einkaufsliste, die großzügig aufrundet. 0 = nach Bedarf.
 */
export function rezeptMenge(menge: number, einheit: Einheit): string {
	if (!(menge > 0)) return 'nach Bedarf';
	const zahl = (n: number, stellen = 1) =>
		n.toLocaleString('de-AT', { maximumFractionDigits: stellen });
	if (einheit === 'Stk') return `${zahl(Math.ceil(menge * 2 - 1e-9) / 2)} Stück`;
	if (menge >= 1000) return `${zahl(menge / 1000, 2)} ${einheit === 'g' ? 'kg' : 'l'}`;
	const schritt = menge < 20 ? 1 : 5;
	return `${zahl(Math.max(schritt, Math.round(menge / schritt) * schritt), 0)} ${einheit}`;
}
