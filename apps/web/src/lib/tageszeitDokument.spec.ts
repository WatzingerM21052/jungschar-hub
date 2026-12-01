import { describe, expect, it, vi } from 'vitest';
import { tageszeitAmDokument } from './tageszeitDokument.ts';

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
});
