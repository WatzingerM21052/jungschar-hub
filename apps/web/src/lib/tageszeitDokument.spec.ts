import { describe, expect, it, vi } from 'vitest';
import { szenenZeit, tageszeitAmDokument } from './tageszeitDokument.ts';

describe('tageszeitAmDokument', () => {
	it('setzt die Tageszeit sofort und jede Minute neu', () => {
		vi.useFakeTimers();
		const el = { dataset: {} } as HTMLElement;
		let jetzt = new Date(2026, 10, 29, 16, 59);
		const stopp = tageszeitAmDokument(el, () => jetzt);
		expect(el.dataset.tageszeit).toBe('nachmittag');
		jetzt = new Date(2026, 10, 29, 17, 0);
		vi.advanceTimersByTime(60_000);
		expect(el.dataset.tageszeit).toBe('abend');
		stopp();
		jetzt = new Date(2026, 10, 29, 22, 0);
		vi.advanceTimersByTime(60_000);
		expect(el.dataset.tageszeit).toBe('abend');
		vi.useRealTimers();
	});

	it('im Dunkeln ist immer Nacht (Runde 7.12.)', () => {
		vi.useFakeTimers();
		const el = { dataset: { modus: 'dunkel' } } as unknown as HTMLElement;
		const stopp = tageszeitAmDokument(el, () => new Date(2026, 11, 7, 10, 30));
		expect(el.dataset.tageszeit).toBe('nacht');
		stopp();
		vi.useRealTimers();
	});
});

describe('szenenZeit', () => {
	it('Hell folgt der Uhr, Dunkel zeigt die Nacht', () => {
		expect(szenenZeit('vormittag', false)).toBe('vormittag');
		expect(szenenZeit('vormittag', true)).toBe('nacht');
		expect(szenenZeit('abend', true)).toBe('nacht');
	});
});
