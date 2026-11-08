import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

const ueberschriften = () =>
	page
		.getByRole('heading', { level: 2 })
		.elements()
		.map((e) => e.textContent?.trim());

describe('Menüseite (Rework P2)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Eltern: Kategorien, Titel „Menü“, Kontowechsel und Ausloggen im letzten Block', async () => {
		anmelden('eltern');
		await render(Seite);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Menü');
		expect(ueberschriften()).toEqual(['Mein Bereich', 'Entdecken', 'Konto & Hilfe']);
		await expect.element(page.getByRole('link', { name: /Meine Kinder/ })).toBeVisible();
		// Der Name steht auch im Kontowechsel (Radio); geprüft wird die Anzeige „Eingeloggt als“.
		await expect
			.element(
				page
					.getByRole('paragraph')
					.filter({ hasText: 'Eingeloggt als' })
					.filter({ hasText: 'Familie Berger' })
			)
			.toBeVisible();
		await expect.element(page.getByRole('button', { name: /Ausloggen/ })).toBeVisible();
	});

	it('GL Katrin: Organisation ohne Minis-Plan und Verwaltung, Mein Bereich wegen Elternkonto', async () => {
		anmelden('leitung');
		await render(Seite);
		expect(ueberschriften()).toEqual([
			'Mein Bereich',
			'Entdecken',
			'Organisation',
			'Konto & Hilfe'
		]);
		await expect.element(page.getByRole('link', { name: /Anmeldungen & Küche/ })).toBeVisible();
		expect(page.getByRole('link', { name: /Verwaltung/ }).elements()).toHaveLength(0);
		expect(page.getByRole('link', { name: /Minis-Dienstplan/ }).elements()).toHaveLength(0);
	});

	it('Markus (nur Minis): Organisation nur mit dem Minis-Plan', async () => {
		anmelden('minis');
		await render(Seite);
		await expect.element(page.getByRole('link', { name: /Minis-Dienstplan/ })).toBeVisible();
		expect(page.getByRole('link', { name: /^Gruppe/ }).elements()).toHaveLength(0);
	});

	it('Jugend: keine Organisation, auch wenn intern noch p-katrin als Person steht', async () => {
		anmelden('jugend');
		await render(Seite);
		expect(ueberschriften()).not.toContain('Organisation');
	});

	it('Sarah (GL mit Minis): Organisation mit Gruppe, Planen, Minis-Plan, Anmeldungen & Küche', async () => {
		anmelden('leitungWichtel');
		await render(Seite);
		const org = page.getByRole('region', { name: 'Organisation' });
		await expect.element(org).toBeVisible();
		expect(
			org
				.getByRole('listitem')
				.getByRole('link')
				.elements()
				.map((e) => e.querySelector('strong')?.textContent?.trim())
		).toEqual(['Gruppe', 'Planen', 'Minis-Dienstplan', 'Anmeldungen & Küche']);
	});

	it('Admin: Organisation mit allen fünf Werkzeugen', async () => {
		anmelden('admin');
		await render(Seite);
		const org = page.getByRole('region', { name: 'Organisation' });
		await expect.element(org.getByRole('link', { name: /^Verwaltung/ })).toBeVisible();
		expect(org.getByRole('listitem').getByRole('link').elements()).toHaveLength(5);
	});

	it('Kategorietitel führen zur Übersicht, außer Konto & Hilfe und Kategorien mit einem Punkt (Rework P3)', async () => {
		anmelden('admin');
		await render(Seite);
		for (const [titel, pfad] of [
			['Entdecken', /\/entdecken$/],
			['Organisation', /\/organisation$/]
		] as const)
			await expect
				.element(page.getByRole('heading', { level: 2, name: titel }).getByRole('link'))
				.toHaveAttribute('href', expect.stringMatching(pfad));
		expect(
			page.getByRole('heading', { level: 2, name: 'Konto & Hilfe' }).getByRole('link').elements()
		).toHaveLength(0);
		// Die Region behält ihren Namen (aria-labelledby auf die Überschrift).
		await expect.element(page.getByRole('region', { name: 'Entdecken' })).toBeVisible();
	});

	it('Jugend: „Mein Bereich“ mit nur „Meine Daten“ bleibt ohne Link', async () => {
		anmelden('jugend');
		await render(Seite);
		expect(
			page.getByRole('heading', { level: 2, name: 'Mein Bereich' }).getByRole('link').elements()
		).toHaveLength(0);
		await expect
			.element(page.getByRole('heading', { level: 2, name: 'Entdecken' }).getByRole('link'))
			.toBeVisible();
	});
});
