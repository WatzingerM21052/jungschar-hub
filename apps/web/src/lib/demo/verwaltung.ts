/**
 * Startdaten „Gruppen und Kinder verwalten“ (Testversion, alles erfunden).
 * Im Echtbetrieb kommen Personen, Gruppen und Kinder aus dem Backend (#38).
 */
import type {
	Einladung,
	Einwilligung,
	GruppenCode,
	Kind,
	Konto,
	Loeschanfrage,
	Person,
	Verwaltungsgruppe,
	Wechselanfrage,
	WartendeAnmeldung
} from '../verwaltung/modell';
import { fotoSeiteUebernehmen } from '../verwaltung/fotos';
import { kinderRohdaten, type RohKind } from './gruppen';

const nr = (n: number) => `0000 000 00 ${String(n).padStart(2, '0')}`;

/** Erfundene Vornamen für den zweiten Notfallkontakt. */
const zweiteVornamen = {
	Mama: ['Claudia', 'Petra', 'Sandra', 'Birgit'],
	Papa: ['Thomas', 'Michael', 'Andreas', 'Stefan']
} as const;

/** Jede Familie (Nachname) bekommt eine eigene Nummer für den zweiten Kontakt. */
const familien = [...new Set(kinderRohdaten.flatMap((g) => g.kinder.map((k) => k.nachname)))];

/** Erfundene, aber feste Stammdaten je Kind (Testversion). */
function anreichern(roh: RohKind, gruppe: 'fuechse' | 'wichtel', i: number): Kind {
	const jahr = gruppe === 'fuechse' ? 2016 + (i % 3) : 2019 + (i % 2);
	const monat = String((i % 12) + 1).padStart(2, '0');
	const tag = String(((i * 7) % 27) + 1).padStart(2, '0');
	const [rolle, vorname] = roh.notfall.kontakt.replace(')', '').split(' (');
	const zweite = rolle === 'Mama' ? 'Papa' : 'Mama';
	// Fest je Familie (Nachname), damit Geschwister denselben zweiten Kontakt haben.
	const familie = [...roh.nachname].reduce((summe, z) => summe + z.charCodeAt(0), 0);
	const zweiterVorname = zweiteVornamen[zweite][familie % 4];
	return {
		id: roh.id,
		vorname: roh.vorname,
		nachname: roh.nachname,
		geburtsdatum: `${jahr}-${monat}-${tag}`,
		tshirt: gruppe === 'fuechse' ? '140' : '122',
		gruppen: [gruppe],
		status: 'aktiv',
		erlaubnisse: {
			alleinHeim: i % 3 === 0,
			privatauto: true,
			kleingruppe: gruppe === 'fuechse',
			rad: i % 2 === 0,
			schwimmen: i % 4 !== 1,
			ersteHilfe: true
		},
		abholung: [
			{ name: `${vorname} ${roh.nachname}`, beziehung: rolle, telefon: roh.notfall.telefon }
		],
		notfall: {
			kontakte: [
				{ name: `${vorname} ${roh.nachname}`, beziehung: rolle, telefon: roh.notfall.telefon },
				{
					name: `${zweiterVorname} ${roh.nachname}`,
					beziehung: zweite,
					telefon: nr(40 + familien.indexOf(roh.nachname))
				}
			],
			allergene: [...roh.notfall.allergene],
			ernaehrung: i % 6 === 3 ? 'vegetarisch' : 'isst alles',
			hinweis: roh.notfall.hinweis
		},
		vorschlaege: [],
		// Ihre Eltern haben in der Testversion kein Konto.
		eltern: [],
		// Vorhandene Notfalldaten bleiben gültig: Einwilligung schon erteilt. Bis
		// zur Design-Runde D2 hatte jedes fünfte Kind ab dem dritten die Erlaubnis
		// „Fotos in der Gruppe: nein“ (wirksam bei Ben und Max, Anna Kraml hat
		// feste Erlaubnisse): Die Übernahme macht daraus „keine Fotos“. Jedes
		// siebte ab dem fünften hat eine Anmerkung (Foto-Zustimmung 20.12.).
		einwilligung: alleEinwilligungen('2026-09-01', {
			erlaubnisNein: i % 5 === 2,
			anmerkung: i % 7 === 4 ? FOTO_ANMERKUNGEN[((i - 4) / 7) % FOTO_ANMERKUNGEN.length] : undefined
		})
	};
}

