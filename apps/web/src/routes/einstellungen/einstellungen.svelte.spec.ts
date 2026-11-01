import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Einstellungen from './+page.svelte';

/* Design-Runde D2: Fotos sind nur noch im Stammblatt geregelt, hier steht der Weg dorthin. */
describe('Einstellungen ohne Foto-Schalter (Spez. D2 §3)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('je Kind ein Link „Fotos von … im Stammblatt“, keine Foto-Schalter mehr', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		render(Einstellungen);
		const lena = page.getByRole('link', { name: 'Fotos von Lena im Stammblatt' });
		await expect
			.element(lena)
			.toHaveAttribute('href', expect.stringMatching(/\/mehr\/kinder\/k-lena#fotos$/));
		await expect
			.element(page.getByRole('link', { name: 'Fotos von Jonas im Stammblatt' }))
			.toBeVisible();
		expect(page.getByRole('switch').elements()).toHaveLength(2); // Push, Erinnerung
		expect(document.body.textContent).not.toContain('Darf fotografiert werden');
	});
});
