import { describe, expect, it } from 'vitest';
import type { Kind, Verwaltungsgruppe, Wechselanfrage } from './modell';
import {
	AUFLOESUNG_ANDERE_GRUPPEN,
	aufloesungFolgen,
	codeAusEingabe,
	gueltigBis,
	gruppeEingabeFehler,
	istGueltig,
	istJahreswechselZeit,
	jahreswechselVorschlaege,
	nichtZugeordnet,
	wechselUeberfaellig
} from './gruppen';

const gruppen: Verwaltungsgruppe[] = [
	{ id: 'fuechse', name: 'Füchse', alterVon: 8, alterBis: 10, leitung: [] },
	{ id: 'adler', name: 'Adler', alterVon: 11, alterBis: 13, leitung: [] },
	{ id: 'wichtel', name: 'Wichtel', alterVon: 6, alterBis: 7, leitung: [] }
];

const kind = (eingabe: Partial<Kind> & { id: string }): Kind => ({
	vorname: eingabe.id,
	nachname: 'Test',
	gruppen: ['fuechse'],
	status: 'aktiv',
	erlaubnisse: {},
	abholung: [],
	notfall: { kontakte: [], allergene: [] },
	vorschlaege: [],
	eltern: [],
	einwilligung: {},
	...eingabe
});

describe('codeAusEingabe', () => {
	it('ein pur eingegebener Code bleibt (nur getrimmt, groß geschrieben)', () => {
		expect(codeAusEingabe(' fue-7k2q ')).toBe('FUE-7K2Q');
	});

	it('der ganze Einladungs-Link (mit Basis-Pfad): nur das letzte Segment', () => {
		expect(codeAusEingabe('https://jungschar-hub.example/app/einladung/FUE-7K2Q')).toBe('FUE-7K2Q');
	});

	it('Link mit Schrägstrich am Ende', () => {
		expect(codeAusEingabe('https://jungschar-hub.example/einladung/FUE-7K2Q/')).toBe('FUE-7K2Q');
	});

	it('Link mit Query/Hash danach', () => {
		expect(codeAusEingabe('https://jungschar-hub.example/einladung/FUE-7K2Q?x=1')).toBe('FUE-7K2Q');
		expect(codeAusEingabe('https://jungschar-hub.example/einladung/FUE-7K2Q#oben')).toBe(
			'FUE-7K2Q'
		);
	});

	it('leere Eingabe bleibt leer', () => {
		expect(codeAusEingabe('   ')).toBe('');
	});
});

describe('Gültigkeit von Codes/Links', () => {
	it('istGueltig: gültig von erstellt bis einschließlich +13 Tage', () => {
		expect(istGueltig('2026-10-01', '2026-10-14')).toBe(true);
		expect(istGueltig('2026-10-01', '2026-10-15')).toBe(false);
	});

	it('istGueltig: noch nicht gültig vor dem Erstellungstag', () => {
		expect(istGueltig('2026-10-01', '2026-09-30')).toBe(false);
	});

	it('gueltigBis: erstellt + 13 Tage', () => {
		expect(gueltigBis('2026-10-01')).toBe('2026-10-14');
	});
});

describe('istJahreswechselZeit', () => {
	it('September und Oktober sind Jahreswechsel-Zeit', () => {
		expect(istJahreswechselZeit('2026-09-01')).toBe(true);
		expect(istJahreswechselZeit('2026-10-31')).toBe(true);
	});

	it('sonst nicht', () => {
		expect(istJahreswechselZeit('2026-11-01')).toBe(false);
		expect(istJahreswechselZeit('2026-08-31')).toBe(false);
	});
});

