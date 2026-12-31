import { beforeEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { neuheitenStandLesen } from '#lib/neuInDerApp.svelte.ts';
import NeuInDerApp from './NeuInDerApp.svelte';

function zeigen(gesehen?: string) {
	anmelden('eltern');
	if (gesehen) localStorage.setItem('jh.neu-gesehen', gesehen);
	neuheitenStandLesen();
	render(NeuInDerApp);
}
const hinweis = () => page.getByRole('button', { name: 'Ansehen' });
beforeEach(() => localStorage.removeItem('jh.neu-gesehen'));

it('beim ersten Start kommt kein Hinweis', async () => {
	zeigen();
	expect(localStorage.getItem('jh.neu-gesehen')).toMatch(/^\d{4}-/);
	await expect.element(hinweis()).not.toBeInTheDocument();
});
it('nach einem Update einmal ansehen, dann ist Ruhe', async () => {
	zeigen('2026-12-01');
	await hinweis().click();
	await expect.element(page.getByRole('heading', { name: 'Neu in der App' })).toBeVisible();
	await expect.element(page.getByText('Suche auf jeder Seite')).toBeVisible();
	await page.getByRole('button', { name: 'Alles klar' }).click();
	await expect.element(hinweis()).not.toBeInTheDocument();
	expect(localStorage.getItem('jh.neu-gesehen')! > '2026-12-01').toBe(true);
});
it('Ausblenden genügt auch', async () => {
	zeigen('2026-12-01');
	await page.getByRole('button', { name: 'Ausblenden' }).click();
	await expect.element(hinweis()).not.toBeInTheDocument();
});
