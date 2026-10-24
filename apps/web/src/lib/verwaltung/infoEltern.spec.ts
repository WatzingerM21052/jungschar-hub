import { describe, expect, it } from 'vitest';
import { ANMERKUNG_MAX, anmerkungFehler, infoKopplungErlaubt, infoSichtFuer } from './infoEltern';
import type { Kind } from './modell';

const basisKind = (teil: Partial<Kind> = {}): Kind => ({
	id: 'k-test',
	vorname: 'Test',
	nachname: 'Kind',
	gruppen: ['minis'],
	status: 'aktiv',
	erlaubnisse: {},
	abholung: [],
	notfall: { kontakte: [], allergene: [] },
	vorschlaege: [],
	eltern: [],
	einwilligung: {},
	...teil
});

describe('infoKopplungErlaubt', () => {
	it('volljährig mit eigenem Konto: erlaubt', () => {
		const kind = basisKind({ selbst: 'k-test', geburtsdatum: '2000-01-01' });
		expect(infoKopplungErlaubt(kind, '2026-10-18')).toBe(true);
	});

	it('minderjährig mit eigenem Konto: nicht erlaubt', () => {
		const kind = basisKind({ selbst: 'k-test', geburtsdatum: '2012-01-01' });
		expect(infoKopplungErlaubt(kind, '2026-10-18')).toBe(false);
	});

	it('ohne eigenes Konto: nicht erlaubt, auch wenn volljährig', () => {
		const kind = basisKind({ geburtsdatum: '2000-01-01' });
		expect(infoKopplungErlaubt(kind, '2026-10-18')).toBe(false);
	});
});

describe('anmerkungFehler', () => {
	it('leer (auch nur Leerzeichen): Fehlermeldung', () => {
		expect(anmerkungFehler('')).toBe('Bitte schreib eine Anmerkung.');
		expect(anmerkungFehler('   ')).toBe('Bitte schreib eine Anmerkung.');
	});

	it(`länger als ${ANMERKUNG_MAX} Zeichen: Fehlermeldung`, () => {
		expect(anmerkungFehler('a'.repeat(ANMERKUNG_MAX + 1))).toBe('Höchstens 200 Zeichen.');
	});

	it(`genau ${ANMERKUNG_MAX} Zeichen: gültig`, () => {
		expect(anmerkungFehler('a'.repeat(ANMERKUNG_MAX))).toBeUndefined();
	});

	it('normaler Text: gültig', () => {
		expect(anmerkungFehler('Bitte an Sonnencreme denken.')).toBeUndefined();
	});
});

describe('infoSichtFuer', () => {
	it('findet die Kopplung dieses Kontos', () => {
		const kopplung = {
			kontoId: 'k-familie-test',
			seit: '2026-09-01',
			sicht: { pass: true, notfallkarte: false },
			anmerkenErlaubt: true
		};
		const kind = basisKind({ infoEltern: [kopplung] });
		expect(infoSichtFuer(kind, 'k-familie-test')).toEqual(kopplung);
	});

	it('kein Treffer: undefined', () => {
		expect(infoSichtFuer(basisKind(), 'k-familie-test')).toBeUndefined();
	});
});
