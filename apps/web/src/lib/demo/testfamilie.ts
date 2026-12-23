import type { Kind, Konto, VergebenesAbzeichen } from '../verwaltung/modell';

/*
 * Familie Steinbauer (User 12.12.): ein Elternkonto mit neun Kindern, um
 * Seiten wie den Abenteuer-Pass mit jeder Menge Einträge auszuprobieren.
 * Erfundene Namen, eigener Knopf in der Test-Anmeldung. Angelegt wird sie
 * erst beim Einloggen als Familie Steinbauer (`testfamilieEinsetzen`), damit
 * die übrige Testversion unverändert bleibt.
 *
 * - Valentina: neu dabei, noch kein Abzeichen
 * - Theo: wenige
 * - Marlene, Jakob: normal (ein paar Jahre, je Jahr eine Handvoll)
 * - Hanna: etwas mehr als üblich
 * - Leonie: sehr aktiv, viele über viele Jahre
 * - Moritz: unrealistisch viele (10 000) zum Testen extremer Mengen
 * - Florian: lange dabei, wenige je Jahr über 12 Jahre (viele Jahre, wenig drin)
 * - Mila: erstes Abzeichen frisch vergeben („Neu“)
 */
export const TESTFAMILIE_ID = 'k-familie-steinbauer';

/** Abzeichen der Testversion, die jedes Jahr wiederkommen können. */
const JAHRESLAUF: { id: string; monat: number; tag: number }[] = [
	{ id: 'sternsingen', monat: 1, tag: 5 },
	{ id: 'lager-1', monat: 7, tag: 18 },
	{ id: 'rallye', monat: 9, tag: 26 },
	{ id: 'tierpark', monat: 10, tag: 10 },
	{ id: 'herbstwerkstatt', monat: 10, tag: 24 },
	{ id: 'martinsfest', monat: 11, tag: 11 }
];

const zwei = (n: number) => String(n).padStart(2, '0');

/** Kleiner, fester Zufall: gleiche Daten bei jedem Start. */
function zufall(saat: number) {
	let s = saat >>> 0;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 2 ** 32;
	};
}

/**
 * Je Jungscharjahr (ab Herbst `vonJahr`) bis `stichtag` `jeJahr` Abzeichen
 * aus dem Jahreslauf, mit leicht verschobenem Tag.
 */
function verlauf(
	vonJahr: number,
	jeJahr: number,
	saat: number,
	stichtag = '2026-12-10'
): VergebenesAbzeichen[] {
	const r = zufall(saat);
	const liste: VergebenesAbzeichen[] = [];
	for (let jahr = vonJahr; ; jahr++) {
		let neuImJahr = 0;
		for (const t of [...JAHRESLAUF].sort(() => r() - 0.5)) {
			if (neuImJahr >= jeJahr) break;
			const kalenderjahr = t.monat >= 9 ? jahr : jahr + 1;
			const datum = `${kalenderjahr}-${zwei(t.monat)}-${zwei(Math.min(28, t.tag + Math.floor(r() * 3)))}`;
			if (datum > stichtag) continue;
			liste.push({ id: t.id, datum });
			neuImJahr++;
		}
		if (`${jahr + 1}-09-01` > stichtag) break;
	}
	return liste.sort((a, b) => a.datum.localeCompare(b.datum));
}

/** Sehr viele: täglich mehrere, über Jahrzehnte (unrealistisch, nur zum Testen). */
function extrem(anzahl: number): VergebenesAbzeichen[] {
	const r = zufall(99);
	const start = Date.UTC(1999, 8, 1);
	const ende = Date.UTC(2026, 11, 10);
	return Array.from({ length: anzahl }, (_, i) => ({
		id: JAHRESLAUF[Math.floor(r() * JAHRESLAUF.length)].id,
		datum: new Date(start + Math.floor(((ende - start) * i) / anzahl)).toISOString().slice(0, 10)
	}));
}

type Roh = {
	id: string;
	vorname: string;
	geburtsdatum: string;
	gruppe: 'wichtel' | 'fuechse' | 'adler';
	seit: string;
	abzeichen: VergebenesAbzeichen[];
};