/** Anmerkungen zur Foto-Zustimmung in den Testdaten, frei erfunden. */
const FOTO_ANMERKUNGEN = [
	'Bitte keine Fotos im Badegewand.',
	'Bitte nur Gruppenfotos, keine Einzelbilder.',
	'Bitte ohne Nachnamen veröffentlichen.'
] as const;

/**
 * Datenschutzinfo, Gesundheitsdaten und Fotos am selben Tag bestätigt. Fotos
 * über die Übernahme der früheren Einwilligung „Fotos ja“: Eltern-Seite mit
 * Zustimmung (und ggf. Anmerkung), mit `selbst` auch die eigene Seite.
 */
function alleEinwilligungen(
	am: string,
	optionen: { erlaubnisNein?: boolean; selbst?: boolean; anmerkung?: string } = {}
): Einwilligung {
	const eltern = fotoSeiteUebernehmen(
		{ am },
		{ erlaubnisNein: optionen.erlaubnisNein, anmerkung: optionen.anmerkung }
	);
	const selbst = optionen.selbst ? fotoSeiteUebernehmen({ am }) : undefined;
	return {
		datenschutz: am,
		gesundheit: { am },
		fotoSeiten: selbst ? { eltern, selbst } : { eltern }
	};
}

/** Ein neuer Mini (P9a): Kind-ID, Vorname, Nachname, Geburtsdatum. */
type NeuerMini = [id: string, vorname: string, nachname: string, geburtsdatum: string];

/**
 * P9a (Spez. §2): weitere erfundene Minis, damit der Minis-Plan wie der
 * bisherige Papierplan drei Teams zu je fünf hat. Zusammen mit Jonas, Sophie,
 * Elias und Hannah sind es 15 fixe Minis und 2 in Vorbereitung (Amelie,
 * Rafael; das Merkmal steht in `demo/minis.ts`). Valentin und Magdalena
 * Kofler sind Geschwister auf einem gemeinsamen Eltern-Konto. Laura Wimmer
 * und Laura Lechner zeigen die Unterscheidung gleicher Vornamen.
 *
 * Alle sind minderjährig, haben ein Eltern-Konto und vollständige
 * Einwilligungen vom 01.09.2026: Sie lösen keine Hinweise für die Verwaltung
 * aus (ohne Konto, volljährig, Notfallkarte offen).
 */
const neueMinis: NeuerMini[] = [
	['k-valentin', 'Valentin', 'Kofler', '2013-05-14'],
	['k-magdalena', 'Magdalena', 'Kofler', '2014-09-02'],
	['k-theo', 'Theo', 'Ebner', '2014-01-20'],
	['k-marie', 'Marie', 'Holzer', '2013-07-08'],
	['k-simon', 'Simon', 'Wallner', '2012-03-30'],
	['k-katharina', 'Katharina', 'Haas', '2010-11-11'],
	['k-moritz', 'Moritz', 'Auer', '2014-06-17'],
	['k-julia', 'Julia', 'Riedl', '2013-02-25'],
	['k-tobias', 'Tobias', 'Seidl', '2012-10-05'],
	['k-laura-w', 'Laura', 'Wimmer', '2014-04-12'],
	['k-laura-l', 'Laura', 'Lechner', '2013-12-01'],
	['k-amelie', 'Amelie', 'Strasser', '2016-08-19'],
	['k-rafael', 'Rafael', 'Brandl', '2015-05-23']
];

/** Eltern-Konto je Familie (Nachname), z. B. „k-familie-koller“. */
const miniKontoId = (nachname: string) => `k-familie-${nachname.toLowerCase()}`;

/**
 * Ein Eltern-Konto je Familie der neuen Minis, Geschwister teilen eines (P9a).
 * Ohne Knopf in der Test-Anmeldung, wie die Konten aus Paket 5c.
 */
const miniKonten: Konto[] = [...new Set(neueMinis.map(([, , nachname]) => nachname))].map(
	(nachname) => ({ id: miniKontoId(nachname), name: `Familie ${nachname}`, art: 'eltern' })
);

/**
 * Paket 5c: Eltern-Konten je Kind (Kind-ID → Konto), nach dem Muster
 * `k-familie-<name>`. Gewählt sind Kinder, deren fehlendes Konto kein Test
 * braucht: nicht Noah (`ohneElternKonto`), nicht Anna Bauer (Papier-Tests),
 * nicht Jakob Steiner (Noahs Familie) und keine Familie, die schon ein
 * eigenes Konto mit eigenen Tests hat (Leitner, Wagner, Hofer). Die
 * Einwilligungen bleiben die aus `anreichern` (01.09.2026, vor dem 13.10.).
 */
