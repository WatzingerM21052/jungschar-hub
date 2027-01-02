import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import {
	KARTENBILDER_SCHLUESSEL,
	kartenbilder,
	kartenbilderSetzen
} from '#lib/darstellung/kartenbilder.svelte.ts';
import Einstellungen from '../../routes/einstellungen/+page.svelte';
import Gruppenstunden from '../../routes/gruppenstunden/+page.svelte';
import Basteln from '../../routes/basteln/+page.svelte';
import Rituale from '../../routes/rituale/+page.svelte';
import Spiele from '../../routes/spiele/+page.svelte';
import Spielgeschichten from '../../routes/spielgeschichten/+page.svelte';

const LISTEN = { Spiele, Rituale, Gruppenstunden, Basteln, Spielgeschichten };

describe('Bilder auf den Karten der Ideenkiste (24.12.)', () => {
	afterEach(() => kartenbilderSetzen(false));

	for (const [name, Seite] of Object.entries(LISTEN))
		it(`${name}: ohne Bild im Standard, mit Bild auf Wunsch`, async () => {
			await render(Seite as typeof Rituale);
			await expect.poll(() => document.querySelectorAll('li.karte').length).toBeGreaterThan(0);
			expect(document.querySelector('li.karte .spielbild')).toBeNull();
			kartenbilderSetzen(true);
			await expect
				.poll(() => document.querySelectorAll('li.karte .spielbild').length)
				.toBe(document.querySelectorAll('li.karte').length);
		});

	it('Schalter in den Einstellungen, gemerkt auf dem Gerät', async () => {
		location.hash = 'listen';
		await render(Einstellungen);
		const schalter = page.getByRole('switch', { name: /Bilder auf den Karten/ });
		await expect.element(schalter).not.toBeChecked();
		await schalter.click();
		expect(kartenbilder()).toBe(true);
		expect(localStorage.getItem(KARTENBILDER_SCHLUESSEL)).toBe('1');
		await schalter.click();
		expect(localStorage.getItem(KARTENBILDER_SCHLUESSEL)).toBeNull();
	});
});
