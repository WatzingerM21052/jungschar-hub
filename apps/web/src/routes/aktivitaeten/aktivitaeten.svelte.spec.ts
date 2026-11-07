import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoStichtag } from '#lib/demo/termine.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { tagPlus } from '#lib/leitung.ts';
import { meineMinis } from '#lib/demo/familie.svelte.ts';
import Seite from './+page.svelte';

// Der Dienstplan liegt relativ zum Stichtag, damit der Test nicht am echten Datum hängt.
const heute = demoStichtag(tagSchluessel(new Date()));

describe('Aktivitäten (Rework P2)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('zwei getrennte Karten mit Links zu Aktionen und Minis', async () => {
		anmelden('eltern');
		await render(Seite);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Aktivitäten');
		await expect
			.element(page.getByRole('link', { name: /^Aktionen/ }))
			.toHaveAttribute('href', expect.stringMatching(/\/aktionen$/));
		await expect
			.element(page.getByRole('link', { name: /^Minis/ }))
			.toHaveAttribute('href', expect.stringMatching(/\/minis$/));
	});

	it('Minis-Vorschau zeigt den nächsten eigenen Dienst, sonst „Kein Dienst eingeteilt“', async () => {
		anmelden('eltern');
		const mini = meineMinis()[0];
		demo.dienstplan = [
			{
				id: 'g1',
				start: `${tagPlus(heute, 2)}T09:30`,
				titel: 'Sonntagsmesse',
				dienste: [{ rolle: 'Leuchter', mini }]
			}
		];
		await render(Seite);
		await expect.element(page.getByText(/Nächster Dienst/)).toBeVisible();
		demo.dienstplan = [];
		await expect.element(page.getByText('Kein Dienst eingeteilt')).toBeVisible();
	});

	it('Eltern sehen keine Leitungs-Links', async () => {
		anmelden('eltern');
		await render(Seite);
		expect(page.getByRole('link', { name: 'Anmeldungen & Küche' }).elements()).toHaveLength(0);
		expect(page.getByRole('link', { name: 'Plan führen' }).elements()).toHaveLength(0);
	});

	it('GL Katrin: Anmeldungen & Küche ja, Plan führen nein', async () => {
		anmelden('leitung');
		await render(Seite);
		await expect.element(page.getByRole('link', { name: 'Anmeldungen & Küche' })).toBeVisible();
		expect(page.getByRole('link', { name: 'Plan führen' }).elements()).toHaveLength(0);
	});

	it('Markus (nur Minis): Plan führen ja, Anmeldungen & Küche nein', async () => {
		anmelden('minis');
		await render(Seite);
		await expect.element(page.getByRole('link', { name: 'Plan führen' })).toBeVisible();
		expect(page.getByRole('link', { name: 'Anmeldungen & Küche' }).elements()).toHaveLength(0);
	});

	it('Theresa (Verantwortliche): beide Leitungs-Links', async () => {
		anmelden('verantwortlich');
		await render(Seite);
		await expect.element(page.getByRole('link', { name: 'Anmeldungen & Küche' })).toBeVisible();
		await expect.element(page.getByRole('link', { name: 'Plan führen' })).toBeVisible();
	});
});
