/*
 * Rezeptsammlung (Block E2b, 19.12.2026): übergreifend für alle Lager und
 * Anlässe, verwaltet unter „Anmeldungen & Küche“ → Rezepte. Mengen je
 * Person (Kinder und Erwachsene zählen gleich) in g, ml oder Stück; die
 * Lager-Organisation verweist nur auf die Rezept-IDs. Nicht mehr gebrauchte Rezepte kommen ins Archiv (Wunsch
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
	/** Menge je Person, egal ob Kind oder Erwachsene; 0 = nach Bedarf, nicht auf der Einkaufsliste. */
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

export const MAHLZEIT_ARTEN = [
	'Frühstück',
	'Mittag',
	'Abend',
	'Beilage',
	'Jause',
	'Nachspeise',
	'Kekse',
	'Getränk'
] as const;
export type MahlzeitArt = (typeof MAHLZEIT_ARTEN)[number];

/**
 * Illustration je Art (E2c): eigene Bilder der Bildwelt statt Fotos, bis
 * eigene Bilder mit dem Server kommen. Ohne Angabe leitet `rezeptBild` die
 * Art aus Name und Mahlzeiten ab.
 */
export const BILD_ARTEN = [
	'topf',
	'pfanne',
	'nudeln',
	'grill',
	'fruehstueck',
	'suess',
	'salat',
	'jause',
	'palatschinken',
	'wuerstel'
] as const;
export type BildArt = (typeof BILD_ARTEN)[number];
export const BILD_NAMEN: Record<BildArt, string> = {
	topf: 'Topf',
	pfanne: 'Pfanne',
	nudeln: 'Nudeln',
	grill: 'Grill',
	fruehstueck: 'Frühstück',
	suess: 'Süßes',
	salat: 'Salat',
	jause: 'Jause',
	palatschinken: 'Palatschinken',
	wuerstel: 'Würstel'
};

export const SCHWIERIGKEITEN = ['einfach', 'mittel', 'aufwendig'] as const;
export type Schwierigkeit = (typeof SCHWIERIGKEITEN)[number];

/**
 * Was die Vorlage ergibt, wenn es nicht „Personen“ sind: „40 Stück“,
 * „2 Laibe“, „1 Blech (ca. 40 Stück)“. Die Einheit ist freier Text. Gerechnet
 * wird weiter je Person (`portionen`), sonst stimmt der Lager-Einkauf nicht.
 */
export type Ergibt = { menge: number; einheit: string };
export const PERSONEN = 'Personen';
export const ERGIBT_VORSCHLAEGE = [
	PERSONEN,
	'Stück',
	'Laibe',
	'Blech',
	'Kuchen',
	'Torte',
	'Gläser',
	'Flaschen',
	'Liter'
] as const;

/** „40 Stück“, „1,5 Liter“. */
export const ergibtText = (e: Ergibt): string =>
	`${e.menge.toLocaleString('de-AT', { maximumFractionDigits: 1 })} ${e.einheit}`;

/** Übliches Gewicht je Person in g, die erste passende Art zählt. */
const GRAMM_JE_PERSON: [MahlzeitArt, number][] = [
	['Kekse', 60],
	['Mittag', 400],
	['Abend', 400],
	['Getränk', 250],
	['Beilage', 200],
	['Nachspeise', 120],
	['Jause', 120],
	['Frühstück', 120]
];
/**
 * Grobe Schätzung, für wie viele Personen eine Vorlage reicht: Gesamtgewicht
 * der Zutaten durch die übliche Portion. Nur ein Vorschlag zum Ändern.
 * `null`, wenn Art oder Mengen fehlen.
 */
export function personenSchaetzen(
	zutaten: readonly Zutat[],
	mahlzeiten: readonly MahlzeitArt[]
): number | null {
	const je = GRAMM_JE_PERSON.find(([m]) => mahlzeiten.includes(m))?.[1];
	if (!je) return null;
	let g = 0;
	for (const z of zutaten) {
		const menge = Number(z.menge) || 0;
		if (z.einheit !== 'Stk') g += menge;
		else if (/dotter|eigelb/i.test(z.name)) g += menge * 20;
		else if (/\bei(?:er)?\b/i.test(z.name)) g += menge * 55;
		else if (z.abteilung === 'Obst & Gemüse') g += menge * 100;
	}
	return g >= je ? Math.min(500, Math.round(g / je)) : null;
}