describe('jahreswechselVorschlaege', () => {
	it('schlägt ein zu altes Kind mit passender Zielgruppe vor', () => {
		// 2026-10-18 minus 11 Jahre: am Stichtag genau 11.
		const elf = kind({ id: 'k-elf', geburtsdatum: '2015-05-20' });
		const vorschlaege = jahreswechselVorschlaege([elf], gruppen, 'fuechse', '2026-10-18');
		expect(vorschlaege).toHaveLength(1);
		expect(vorschlaege[0].alter).toBe(11);
		expect(vorschlaege[0].ziel?.id).toBe('adler');
	});

	it('schlägt ein genau passendes Kind nicht vor', () => {
		const zehn = kind({ id: 'k-zehn', geburtsdatum: '2016-05-20' });
		expect(jahreswechselVorschlaege([zehn], gruppen, 'fuechse', '2026-10-18')).toHaveLength(0);
	});

	it('ohne passende Zielgruppe gibt es kein ziel, das Kind erscheint trotzdem', () => {
		const ohneZiel: Verwaltungsgruppe[] = [
			{ id: 'fuechse', name: 'Füchse', alterVon: 8, alterBis: 10, leitung: [] }
		];
		const elf = kind({ id: 'k-elf', geburtsdatum: '2015-05-20' });
		const vorschlaege = jahreswechselVorschlaege([elf], ohneZiel, 'fuechse', '2026-10-18');
		expect(vorschlaege).toHaveLength(1);
		expect(vorschlaege[0].ziel).toBeUndefined();
	});

	it('ein Kind ohne Geburtsdatum wird nie vorgeschlagen', () => {
		const ohneDatum = kind({ id: 'k-ohne' });
		expect(jahreswechselVorschlaege([ohneDatum], gruppen, 'fuechse', '2026-10-18')).toHaveLength(0);
	});

	it('auch ein leeres Datum vom Server zählt als „ohne Geburtsdatum“', () => {
		for (const leer of [null, ''])
			expect(
				jahreswechselVorschlaege(
					[{ ...kind({ id: 'k' }), geburtsdatum: leer as unknown as undefined }],
					gruppen,
					'fuechse',
					'2026-10-18'
				)
			).toHaveLength(0);
	});

	it('gesperrte Kinder werden nie vorgeschlagen', () => {
		const gesperrt = kind({
			id: 'k-gesperrt',
			geburtsdatum: '2015-05-20',
			status: 'gesperrt'
		});
		expect(jahreswechselVorschlaege([gesperrt], gruppen, 'fuechse', '2026-10-18')).toHaveLength(0);
	});

	it('Kinder einer anderen Gruppe bleiben außen vor', () => {
		const anderswo = kind({
			id: 'k-anderswo',
			geburtsdatum: '2015-05-20',
			gruppen: ['wichtel']
		});
		expect(jahreswechselVorschlaege([anderswo], gruppen, 'fuechse', '2026-10-18')).toHaveLength(0);
	});

	it('schlägt nie eine Gruppe vor, in der das Kind schon ist, auch keine andere eigene', () => {
		// In Füchsen (zu alt) und schon zusätzlich in Adler (würde sonst passen).
		const schonDrin = kind({
			id: 'k-schon-drin',
			geburtsdatum: '2015-05-20',
			gruppen: ['fuechse', 'adler']
		});
		const vorschlaege = jahreswechselVorschlaege([schonDrin], gruppen, 'fuechse', '2026-10-18');
		expect(vorschlaege).toHaveLength(1);
		expect(vorschlaege[0].ziel).toBeUndefined();
	});
});

describe('nichtZugeordnet', () => {
	it('liefert nur aktive Kinder ohne Gruppe', () => {
		const ohneGruppe = kind({ id: 'k-ohne-gruppe', gruppen: [] });
		const mitGruppe = kind({ id: 'k-mit-gruppe', gruppen: ['fuechse'] });
		const gesperrtOhneGruppe = kind({ id: 'k-gesperrt', gruppen: [], status: 'gesperrt' });
		expect(nichtZugeordnet([ohneGruppe, mitGruppe, gesperrtOhneGruppe])).toEqual([ohneGruppe]);
	});
});

