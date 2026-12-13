import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Abreißkalender: Das Blatt steht ruhig da (User 13.12.: das Umklappen beim
 * Öffnen wirkte komisch und ist weg), reine Deko für Vorleseprogramme.
 */
describe('Startseite: Kalenderblatt', () => {
	it('steht ohne Umklappen und ist vor Vorleseprogrammen versteckt', async () => {
		demoZuruecksetzen();
		anmelden('eltern');
		await render(Seite, {} as never);
		await expect.poll(() => document.querySelector('.blatt')).not.toBeNull();
		expect(document.querySelector('.blatt.umblaettern')).toBeNull();
		expect(document.querySelector('.blatt')?.getAttribute('aria-hidden')).toBe('true');
	});
});
