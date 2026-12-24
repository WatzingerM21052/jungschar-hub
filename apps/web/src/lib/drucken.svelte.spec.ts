import { afterEach, describe, expect, it } from 'vitest';
import { druck, druckBeobachten } from './drucken.svelte.ts';

describe('druckBeobachten', () => {
	const el = document.documentElement;
	afterEach(() => delete el.dataset.modus);

	it('meldet den Druck und lässt Modus und Tageszeit am Bildschirm in Ruhe', () => {
		el.dataset.modus = 'dunkel';
		const ende = druckBeobachten();
		const vorher = { ...el.dataset };
		window.dispatchEvent(new Event('beforeprint'));
		expect(druck.an).toBe(true);
		expect({ ...el.dataset }).toEqual(vorher);
		window.dispatchEvent(new Event('afterprint'));
		expect(druck.an).toBe(false);
		ende();
	});
});
