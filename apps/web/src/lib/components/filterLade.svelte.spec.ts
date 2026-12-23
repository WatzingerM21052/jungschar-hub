import { page } from 'vitest/browser';
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { FILTER_SCHLUESSEL, filterZuSetzen } from '#lib/darstellung/filterwahl.svelte.ts';
import Rituale from '../../routes/rituale/+page.svelte';

describe('Filter am Handy zugeklappt (23.12.)', () => {
	afterEach(async () => {
		filterZuSetzen(false);
		await page.viewport(414, 896);
	});

	it('Handy: startet zu, klappt auf und zeigt die Zahl der aktiven Filter', async () => {
		await page.viewport(390, 800);
		render(Rituale);
		const knopf = page.getByRole('button', { name: /^Filter/ }).first();
		await expect.element(knopf).toHaveAttribute('aria-expanded', 'false');
		await expect.element(page.getByLabelText('Alter')).not.toBeVisible();
		await knopf.click();
		await expect.element(knopf).toHaveAttribute('aria-expanded', 'true');
		await page.getByLabelText('Alter').fill('8');
		await expect.element(page.getByRole('button', { name: 'Filter 1 aktiv' })).toBeVisible();
		// Zuklappen behält den Filter, die Zahl bleibt sichtbar.
		await knopf.click();
		await expect.element(page.getByLabelText('Alter')).not.toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Filter 1 aktiv' })).toBeVisible();
	});

	it('PC: Filter stehen offen da, kein Knopf', async () => {
		await page.viewport(1200, 800);
		const { container } = await render(Rituale);
		await expect.element(page.getByLabelText('Alter')).toBeVisible();
		expect(container.querySelector<HTMLElement>('.filter-knopf')!.offsetParent).toBeNull();
	});

	it('PC mit Einstellung: klappt wie am Handy, die Wahl bleibt am Gerät', async () => {
		await page.viewport(1200, 800);
		filterZuSetzen(true);
		expect(localStorage.getItem(FILTER_SCHLUESSEL)).toBe('1');
		render(Rituale);
		await expect.element(page.getByLabelText('Alter')).not.toBeVisible();
		await page.getByRole('button', { name: 'Filter', exact: true }).click();
		await expect.element(page.getByLabelText('Alter')).toBeVisible();
	});
});