const neueElternKonten: Record<string, Konto> = {
	// GL zugleich Elternteil (Entscheidung 30.10.): Katrin (GL Füchse) ist Bens Mutter.
	'k-ben': { id: 'k-familie-huber', name: 'Familie Huber', art: 'eltern', personId: 'p-katrin' },
	'k-emma': { id: 'k-familie-pichler', name: 'Familie Pichler', art: 'eltern' },
	'k-felix': { id: 'k-familie-moser', name: 'Familie Moser', art: 'eltern' },
	'k-ida': { id: 'k-familie-gruber', name: 'Familie Gruber', art: 'eltern' },
	'k-nora': { id: 'k-familie-lang', name: 'Familie Lang', art: 'eltern' }
};

/**
 * Konten ohne Leitungsrolle (Spez. §4). Familie Berger ist das Elternkonto
 * der Testversion. Familie Hofer hat kein umschaltbares Konto im Schalter,
 * meldet sich aber über den Gruppen-Code an (Mia, Task 1) und braucht daher
 * einen echten Eintrag hier (Paket 4, Extra B).
 */
export const startKonten: Konto[] = [
	{ id: 'k-familie-berger', name: 'Familie Berger', art: 'eltern' },
	{ id: 'k-sophie', name: 'Sophie', art: 'jugend' },
	{ id: 'k-familie-mayr', name: 'Familie Mayr', art: 'eltern' },
	{ id: 'k-elias', name: 'Elias', art: 'mitglied' },
	{ id: 'k-familie-hofer', name: 'Familie Hofer', art: 'eltern' },
	// Familie Eder stellt seit 2026-09-10 einen Löschantrag für Max (Paket 5a, Task 2).
	{ id: 'k-familie-eder', name: 'Familie Eder', art: 'eltern' },
	// Paket 5b Task 4: Eltern von Paul (ohne Gruppe) und Hannah (volljährig ohne Konto).
	{ id: 'k-familie-wagner', name: 'Familie Wagner', art: 'eltern' },
	{ id: 'k-familie-leitner', name: 'Familie Leitner', art: 'eltern' },
	/*
	 * Paket 5c: Mehr Kinder haben ein Eltern-Konto, damit nicht fast jedes Kind
	 * „Ohne Eltern-Konto einschalten…“ anbietet. Ohne Knopf in der
	 * Test-Anmeldung (`konten.ts`), sie sind nur mit ihren Kindern verbunden.
	 */
	...Object.values(neueElternKonten),
	// P9a: Eltern-Konten der neuen Minis.
	...miniKonten
];

/** Lena hat alles bestätigt, Jonas nur die Datenschutzinfo: Notfallkarte noch offen. */
function bergerSonderbehandlung(kind: Kind): Kind {
	if (kind.id === 'k-lena')
		return {
			...kind,
			eltern: ['k-familie-berger'],
			einwilligung: alleEinwilligungen('2026-09-10')
		};
	// Jonas: keine Einwilligung in Gesundheitsdaten → die Notfallkarte bleibt leer
	// (Spez. §4.5, Paket 4 Follow-up B), nicht nur „nicht ausgefüllt“ angezeigt.
	return {
		...kind,
		gruppen: ['fuechse', 'minis'],
		eltern: ['k-familie-berger'],
		notfall: { kontakte: [], allergene: [] },
		einwilligung: { datenschutz: '2026-09-10' }
	};
}

/** Sophie Mayr (15): Mini mit eigenem Konto, die Eltern bleiben verbunden (Spez. §4.3). */
const sophie: Kind = {
	id: 'k-sophie',
	vorname: 'Sophie',
	nachname: 'Mayr',
	geburtsdatum: '2011-04-02',
	tshirt: 'S',
	gruppen: ['minis'],
	status: 'aktiv',
	erlaubnisse: {
		alleinHeim: true,
		privatauto: true,
		kleingruppe: true,
		rad: true,
		schwimmen: true,
		ersteHilfe: true
	},
	abholung: [],
	notfall: {
		kontakte: [
			{ name: 'Claudia Mayr', beziehung: 'Mama', telefon: nr(60) },
			{ name: 'Thomas Mayr', beziehung: 'Papa', telefon: nr(61) }
		],
		allergene: [],
		ernaehrung: 'isst alles'
	},
	vorschlaege: [],
	eltern: ['k-familie-mayr'],
	selbst: 'k-sophie',
	sichtbarFuerEltern: 'alles',
	einwilligung: alleEinwilligungen('2026-09-01', { selbst: true })
};

