import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoStichtag } from '#lib/demo/termine.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { tagPlus, wochenBeginn } from '#lib/minis/dienstwochen.ts';
import Seite from './+page.svelte';

// Die Dienstwoche liegt relativ zum Stichtag, damit der Test nicht am echten Datum hängt.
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

	it('Minis-Vorschau zeigt die nächste Dienstwoche (P9a), sonst „Keine Dienstwoche eingeteilt“', async () => {
		anmelden('eltern');
		// Die Woche nach dem Stichtag: Ihre Gottesdienste haben sicher noch nicht begonnen.
		const beginn = wochenBeginn(tagPlus(heute, 7));
		demo.dienstwochen = [{ id: 'dw', beginn, minis: ['k-jonas'], veroeffentlicht: true }];
		await render(Seite);
		await expect.element(page.getByText(/Nächste Dienstwoche: \d+\.\d+\. – /)).toBeVisible();
		demo.dienstwochen = [];
		await expect.element(page.getByText('Keine Dienstwoche eingeteilt')).toBeVisible();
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
