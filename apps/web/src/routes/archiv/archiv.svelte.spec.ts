import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/* Designs der Archivseite (User 6.12.): Reiter, Aktenschrank, Kacheln. */
describe('Archiv: Designs', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		designsZuruecksetzen();
		anmelden('eltern');
	});
	afterEach(() => designsZuruecksetzen());

	it('Reiter (Standard): Umschalter mit allen Bereichen', async () => {
		await render(Seite);
		await expect.element(page.getByRole('radio', { name: 'Termine' })).toBeChecked();
	});

	for (const form of ['schrank', 'kacheln'] as const) {
		it(`${form}: Bereich wählen zeigt dessen Archiv, gedrückt markiert`, async () => {
			designSetzen('archiv', form);
			await render(Seite);
			const gruppe = page.getByRole('group', { name: 'Bereich des Archivs' });
			const termine = gruppe.getByRole('button', { name: /^Termine/ });
			await expect.element(termine).toHaveAttribute('aria-pressed', 'true');
			const fund = gruppe.getByRole('button', { name: /^Fundbüro/ });
			await fund.click();
			await expect.element(fund).toHaveAttribute('aria-pressed', 'true');
			await expect.element(termine).toHaveAttribute('aria-pressed', 'false');
			expect(page.getByRole('radio', { name: 'Termine' }).elements()).toHaveLength(0);
		});
	}
});