/**
 * Elias Pichler (19): Mitglied ab 18 und Mini, ohne Elternkonto. Großer Bruder
 * von Emma, daher dieselben Notfallkontakte. Hält seine Eltern seit Paket 5d
 * freiwillig informiert (`infoEltern`): dasselbe Konto wie Emmas echte
 * Eltern (`k-familie-pichler`, Paket 5c) — Elias und Emma sind Geschwister,
 * ein zweites Konto mit demselben Namen gäbe es doppelt in `startKonten`.
 * Das kostet keine zusätzliche Zeile dort und keinen geänderten Zähler.
 */
const elias = (emma: Kind): Kind => ({
	id: 'k-elias',
	vorname: 'Elias',
	nachname: 'Pichler',
	geburtsdatum: '2007-02-11',
	tshirt: 'L',
	gruppen: ['minis'],
	status: 'aktiv',
	erlaubnisse: {
		alleinHeim: true,
		privatauto: true,
		kleingruppe: true,
		rad: true,
		schwimmen: true,
		ersteHilfe: true
	},
	abholung: [],
	notfall: {
		kontakte: structuredClone(emma.notfall.kontakte),
		allergene: [],
		ernaehrung: 'vegetarisch'
	},
	vorschlaege: [],
	eltern: [],
	selbst: 'k-elias',
	infoEltern: [
		{
			kontoId: 'k-familie-pichler',
			seit: '2026-09-01',
			sicht: { pass: true, notfallkarte: false },
			anmerkenErlaubt: true,
			anmerkung: { text: 'Bitte bei Ausflügen an die Sonnencreme denken.', am: '2026-09-15' }
		}
	],
	// Volljährig ohne Elternkonto: die eigene Foto-Seite ist seine Zustimmung, wie
	// seine anderen Einwilligungen am selben Tag (Paket 4 Follow-up B).
	einwilligung: alleEinwilligungen('2026-09-01', { selbst: true })
});

/**
 * Noah Steiner (7, Wichtel): ohne Eltern-Konto, der Admin (Johanna) hat
 * „Ohne Konto der Erziehungsberechtigten“ eingeschaltet (Spez. §4.4, Paket 5b
 * Task 1). Ohne Eltern bleiben Erlaubnisse, Abholung und Einwilligung offen,
 * bis die Leitung sie über das Stammblatt pflegt bzw. Papier-Erklärungen
 * hochlädt.
 */
const noah: Kind = {
	id: 'k-noah',
	vorname: 'Noah',
	nachname: 'Steiner',
	geburtsdatum: '2019-05-04',
	gruppen: ['wichtel'],
	status: 'aktiv',
	erlaubnisse: {},
	abholung: [],
	notfall: { kontakte: [], allergene: [] },
	vorschlaege: [],
	eltern: [],
	ohneElternKonto: { am: '2026-09-15', vonName: 'Johanna' },
	einwilligung: {}
};

/**
 * Paul Wagner (10): ohne Gruppe seit 2026-06-15 (Paket 5b Task 4). Mit
 * Eltern-Konto, aber ohne eigene Gruppe — ab jedem Demo-Stichtag
 * (13.10.–12.12.) gilt `seitDreiMonatenOhneGruppe` (3 Monate ab 2026-06-15 =
 * 2026-09-15), Hinweis für die Verwaltung.
 */
const paul: Kind = {
	id: 'k-paul',
	vorname: 'Paul',
	nachname: 'Wagner',
	geburtsdatum: '2016-02-11',
	gruppen: [],
	status: 'aktiv',
	erlaubnisse: {},
	abholung: [],
	notfall: { kontakte: [], allergene: [] },
	vorschlaege: [],
	eltern: ['k-familie-wagner'],
	ohneGruppeSeit: '2026-06-15',
	einwilligung: {}
};

/**
 * Hannah Leitner (Mini): 18 am 10.03.2026, ohne eigenes Konto (Paket 5b Task
 * 4). An jedem Demo-Stichtag (13.10.–12.12.) gilt `volljaehrigFuerEltern`
 * (ab dem Geburtstag) und ab 10.06.2026 auch `volljaehrigOhneKonto`
 * (Geburtstag + 3 Monate) — Hinweis zum Trennen.
 */