const roh: Roh[] = [
	{
		id: 'k-valentina',
		vorname: 'Valentina',
		geburtsdatum: '2019-08-30',
		gruppe: 'wichtel',
		seit: '2026-09-19',
		abzeichen: []
	},
	{
		id: 'k-theo-s',
		vorname: 'Theo',
		geburtsdatum: '2018-06-12',
		gruppe: 'wichtel',
		seit: '2025-10-11',
		abzeichen: [
			{ id: 'martinsfest', datum: '2025-11-11' },
			{ id: 'lager-1', datum: '2026-07-18' },
			{ id: 'rallye', datum: '2026-09-26' }
		]
	},
	{
		id: 'k-marlene',
		vorname: 'Marlene',
		geburtsdatum: '2016-03-21',
		gruppe: 'fuechse',
		seit: '2023-09-16',
		abzeichen: verlauf(2023, 4, 11)
	},
	{
		id: 'k-jakob-s',
		vorname: 'Jakob',
		geburtsdatum: '2017-01-09',
		gruppe: 'fuechse',
		seit: '2024-09-21',
		abzeichen: verlauf(2024, 5, 23)
	},
	{
		id: 'k-hanna-s',
		vorname: 'Hanna',
		geburtsdatum: '2015-05-02',
		gruppe: 'adler',
		seit: '2021-09-18',
		abzeichen: verlauf(2021, 6, 37)
	},
	{
		id: 'k-leonie',
		vorname: 'Leonie',
		geburtsdatum: '2014-02-14',
		gruppe: 'adler',
		seit: '2019-09-14',
		// Sehr aktiv: alles aus dem Jahreslauf, dazu Wiederholungen im Jahr.
		abzeichen: [...verlauf(2019, 6, 41), ...verlauf(2019, 6, 43), ...verlauf(2020, 5, 47)].sort(
			(a, b) => a.datum.localeCompare(b.datum)
		)
	},
	{
		id: 'k-moritz-s',
		vorname: 'Moritz',
		geburtsdatum: '2013-10-03',
		gruppe: 'adler',
		seit: '1999-09-01',
		abzeichen: extrem(10_000)
	},
	{
		id: 'k-florian',
		vorname: 'Florian',
		geburtsdatum: '2013-04-27',
		gruppe: 'adler',
		seit: '2014-09-20',
		abzeichen: verlauf(2014, 1, 53)
	},
	{
		id: 'k-mila',
		vorname: 'Mila',
		geburtsdatum: '2019-12-01',
		gruppe: 'wichtel',
		seit: '2026-10-03',
		abzeichen: [{ id: 'martinsfest', datum: '2026-11-11' }]
	}
];

export const testfamilieKinder: Kind[] = roh.map((k) => ({
	id: k.id,
	vorname: k.vorname,
	nachname: 'Steinbauer',
	geburtsdatum: k.geburtsdatum,
	gruppen: [k.gruppe],
	status: 'aktiv',
	erlaubnisse: {},
	abholung: [],
	notfall: { kontakte: [], allergene: [] },
	vorschlaege: [],
	eltern: [TESTFAMILIE_ID],
	einwilligung: {}
}));

export const testfamilieAbzeichen: Record<string, VergebenesAbzeichen[]> = Object.fromEntries(
	roh.map((k) => [k.id, k.abzeichen])
);

export const testfamilieSeit: Record<string, string> = Object.fromEntries(
	roh.map((k) => [k.id, k.seit])
);

export const testfamilieKonto: Konto = {
	id: TESTFAMILIE_ID,
	name: 'Familie Steinbauer',
	art: 'eltern'
};

/**
 * Legt Konto, Kinder, Abzeichen und Beitrittsdaten an, falls noch nicht
 * geschehen (einmal je Sitzung bzw. nach dem Zurücksetzen).
 */
export function testfamilieEinsetzen(ziel: {
	konten: Konto[];
	kinder: Kind[];
	abzeichen: Record<string, VergebenesAbzeichen[]>;
	seit: Record<string, string>;
}): void {
	if (ziel.konten.some((k) => k.id === TESTFAMILIE_ID)) return;
	ziel.konten.push({ ...testfamilieKonto });
	ziel.kinder.push(...structuredClone(testfamilieKinder));
	for (const [id, liste] of Object.entries(testfamilieAbzeichen))
		ziel.abzeichen[id] = structuredClone(liste);
	Object.assign(ziel.seit, testfamilieSeit);
}
