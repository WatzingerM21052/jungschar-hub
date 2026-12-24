import { describe, expect, it } from 'vitest';
import { landInSaison, saisonAm, saisonFarbe } from './saison.ts';

describe('Jahreszeit eines Tages', () => {
	it.each([
		['2026-02-28', 'winter'],
		['2028-02-29', 'winter'],
		['2026-03-01', 'fruehling'],
		['2026-05-31', 'fruehling'],
		['2026-06-01', 'sommer'],
		['2026-09-14', 'sommer'],
		['2026-09-15', 'herbst'],
		['2026-11-30', 'herbst'],
		['2026-12-01', 'winter'],
		['2026-12-31', 'winter']
	])('%s ist %s', (tag, saison) => expect(saisonAm(tag)).toBe(saison));
});

describe('Farben der Jahreszeit', () => {
	it('lassen den Sommer und alles, was nicht grün ist, in Ruhe', () => {
		expect(saisonFarbe('#7db582', 'sommer')).toBe('#7db582');
		for (const saison of ['fruehling', 'herbst', 'winter'] as const)
			expect(saisonFarbe('#b8312f', saison)).toBe('#b8312f');
	});

	it('machen Wiesen im Winter fast weiß', () => {
		const hell = saisonFarbe('#aed09d', 'winter');
		expect(parseInt(hell.slice(1, 3), 16)).toBeGreaterThan(210);
	});

	it('färben Kulissen um, ohne einen Schlüssel zu verlieren', () => {
		const land = { baum: '#5f9a6a', dach: '#b5573f', wand: '#f6ecd6' };
		expect(landInSaison(land, 'sommer')).toBe(land);
		const winter = landInSaison(land, 'winter');
		expect(Object.keys(winter)).toEqual(Object.keys(land));
		expect(winter.wand).toBe(land.wand);
		expect(winter.dach).not.toBe(land.dach);
	});
});