const hannah: Kind = {
	id: 'k-hannah',
	vorname: 'Hannah',
	nachname: 'Leitner',
	geburtsdatum: '2008-03-10',
	gruppen: ['minis'],
	status: 'aktiv',
	erlaubnisse: {},
	abholung: [],
	notfall: { kontakte: [], allergene: [] },
	vorschlaege: [],
	eltern: ['k-familie-leitner'],
	einwilligung: {}
};

/** Kind-Objekt eines neuen Minis (P9a): vollständig, ohne Hinweise für die Verwaltung. */
function neuerMini([id, vorname, nachname, geburtsdatum]: NeuerMini, i: number): Kind {
	const mama = zweiteVornamen.Mama[i % 4];
	const kontakt = { name: `${mama} ${nachname}`, beziehung: 'Mama', telefon: nr(70 + i) };
	return {
		id,
		vorname,
		nachname,
		geburtsdatum,
		tshirt: 'M',
		gruppen: ['minis'],
		status: 'aktiv',
		erlaubnisse: {
			alleinHeim: true,
			privatauto: true,
			kleingruppe: true,
			rad: true,
			schwimmen: true,
			ersteHilfe: true
		},
		abholung: [structuredClone(kontakt)],
		notfall: {
			kontakte: [
				kontakt,
				{
					name: `${zweiteVornamen.Papa[i % 4]} ${nachname}`,
					beziehung: 'Papa',
					telefon: nr(85 + i)
				}
			],
			allergene: [],
			ernaehrung: 'isst alles'
		},
		vorschlaege: [],
		eltern: [miniKontoId(nachname)],
		einwilligung: alleEinwilligungen('2026-09-01')
	};
}

/** Felix Moser (`k-felix`) ist am 2026-10-18 elf: Jahreswechsel-Kandidat für Adler. */
function felixSonderbehandlung(kind: Kind): Kind {
	return { ...kind, geburtsdatum: '2015-05-20' };
}

/**
 * Max Eder (`k-max`, Wichtel) ist mit Familie Eder verbunden, die seit
 * 2026-09-10 die Löschung beantragt hat (Paket 5a, Task 2). Kommt in keinem
 * E2E-Test als Elternkind vor, darum die Wahl für diesen Startdaten-Fall.
 */
function maxSonderbehandlung(kind: Kind): Kind {
	return { ...kind, eltern: ['k-familie-eder'] };
}

/** Anna Kraml (`k-anna-k`) bekommt feste Stammblatt-Daten wie im Entwurf. */
function annaSonderbehandlung(kind: Kind): Kind {
	return {
		...kind,
		// Ihre festen Erlaubnisse hatten bis D2 „Fotos: ja“: Eltern-Seite F1 + F2.
		einwilligung: alleEinwilligungen('2026-09-01'),
		rufname: 'Anni',
		geburtsdatum: '2017-03-14',
		tshirt: '140',
		erlaubnisse: {
			alleinHeim: false,
			privatauto: true,
			kleingruppe: true,
			rad: false,
			schwimmen: true,
			ersteHilfe: true
		},
		abholung: [
			{ name: 'Martin Kraml', beziehung: 'Papa', telefon: nr(8) },
			{ name: 'Gerlinde Kraml', beziehung: 'Oma', telefon: nr(18) }
		],
		notfall: {
			...kind.notfall,
			kontakte: [
				{ name: 'Martin Kraml', beziehung: 'Papa', telefon: nr(8) },
				{ name: 'Eva Kraml', beziehung: 'Mama', telefon: nr(28) }
			],
			ernaehrung: 'isst alles'
		},
		vorschlaege: [
			{
				id: 'v-anna-milch',
				aenderung: { bereich: 'allergie', allergen: 'G', hinzufuegen: true },
				vonId: 'p-katrin',
				vonName: 'Katrin',
				datum: '2026-10-09',
				vorher: false
			}
		]
	};
}