export type Rezept = Gericht & {
	/** Ein Satz, worum es geht. */
	beschreibung?: string;
	/** Tipp für die Lagerküche (große Mengen, Vorbereitung). */
	tipp?: string;
	schwierigkeit?: Schwierigkeit;
	bild?: BildArt;
	mahlzeiten: MahlzeitArt[];
	/** Für wie viele Personen die Vorlage gedacht war (nur Anzeige; intern je Portion). */
	portionen: number;
	/** Fehlt, wenn die Vorlage einfach für Personen gedacht ist. */
	ergibt?: Ergibt;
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
		dauer: 20,
		beschreibung: 'Brot, Butter, Marmelade, Kakao und Obst für den Start in den Lagertag.',
		schwierigkeit: 'einfach',
		tipp: 'Am Vorabend Tische decken und Kakaopulver in Dosen abfüllen, dann geht es in der Früh schnell.'
	},
	bolognese: {
		mahlzeiten: ['Mittag', 'Abend'],
		zubereitung: [
			'Zwiebeln fein hacken und anschwitzen.',
			'Faschiertes krümelig braten, Tomaten dazu, 30 Minuten köcheln.',
			'Spaghetti kochen, mit Parmesan servieren.'
		],
		dauer: 45,
		beschreibung: 'Der Klassiker mit Faschiertem, mag fast jedes Kind.',
		schwierigkeit: 'einfach',
		tipp: 'Sauce in zwei Töpfen kochen: Einer bleibt fleischlos für die vegetarische Alternative.'
	},
	tomatensosse: {
		mahlzeiten: ['Mittag', 'Abend'],
		zubereitung: ['Zwiebeln anschwitzen, Tomaten dazu, 20 Minuten köcheln.', 'Spaghetti kochen.'],
		dauer: 30,
		beschreibung: 'Schnelle fleischlose Variante, ideal als Alternative zur Bolognese.',
		schwierigkeit: 'einfach'
	},
	kaiserschmarrn: {
		mahlzeiten: ['Mittag', 'Nachspeise'],
		zubereitung: [
			'Mehl, Milch und Eier zu einem Teig rühren.',
			'In Butter backen, zerreißen, mit Apfelmus servieren.'
		],
		dauer: 40,
		beschreibung: 'Süße Hauptspeise aus der Pfanne, mit Apfelmus.',
		schwierigkeit: 'mittel',
		tipp: 'Für viele Kinder auf Blechen im Rohr backen (200 °C, etwa 15 Minuten) und erst dann zerreißen.'
	},
	curry: {
		mahlzeiten: ['Mittag', 'Abend'],
		zubereitung: [
			'Gemüse schneiden und anbraten.',
			'Mit Kokosmilch und Currypaste köcheln.',
			'Reis dazu kochen.'
		],
		dauer: 40,
		beschreibung: 'Mildes Curry mit Kokosmilch und Reis, vegan.',
		schwierigkeit: 'mittel',
		tipp: 'Currypaste sparsam nehmen und Schärfe am Tisch nachwürzen lassen.'
	},
	wuerstel: {
		mahlzeiten: ['Mittag', 'Abend', 'Jause'],
		zubereitung: ['Würstel im heißen Wasser ziehen lassen.'],
		dauer: 15,
		beschreibung: 'Geht immer: Würstel mit Semmel und Senf.',
		schwierigkeit: 'einfach'
	},
	grillabend: {
		mahlzeiten: ['Abend'],
		zubereitung: [
			'Kartoffelsalat am Nachmittag vorbereiten.',
			'Grill anheizen, Fleisch und Maiskolben grillen.'
		],
		dauer: 90,
		beschreibung: 'Grillen am Lagerfeuerplatz, dazu Kartoffelsalat und Mais.',
		schwierigkeit: 'aufwendig',
		tipp: 'Einen eigenen Rost für Vegetarisches reservieren und zuerst belegen.'
	},
	laibchen: {
		mahlzeiten: ['Mittag', 'Abend'],
		zubereitung: ['Laibchen formen und braten.', 'Erdäpfel kochen.'],
		dauer: 45,
		beschreibung: 'Gemüselaibchen mit Erdäpfeln, vegetarisch.',
		schwierigkeit: 'mittel'
	},
	jause: {
		mahlzeiten: ['Jause'],
		zubereitung: ['Alles einzeln einpacken, Wasser auffüllen.'],
		dauer: 20,
		beschreibung: 'Zum Mitnehmen für Wandertage: Brot, Käse, Obst und Wasser.',
		schwierigkeit: 'einfach',
		tipp: 'Jausensackerl am Vorabend mit den Kindern packen, Namen drauf.'
	},
	palatschinken: {
		mahlzeiten: ['Abend', 'Nachspeise'],
		zubereitung: [
			'Teig rühren, 15 Minuten rasten lassen.',
			'Dünn ausbacken, mit Marmelade füllen.'
		],
		dauer: 45,
		beschreibung: 'Dünne Palatschinken mit Marmelade, als Abendessen oder Nachspeise.',
		schwierigkeit: 'mittel'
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

/** Illustration eines Rezepts: gewählt oder aus Name und Mahlzeiten abgeleitet. */
export function rezeptBild(r: Pick<Rezept, 'name' | 'mahlzeiten'> & { bild?: BildArt }): BildArt {
	if (r.bild && (BILD_ARTEN as readonly string[]).includes(r.bild)) return r.bild;
	const n = r.name.toLowerCase();
	const passt: [RegExp, BildArt][] = [
		[/grill|bbq|spie(ß|ss)/, 'grill'],
		[/spaghetti|nudel|pasta|lasagne|penne|spätzle|maccaroni|makkaroni/, 'nudeln'],
		[/palatschinke|pfannkuchen|crêpe|crepe/, 'palatschinken'],
		[/würstel|frankfurter|hot ?dog|bratwurst/, 'wuerstel'],
		[/salat|bowl/, 'salat'],
		[/suppe|eintopf|gulasch|curry|chili|dal|risotto|reis/, 'topf'],
		[/schmarrn|kuchen|waffel|muffin|kompott|pudding|kipferl|strudel/, 'suess'],
		[/laibchen|schnitzel|omelett|rösti|bratkartoffel|spiegelei|wurst/, 'pfanne'],
		[/jause|brot|semmel|sandwich|wander/, 'jause'],
		[/frühstück|müsli|porridge|buffet/, 'fruehstueck']
	];
	for (const [re, art] of passt) if (re.test(n)) return art;
	const m = r.mahlzeiten;
	if (m.includes('Frühstück')) return 'fruehstueck';
	if (m.includes('Nachspeise') || m.includes('Kekse')) return 'suess';
	if (m.includes('Jause')) return 'jause';
	return 'topf';
}

/**
 * Ähnliche Rezepte („Passt auch dazu“): gleiche Mahlzeit und Ernährung zählen
 * am meisten, gleiche Bildart und gemeinsame Zutaten etwas. Archiv nie.
 */
export function aehnlicheRezepte(alle: Rezept[], r: Rezept, n = 4): Rezept[] {
	const zutaten = new Set(r.zutaten.map((z) => z.name.toLowerCase()));
	const wert = (x: Rezept) =>
		x.mahlzeiten.filter((m) => r.mahlzeiten.includes(m)).length * 3 +
		(x.vegan === r.vegan ? 1 : 0) +
		(x.vegetarisch === r.vegetarisch ? 1 : 0) +
		(rezeptBild(x) === rezeptBild(r) ? 2 : 0) +
		x.zutaten.filter((z) => zutaten.has(z.name.toLowerCase())).length;
	return alle
		.filter((x) => x.id !== r.id && !x.archiviert)
		.map((x) => ({ x, w: wert(x) }))
		.filter((e) => e.w > 0)
		.sort((a, b) => b.w - a.w || a.x.name.localeCompare(b.x.name, 'de'))
		.slice(0, n)
		.map((e) => e.x);
}

// ---------- Sammlungen ----------

/** Eine Sammlung wie eine Playlist (E2c), z. B. „Lagerküche-Klassiker“. */
export type RezeptSammlung = {
	id: string;
	name: string;
	beschreibung?: string;
	/** Rezept-IDs in der gewählten Reihenfolge. */
	rezepte: string[];
};

export const START_SAMMLUNGEN: RezeptSammlung[] = [
	{
		id: 'lagerkueche-klassiker',
		name: 'Lagerküche-Klassiker',
		beschreibung: 'Was im Lager immer funktioniert.',
		rezepte: ['bolognese', 'kaiserschmarrn', 'wuerstel', 'grillabend']
	},
	{
		id: 'fleischlos',
		name: 'Fleischlos',
		beschreibung: 'Vegetarisch und vegan, auch als Alternative.',
		rezepte: ['tomatensosse', 'curry', 'laibchen', 'palatschinken']
	}
];
