import { describe, expect, it } from 'vitest';
import { wochenDatum } from './wochenDatum';

describe('wochenDatum (Wochenband und Messbuch)', () => {
	it('Woche über zwei Monate', () => {
		expect(wochenDatum('2026-11-29', '2026-12-05')).toEqual({
			monat: 'NOV / DEZ',
			tage: '29.–5.',
			lang: '29. November – 5. Dezember'
		});
	});
	it('Woche in einem Monat', () => {
		expect(wochenDatum('2026-12-06', '2026-12-12')).toEqual({
			monat: 'DEZEMBER',
			tage: '6.–12.',
			lang: '6. – 12. Dezember'
		});
	});
	it('Jahreswechsel', () => {
		expect(wochenDatum('2026-12-27', '2027-01-02').monat).toBe('DEZ / JÄN');
	});
});
