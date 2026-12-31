import { beforeEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { meineSchnellwege } from '#lib/demo/schnellwege.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { schnellAnSetzen, schnellWahlSetzen } from '#lib/darstellung/schnellzugriffe.svelte.ts';
import Schnellzugriffe from './Schnellzugriffe.svelte';

beforeEach(() => {
	demoZuruecksetzen();
	schnellAnSetzen(false);
	schnellWahlSetzen('leitung', []);
	anmelden('admin');
	demo.rolle = 'leitung';
});

it('ist am Anfang aus; einschalten, tauschen, übernehmen', async () => {
	render(Schnellzugriffe);
	await expect.element(page.getByRole('switch')).not.toBeChecked();
	await expect.element(page.getByRole('button', { name: 'Auswählen' })).not.toBeInTheDocument();
	await page.getByRole('switch').click();
	await page.getByRole('button', { name: 'Auswählen' }).click();

	const knopf = (name: string) => page.getByRole('button', { name, exact: true });
	await expect.element(knopf('Spiele')).toHaveAttribute('aria-disabled', 'true');
	await knopf('Verwaltung').click();
	await knopf('Spiele').click();
	await expect.element(knopf('Spiele')).toHaveAttribute('aria-pressed', 'true');
	await knopf('Übernehmen').click();
	expect(meineSchnellwege('leitung').map((w) => w.id)).toEqual([
		'gruppen',
		'dienstplan',
		'anmeldungen',
		'spiele'
	]);
});

it('ohne Auswahl bleibt der Dialog offen, „Standard“ holt die vier zurück', async () => {
	schnellAnSetzen(true);
	schnellWahlSetzen('leitung', ['spiele']);
	render(Schnellzugriffe);
	await page.getByRole('button', { name: 'Auswählen' }).click();
	await page.getByRole('button', { name: 'Spiele', exact: true }).click();
	await page.getByRole('button', { name: 'Übernehmen' }).click();
	await expect.element(page.getByText('Wähl mindestens einen aus.')).toBeVisible();
	await page.getByRole('button', { name: 'Standard' }).click();
	await expect.element(page.getByText(/Vier sind gewählt/)).toBeVisible();
});
