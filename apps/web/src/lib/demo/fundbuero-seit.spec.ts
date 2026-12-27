import { describe, expect, it } from 'vitest';
import { liegtSeit } from './fundbuero';

describe('liegtSeit', () => {
	it('sagt in Worten, wie lange ein Fundstück schon da ist', () => {
		expect(liegtSeit('2026-11-29', '2026-11-29')).toBe('seit heute');
		expect(liegtSeit('2026-11-28', '2026-11-29')).toBe('seit gestern');
		expect(liegtSeit('2026-11-24', '2026-11-29')).toBe('seit 5 Tagen');
		expect(liegtSeit('2026-11-16', '2026-11-29')).toBe('seit 13 Tagen');
		expect(liegtSeit('2026-11-15', '2026-11-29')).toBe('seit 2 Wochen');
		expect(liegtSeit('2026-10-09', '2026-11-29')).toBe('seit 7 Wochen');
		expect(liegtSeit('2025-11-30', '2026-11-29')).toBe('seit 52 Wochen');
		expect(liegtSeit('2025-06-01', '2026-11-29')).toBe('seit über einem Jahr');
		expect(liegtSeit('2024-06-01', '2026-11-29')).toBe('seit über 2 Jahren');
	});
	it('über die Zeitumstellung hinweg ganze Tage', () => {
		expect(liegtSeit('2026-10-20', '2026-10-27')).toBe('seit 7 Tagen');
	});
});
