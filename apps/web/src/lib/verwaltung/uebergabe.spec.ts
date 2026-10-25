import { describe, expect, it } from 'vitest';
import type { Uebergabeantrag } from './modell';
import {
	benachrichtigungen,
	entwurfVerfallen,
	offenerAntrag,
	paarGesperrtBis,
	vollzugAm,
	vollzugFaellig
} from './uebergabe';

const antrag = (teil: Partial<Uebergabeantrag> = {}): Uebergabeantrag => ({
	id: 'u-1',
	zielId: 'p-veronika',
	vonId: 'p-theresa',
	vonName: 'Theresa',
	gestellt: '2026-10-13',
	status: 'entwurf',
	...teil
});

const laufend = (bestaetigt = '2026-10-14') =>
	antrag({
		status: 'laeuft',
		bestaetigt,
		bestaetigtVonId: 'p-veronika',
		bestaetigtVonName: 'Veronika'
	});

describe('entwurfVerfallen', () => {
	it('einen Tag vor +7 noch nicht, genau am Tag +7 schon', () => {
		expect(entwurfVerfallen(antrag(), '2026-10-19')).toBe(false);
		expect(entwurfVerfallen(antrag(), '2026-10-20')).toBe(true);
	});

	it('nur Entwürfe verfallen so, ein laufender Antrag nicht', () => {
		expect(entwurfVerfallen(laufend(), '2026-12-01')).toBe(false);
	});

	it('über einen Monatswechsel', () => {
		expect(entwurfVerfallen(antrag({ gestellt: '2026-10-28' }), '2026-11-03')).toBe(false);
		expect(entwurfVerfallen(antrag({ gestellt: '2026-10-28' }), '2026-11-04')).toBe(true);
	});
});

describe('vollzugAm / vollzugFaellig', () => {
	it('Vollzug ist bestaetigt + 14 Tage', () => {
		expect(vollzugAm(laufend('2026-10-14'))).toBe('2026-10-28');
	});

	it('ohne Bestätigung gibt es keinen Vollzugstag', () => {
		expect(vollzugAm(antrag())).toBe('');
		expect(vollzugFaellig(antrag(), '2026-12-01')).toBe(false);
	});

	it('einen Tag vor +14 nicht fällig, genau am Tag +14 fällig', () => {
		expect(vollzugFaellig(laufend('2026-10-14'), '2026-10-27')).toBe(false);
		expect(vollzugFaellig(laufend('2026-10-14'), '2026-10-28')).toBe(true);
	});

	it('nur laufende Anträge sind fällig', () => {
		const a = { ...laufend('2026-10-14'), status: 'widersprochen' as const };
		expect(vollzugFaellig(a, '2026-11-30')).toBe(false);
	});
});

describe('benachrichtigungen', () => {
	it('Tag 1, 7 und 13 ab der Bestätigung', () => {
		expect(benachrichtigungen(laufend('2026-10-14'))).toEqual([
			'2026-10-14',
			'2026-10-20',
			'2026-10-26'
		]);
	});

	it('ein Entwurf hat noch keine', () => {
		expect(benachrichtigungen(antrag())).toEqual([]);
	});
});

describe('paarGesperrtBis', () => {
	const widersprochen = (teil: Partial<Uebergabeantrag> = {}) => ({
		...laufend('2026-10-14'),
		status: 'widersprochen' as const,
		erledigt: '2026-10-15',
		...teil
	});

	it('einen Tag vor +90 gesperrt (bis zu diesem Tag), genau am Tag +90 frei', () => {
		// 2026-10-15 + 90 Tage = 2027-01-13; letzter gesperrter Tag 2027-01-12.
		const liste = [widersprochen()];
		expect(paarGesperrtBis(liste, 'p-theresa', 'p-veronika', '2027-01-12')).toBe('2027-01-12');
		expect(paarGesperrtBis(liste, 'p-theresa', 'p-veronika', '2027-01-13')).toBeNull();
	});

	it('gilt in beiden Reihenfolgen des Paars', () => {
		const liste = [widersprochen()];
		expect(paarGesperrtBis(liste, 'p-theresa', 'p-veronika', '2026-10-20')).toBe('2027-01-12');
		expect(paarGesperrtBis(liste, 'p-veronika', 'p-theresa', '2026-10-20')).toBe('2027-01-12');
	});

	it('ein anderes Paar ist nicht gesperrt', () => {
		const liste = [widersprochen()];
		expect(paarGesperrtBis(liste, 'p-theresa', 'p-maria', '2026-10-20')).toBeNull();
		expect(paarGesperrtBis(liste, 'p-maria', 'p-veronika', '2026-10-20')).toBeNull();
	});

	it('eine aufgehobene Sperre zählt nicht', () => {
		const liste = [widersprochen({ sperreAufgehoben: '2026-10-16' })];
		expect(paarGesperrtBis(liste, 'p-theresa', 'p-veronika', '2026-10-20')).toBeNull();
	});

	it('nur widersprochene Anträge sperren', () => {
		for (const status of ['verfallen', 'zurueckgezogen', 'vollzogen', 'laeuft'] as const) {
			const liste = [widersprochen({ status })];
			expect(paarGesperrtBis(liste, 'p-theresa', 'p-veronika', '2026-10-20')).toBeNull();
		}
	});

	it('bei mehreren Sperren zählt die späteste', () => {
		const liste = [
			widersprochen({ id: 'u-1', erledigt: '2026-10-15' }),
			widersprochen({
				id: 'u-2',
				erledigt: '2026-10-20',
				vonId: 'p-veronika',
				bestaetigtVonId: 'p-theresa'
			})
		];
		expect(paarGesperrtBis(liste, 'p-theresa', 'p-veronika', '2026-10-21')).toBe('2027-01-17');
	});
});

describe('offenerAntrag', () => {
	it('Entwurf und laufender Antrag sind offen, erledigte nicht', () => {
		expect(offenerAntrag([])).toBeUndefined();
		expect(offenerAntrag([antrag()])?.id).toBe('u-1');
		expect(offenerAntrag([{ ...laufend(), id: 'u-2' }])?.id).toBe('u-2');
		for (const status of ['widersprochen', 'vollzogen', 'verfallen', 'zurueckgezogen'] as const) {
			expect(offenerAntrag([antrag({ status })])).toBeUndefined();
		}
	});
});
