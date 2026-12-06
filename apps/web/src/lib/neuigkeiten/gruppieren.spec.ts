import { describe, expect, it } from 'vitest';
import { gruppiert, monatTitel, stempel, wochenTitel } from './gruppieren';

describe('Neuigkeiten gruppieren', () => {
	it('Monat ohne Jahr im laufenden Jahr, sonst mit', () => {
		expect(monatTitel('2026-12-03T18:20', '2026-12-06')).toBe('Dezember');
		expect(monatTitel('2025-11-28T10:00', '2026-01-04')).toBe('November 2025');
	});

	it('Stempel: Wochentag und Tag', () => {
		expect(stempel('2026-12-03T18:20')).toEqual({ tag: 'DO', zahl: 3 });
		expect(stempel('2026-12-06')).toEqual({ tag: 'SO', zahl: 6 });
	});

	it('Woche: diese, letzte, sonst Monat (Woche beginnt am Montag)', () => {
		// 6.12.2026 ist ein Sonntag: Montag 30.11. gehört noch zu dieser Woche.
		expect(wochenTitel('2026-11-30T08:00', '2026-12-06')).toBe('Diese Woche');
		expect(wochenTitel('2026-11-29T08:00', '2026-12-06')).toBe('Letzte Woche');
		expect(wochenTitel('2026-11-23T08:00', '2026-12-06')).toBe('Letzte Woche');
		expect(wochenTitel('2026-11-22T08:00', '2026-12-06')).toBe('November');
	});

	it('fasst nur Nachbarn zusammen', () => {
		expect(gruppiert(['a1', 'a2', 'b1', 'a3'], (x) => x[0])).toEqual([
			{ titel: 'a', eintraege: ['a1', 'a2'] },
			{ titel: 'b', eintraege: ['b1'] },
			{ titel: 'a', eintraege: ['a3'] }
		]);
	});
});