describe('wechselUeberfaellig', () => {
	const anfrage: Wechselanfrage = {
		id: 'x-1',
		kindId: 'k-1',
		vonGruppe: 'wichtel',
		nachGruppe: 'fuechse',
		vonId: 'p-1',
		vonName: 'Test',
		datum: '2026-10-01'
	};

	it('ist nach 13 Tagen noch nicht überfällig', () => {
		expect(wechselUeberfaellig(anfrage, '2026-10-14')).toBe(false);
	});

	it('ist am 14. Tag überfällig', () => {
		expect(wechselUeberfaellig(anfrage, '2026-10-15')).toBe(true);
	});

	it('bleibt danach überfällig', () => {
		expect(wechselUeberfaellig(anfrage, '2026-10-18')).toBe(true);
	});
});

describe('gruppeEingabeFehler', () => {
	const gut = { name: 'Adler', symbol: '🦅', alterVon: 11, alterBis: 13 };

	it('gültige Eingabe ergibt keine Fehler', () => {
		expect(gruppeEingabeFehler(gut)).toEqual({});
		expect(gruppeEingabeFehler({ ...gut, symbol: undefined })).toEqual({});
	});

	it('Name: Pflicht und höchstens 30 Zeichen', () => {
		expect(gruppeEingabeFehler({ ...gut, name: '  ' })).toHaveProperty('name');
		expect(gruppeEingabeFehler({ ...gut, name: 'x'.repeat(31) })).toHaveProperty('name');
		expect(gruppeEingabeFehler({ ...gut, name: 'x'.repeat(30) })).toEqual({});
	});

	it('Symbol: höchstens 4 Zeichen, ein Emoji zählt als eins', () => {
		expect(gruppeEingabeFehler({ ...gut, symbol: '🦅🦊🐻🦉' })).toEqual({});
		expect(gruppeEingabeFehler({ ...gut, symbol: 'xxxxx' })).toHaveProperty('symbol');
	});

	it('Alter: ganze Zahlen, 0 bis 18, von nicht größer als bis', () => {
		expect(gruppeEingabeFehler({ ...gut, alterVon: null })).toHaveProperty('alter');
		expect(gruppeEingabeFehler({ ...gut, alterVon: 10.5 })).toHaveProperty('alter');
		expect(gruppeEingabeFehler({ ...gut, alterVon: -1 })).toHaveProperty('alter');
		expect(gruppeEingabeFehler({ ...gut, alterBis: 19 })).toHaveProperty('alter');
		expect(gruppeEingabeFehler({ ...gut, alterVon: 14 })).toHaveProperty('alter');
		expect(gruppeEingabeFehler({ ...gut, alterVon: 0, alterBis: 18 })).toEqual({});
	});
});

describe('aufloesungFolgen', () => {
	it('verschieben mit Ziel nennt die Zielgruppe, Einzahl und Mehrzahl', () => {
		expect(aufloesungFolgen('verschieben', 1, 'Adler')).toBe(
			'Das Kind wechselt zu Adler. Die Leitung der neuen Gruppe nimmt es an.'
		);
		expect(aufloesungFolgen('verschieben', 3, 'Adler')).toBe(
			'Die 3 Kinder wechseln zu Adler. Die Leitung der neuen Gruppe nimmt sie an.'
		);
	});
	it('verschieben ohne Ziel (Auswahl im Dialog) nennt nur die Annahme', () => {
		expect(aufloesungFolgen('verschieben', 2)).toBe('Die Leitung der neuen Gruppe nimmt sie an.');
	});
	it('herausnehmen und nicht mehr dabei', () => {
		expect(aufloesungFolgen('herausnehmen', 2)).toBe(
			'Die 2 Kinder stehen dann bei den Verantwortlichen unter ‚Nicht zugeordnet‘.'
		);
		expect(aufloesungFolgen('herausnehmen', 0)).toBe('Alle bleiben in ihrer anderen Gruppe.');
		expect(aufloesungFolgen('nicht-mehr-dabei', 1)).toBe(
			'Das Kind wird gesperrt, und es entsteht je Kind eine Löschanfrage.'
		);
	});
	it('der Satz zu Kindern in mehreren Gruppen ist für beide Dialoge gleich', () => {
		expect(AUFLOESUNG_ANDERE_GRUPPEN).toBe(
			'Kinder, die auch in einer anderen Gruppe sind, bleiben dort.'
		);
	});
});
