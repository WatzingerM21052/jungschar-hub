import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Leere Gruppe (Bedienung, 25.12.): Die leere Seite bietet gleich an, was zu
 * tun ist. Nach dem ersten Kind verschwindet sie, der Einladungs-Link für die
 * Eltern muss trotzdem stehen bleiben.
 */
const kinderTeil = async () => {
	render(Seite, {} as never);
	await page.getByRole('radio', { name: /^Kinder/ }).click();
	await expect.element(page.getByText('Noch keine Kinder in der Gruppe')).toBeVisible();
};

describe('Leere Gruppe', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-katrin';
		for (const k of demo.kinder) k.gruppen = k.gruppen.filter((g) => g !== 'fuechse');
	});

	it('erstes Kind anlegen: Der Link für die Eltern bleibt sichtbar', async () => {
		await kinderTeil();
		expect(page.getByRole('button', { name: 'Kind anlegen' }).elements()).toHaveLength(1);
		await page.getByRole('button', { name: 'Kind anlegen' }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByLabelText('Vorname').fill('Ida');
		await dialog.getByLabelText('Nachname').fill('Muster');
		await dialog.getByRole('button', { name: 'Anlegen' }).click();
		await expect.element(page.getByRole('heading', { name: 'Ida ist angelegt' })).toBeVisible();
		await expect.element(page.getByText(/^Schick den Eltern diesen Link/)).toBeVisible();
		expect(page.getByText('Noch keine Kinder in der Gruppe').elements()).toHaveLength(0);
		await expect.element(page.getByRole('button', { name: 'Kind anlegen' })).toBeVisible();
	});

	it('„Eltern einladen“ führt zum Teil „Aufnehmen“', async () => {
		await kinderTeil();
		await page.getByRole('button', { name: 'Eltern einladen' }).click();
		await expect.element(page.getByRole('radio', { name: /^Aufnehmen/ })).toBeChecked();
	});
});
