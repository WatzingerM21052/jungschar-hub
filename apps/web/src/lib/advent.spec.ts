import { describe, expect, it } from 'vitest';
import { adventkalender, JE_JAHR } from './advent';
import * as vorrat from './adventVorrat';
import { adventTag, festgruss } from './festtage';

/* Adventkalender und Festtagsgrüße (Entscheidung 0053): laufen jedes Jahr von selbst. */
describe('Adventkalender', () => {
	it('hat jedes Jahr 24 Türchen, auf allen Geräten dieselben', () => {
		for (let jahr = 2027; jahr < 2047; jahr++) {
			const k = adventkalender(jahr);
			expect(k.map((t) => t.tag)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
			expect(new Set(k.map((t) => t.text)).size).toBe(24);
			expect(adventkalender(jahr)).toEqual(k);
			expect(k[5].text).toContain('Nikolaustag');
			expect(k[23].text).toContain('Heiliger Abend');
		}
	});
	it('wiederholt vier Jahre lang nichts', () => {
		for (let jahr = 2027; jahr < 2035; jahr++) {
			const texte = [0, 1, 2, 3].flatMap((n) => adventkalender(jahr + n).map((t) => t.text));
			expect(new Set(texte).size).toBe(96);
		}
	});
	it('der Vorrat hat ganze Jahrgänge und nichts doppelt', () => {
		for (const [art, n] of Object.entries(JE_JAHR))
			expect(vorrat[art as keyof typeof JE_JAHR], art).toHaveLength(n * 4);
		expect(vorrat.nikolaus).toHaveLength(4);
		expect(vorrat.heiligabend).toHaveLength(4);
	});
	it('zählt nur vom 1. bis 24. Dezember', () => {
		expect(adventTag('2027-12-01')).toBe(1);
		expect(adventTag('2027-12-24')).toBe(24);
		for (const t of ['2027-11-30', '2027-12-25', '2027-01-05']) expect(adventTag(t)).toBeNull();
	});
});

it('Festtagsgrüße rechnen sich selbst aus', () => {
	expect(festgruss('2026-12-25')?.id).toBe('weihnachten-2026');
	expect(festgruss('2027-01-02')?.text).toContain('2027');
	expect(festgruss('2027-03-28')?.id).toBe('ostern-2027');
	expect(festgruss('2028-04-16')?.id).toBe('ostern-2028');
	for (const t of ['2026-12-23', '2026-12-28', '2027-01-07', '2027-03-27', '2027-04-01'])
		expect(festgruss(t), t).toBeNull();
});
