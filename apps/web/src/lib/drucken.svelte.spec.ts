import { afterEach, describe, expect, it } from 'vitest';
import { druck, druckHell } from './drucken.svelte.ts';
import { tageszeitAmDokument } from './tageszeitDokument.ts';

describe('druckHell', () => {
	const el = document.documentElement;
	afterEach(() => {
		delete el.dataset.modus;
		delete el.dataset.tageszeit;
	});

	it('druckt hell und stellt danach Modus und Tageszeit wieder her', async () => {
		el.dataset.modus = 'dunkel';
		const uhrEnde = tageszeitAmDokument();
		const ende = druckHell();
		expect(el.dataset.tageszeit).toBe('nacht');
		window.dispatchEvent(new Event('beforeprint'));
		// Der Beobachter der Tageszeit meldet sich erst danach und darf nichts zurückdrehen.
		await new Promise((f) => setTimeout(f, 20));
		expect(el.dataset.modus).toBeUndefined();
		expect(el.dataset.tageszeit).toBe('vormittag');
		expect(druck.an).toBe(true);
		window.dispatchEvent(new Event('afterprint'));
		expect(el.dataset.modus).toBe('dunkel');
		expect(el.dataset.tageszeit).toBe('nacht');
		expect(el.dataset.druck).toBeUndefined();
		expect(druck.an).toBe(false);
		ende();
		uhrEnde();
	});
});
