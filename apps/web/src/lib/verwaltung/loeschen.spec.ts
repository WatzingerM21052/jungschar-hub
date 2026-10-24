import { describe, expect, it } from 'vitest';
import type { Loeschanfrage, Papierkorbeintrag } from './modell';
import {
	BEGRUENDUNG_MAX,
	BEGRUENDUNG_MIN,
	LOESCHANTRAG_ERINNERN_TAGE,
	PAPIERKORB_TAGE,
	begruendungFehler,
	loeschFrist,
	loeschanfrageUeberfaellig,
	monatePlus,
	papierkorbAbgelaufen,
	papierkorbRestTage
} from './loeschen';

describe('Konstanten', () => {
	it('die Fristen stehen fest', () => {
		expect(PAPIERKORB_TAGE).toBe(30);
		expect(LOESCHANTRAG_ERINNERN_TAGE).toBe(14);
		expect(BEGRUENDUNG_MIN).toBe(10);
		expect(BEGRUENDUNG_MAX).toBe(300);
	});
});

const eintrag = (geloeschtAm: string): Papierkorbeintrag => ({
	id: 'pk-1',
	art: 'kind',
	geloeschtAm,
	vonId: 'p-katrin',
	vonName: 'Katrin',
	kinder: [],
	gesehenVon: []
});

describe('papierkorbAbgelaufen', () => {
	it('am Tag 29 noch nicht abgelaufen', () => {
		expect(papierkorbAbgelaufen(eintrag('2026-10-01'), '2026-10-30')).toBe(false);
	});

	it('am Tag 30 abgelaufen', () => {
		expect(papierkorbAbgelaufen(eintrag('2026-10-01'), '2026-10-31')).toBe(true);
	});

	it('danach bleibt es abgelaufen', () => {
		expect(papierkorbAbgelaufen(eintrag('2026-10-01'), '2026-12-01')).toBe(true);
	});
});

describe('papierkorbRestTage', () => {
	it('30 am Löschtag selbst', () => {
		expect(papierkorbRestTage(eintrag('2026-10-01'), '2026-10-01')).toBe(30);
	});

	it('1 am letzten Tag (Tag 29 danach)', () => {
		expect(papierkorbRestTage(eintrag('2026-10-01'), '2026-10-30')).toBe(1);
	});
});

const anfrage = (grund: 'nicht-mehr-dabei' | 'eltern', datum: string): Loeschanfrage => ({
	id: 'l-1',
	kindId: 'k-1',
	grund,
	vonId: 'k-familie-x',
	vonName: 'Familie X',
	datum
});

describe('loeschanfrageUeberfaellig', () => {
	it('Eltern-Antrag: Tag 13 noch nicht überfällig', () => {
		expect(loeschanfrageUeberfaellig(anfrage('eltern', '2026-09-20'), '2026-10-03')).toBe(false);
	});

	it('Eltern-Antrag: Tag 14 überfällig', () => {
		expect(loeschanfrageUeberfaellig(anfrage('eltern', '2026-09-20'), '2026-10-04')).toBe(true);
	});

	it('"nicht mehr dabei" wird nie überfällig', () => {
		expect(loeschanfrageUeberfaellig(anfrage('nicht-mehr-dabei', '2026-09-01'), '2026-12-01')).toBe(
			false
		);
	});
});

describe('loeschFrist', () => {
	it('gleicher Tag im Folgemonat', () => {
		expect(loeschFrist(anfrage('eltern', '2026-09-20'))).toBe('2026-10-20');
	});

	it('31.01. -> es gibt keinen 31.02., also der letzte Tag im Februar', () => {
		expect(loeschFrist(anfrage('eltern', '2026-01-31'))).toBe('2026-02-28');
	});

	it('Dezember rollt ins nächste Jahr', () => {
		expect(loeschFrist(anfrage('eltern', '2026-12-15'))).toBe('2027-01-15');
	});
});

describe('monatePlus (Paket 5b Task 4)', () => {
	it('31.01. + 1 Monat -> kein 31.02., also der letzte Tag im Februar (2026, kein Schaltjahr)', () => {
		expect(monatePlus('2026-01-31', 1)).toBe('2026-02-28');
	});

	it('29.02.2028 (Schaltjahr) + 12 Monate -> 2029 ist kein Schaltjahr, letzter Tag im Februar', () => {
		expect(monatePlus('2028-02-29', 12)).toBe('2029-02-28');
	});

	it('15.06. + 3 Monate -> gleicher Tag im September', () => {
		expect(monatePlus('2026-06-15', 3)).toBe('2026-09-15');
	});

	it('loeschFrist bleibt unverändert: entspricht monatePlus(datum, 1)', () => {
		expect(loeschFrist(anfrage('eltern', '2026-09-20'))).toBe(monatePlus('2026-09-20', 1));
		expect(loeschFrist(anfrage('eltern', '2026-01-31'))).toBe(monatePlus('2026-01-31', 1));
		expect(loeschFrist(anfrage('eltern', '2026-12-15'))).toBe(monatePlus('2026-12-15', 1));
	});
});

describe('begruendungFehler', () => {
	it('leer ergibt einen Fehler', () => {
		expect(begruendungFehler('')).toBeDefined();
		expect(begruendungFehler('   ')).toBeDefined();
	});

	it('zu kurz (unter 10 Zeichen) ergibt einen Fehler', () => {
		expect(begruendungFehler('zu kurz')).toBeDefined();
	});

	it('genau 10 Zeichen ist gültig', () => {
		expect(begruendungFehler('1234567890')).toBeUndefined();
	});

	it('zu lang (über 300 Zeichen) ergibt einen Fehler', () => {
		expect(begruendungFehler('x'.repeat(301))).toBeDefined();
	});

	it('genau 300 Zeichen ist gültig', () => {
		expect(begruendungFehler('x'.repeat(300))).toBeUndefined();
	});
});