export const startPersonen: Person[] = [
	{ id: 'p-katrin', name: 'Katrin', stufe: 'gl' },
	{ id: 'p-michael', name: 'Michael', stufe: 'gl' },
	{ id: 'p-sarah', name: 'Sarah', stufe: 'gl', minis: true },
	{ id: 'p-lukas', name: 'Lukas', stufe: 'gl' },
	{ id: 'p-maria', name: 'Maria', stufe: 'gl' },
	{ id: 'p-theresa', name: 'Theresa', stufe: 'verantwortlich' },
	// Paket 7: zweite Verantwortliche, damit eine Admin-Übergabe zu zweit geht.
	{ id: 'p-veronika', name: 'Veronika', stufe: 'verantwortlich' },
	{ id: 'p-johanna', name: 'Johanna', stufe: 'admin', ursprung: true },
	// P0b: nur Minis-Verantwortlicher, ohne Jungschar-Gruppe.
	{ id: 'p-markus', name: 'Markus', stufe: 'minis' }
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
	},
	// Noch ohne Kinder: Ziel für Jahreswechsel-Vorschläge aus den Füchsen.
	{
		id: 'adler',
		name: 'Adler',
		symbol: '🦅',
		alterVon: 11,
		alterBis: 13,
		leitung: ['p-maria']
	}
];

let laufendeNummer = 0;

const gruppenKinder: Kind[] = kinderRohdaten.flatMap(({ gruppe, kinder }) =>
	kinder.map((roh) => {
		let kind = anreichern(roh, gruppe, laufendeNummer++);
		if (kind.id === 'k-anna-k') kind = annaSonderbehandlung(kind);
		if (kind.id === 'k-felix') kind = felixSonderbehandlung(kind);
		if (kind.id === 'k-lena' || kind.id === 'k-jonas') kind = bergerSonderbehandlung(kind);
		if (kind.id === 'k-max') kind = maxSonderbehandlung(kind);
		const konto = neueElternKonten[kind.id];
		if (konto) kind = { ...kind, eltern: [konto.id] };
		return kind;
	})
);

/**
 * Alle Kinder: die der Jungschar-Gruppen, dazu Sophie, Elias (nur Minis),
 * Noah (Wichtel), Paul (ohne Gruppe) und Hannah (Mini, Paket 5b Task 4),
 * am Ende die neuen Minis (P9a).
 */
export const startKinder: Kind[] = [
	...gruppenKinder,
	sophie,
	elias(gruppenKinder.find((k) => k.id === 'k-emma')!),
	noah,
	paul,
	hannah,
	...neueMinis.map(neuerMini)
];

/**
 * Mia Hofer meldet sich über den Gruppen-Code der Füchse an und wartet auf die GL.
 * Datum liegt fix vor dem frühesten möglichen Stichtag der Demo (`demoStichtag` gibt
 * nie ein Datum vor dem 13.10.2026 zurück), damit „angemeldet am … ≤ heute" immer gilt.
 */
export const startWartend: WartendeAnmeldung[] = [
	{
		id: 'w-mia',
		gruppeId: 'fuechse',
		vorname: 'Mia',
		nachname: 'Hofer',
		geburtsdatum: '2017-06-02',
		elternName: 'Karin Hofer',
		// Familie Hofer hat in der Testversion kein umschaltbares Konto.
		elternKontoId: 'k-familie-hofer',
		datum: '2026-10-10'
	}
];

/**
 * Sarah schlägt vor, Ida von den Wichteln zu den Füchsen zu wechseln. Überfällig ab
 * 2026-10-09 (14 Tage später) — also an jedem Stichtag, den die Demo zwischen
 * Oktober und Dezember 2026 liefert, inklusive des Rückfalldatums 2026-10-13.
 */
export const startWechsel: Wechselanfrage[] = [
	{
		id: 'x-ida',
		kindId: 'k-ida',
		vonGruppe: 'wichtel',
		nachGruppe: 'fuechse',
		vonId: 'p-sarah',
		vonName: 'Sarah',
		datum: '2026-09-25'
	}
];

export const startGruppenCodes: GruppenCode[] = [];
export const startEinladungen: Einladung[] = [];

/**
 * Familie Eder beantragt die Löschung von Max seit 2026-09-10 (Spez. §5,
 * Paket 5a Task 2): ab 2026-09-24 (14 Tage später) überfällig, die Frist von
 * einem Monat endet am 2026-10-10 (Gesamt-Review Paket 5b F5). Beides liegt
 * vor dem Prüffenster 13.10.–12.12. (`demoStichtag` gibt nie ein Datum vor
 * dem 13.10.2026 zurück), die Anzeige „Frist war am 10.10.2026“ hängt also
 * nicht vom echten Datum ab.
 */
export const startLoeschanfragen: Loeschanfrage[] = [
	{
		id: 'l-max',
		kindId: 'k-max',
		grund: 'eltern',
		vonId: 'k-familie-eder',
		vonName: 'Familie Eder',
		datum: '2026-09-10'
	}
];
