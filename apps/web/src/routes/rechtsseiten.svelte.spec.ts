import type { Component } from 'svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { RECHT, rechtOffen, rechtStuecke } from '#lib/recht.ts';
import Datenschutz from './datenschutz/+page.svelte';
import Impressum from './impressum/+page.svelte';
import Nutzungsbedingungen from './nutzungsbedingungen/+page.svelte';

/*
 * Rechtsseiten (Design-Runde 13.12.): drei klar getrennte Seiten, vier Formen,
 * Mustertext mit markierten offenen Stellen.
 */
afterEach(() => designsZuruecksetzen());

function zeigen(Seite: Component) {
	for (const alt of document.querySelectorAll('main')) alt.remove();
	render(Seite, { target: document.body.appendChild(document.createElement('main')) });
}

const SEITEN = [
	['impressum', 'Impressum', Impressum],
	['datenschutz', 'Datenschutz', Datenschutz],
	['nutzungsbedingungen', 'Nutzungsbedingungen', Nutzungsbedingungen]
] as const;

describe('Markierungen im Mustertext', () => {
	it('zerlegt Text in Stücke und erkennt „fehlt“ und „prüfen“', () => {
		expect(rechtStuecke('A [[fehlt: Adresse]] B [[prüfen]]')).toEqual([
			{ text: 'A ' },
			{ art: 'fehlt', text: 'Adresse' },
			{ text: ' B ' },
			{ art: 'pruefen', text: '' }
		]);
	});

	it('jede Seite hat offene Stellen, jeder Abschnitt einen Kurzsatz und Inhalt', () => {
		for (const [seite] of SEITEN) {
			expect(rechtOffen(seite).length).toBeGreaterThan(0);
			for (const a of RECHT[seite].abschnitte) {
				expect(a.kurz.length).toBeGreaterThan(5);
				expect(Boolean(a.absaetze || a.liste || a.punkte || a.danach)).toBe(true);
			}
		}
	});
});

describe('Rechtsseiten', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		designsZuruecksetzen();
		anmelden('eltern');
	});

	for (const [seite, titel, Seite] of SEITEN)
		it(`/${seite}: eigener Titel, Umschalter mit aria-current, alle Abschnitte als h2`, async () => {
			zeigen(Seite);
			await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent(titel);
			const nav = page.getByRole('navigation', { name: 'Rechtliches' });
			await expect
				.element(nav.getByRole('link', { name: new RegExp(`^${titel}`) }))
				.toHaveAttribute('aria-current', 'page');
			expect(nav.getByRole('link').elements()).toHaveLength(3);
			for (const a of RECHT[seite].abschnitte)
				await expect
					.element(page.getByRole('heading', { level: 2, name: a.titel, exact: true }))
					.toBeInTheDocument();
		});

	it('Standard „Dokument“: mitlaufendes Inhaltsverzeichnis, Klappwahl am Handy, Stand und Drucken', async () => {
		zeigen(Datenschutz);
		// Je nach Breite ist nur eins von beiden sichtbar, darum im DOM prüfen.
		const nav = document.querySelector('main nav[aria-label="Inhalt"]');
		expect(nav?.querySelectorAll('a')).toHaveLength(RECHT.datenschutz.abschnitte.length);
		const klapp = document.querySelector('main details.klapp') as HTMLDetailsElement;
		expect(klapp.querySelectorAll('a')).toHaveLength(RECHT.datenschutz.abschnitte.length);
		expect(klapp.open).toBe(false);
		await expect.element(page.getByRole('button', { name: 'Drucken' })).toBeVisible();
		await expect.element(page.getByText(/^Stand:/)).toBeVisible();
	});

	it('„Kurz & ausführlich“: eine Liste, kein zweites Inhaltsverzeichnis, Sprung klappt auf', async () => {
		designSetzen('recht', 'kurz');
		zeigen(Impressum);
		const details = [...document.querySelectorAll('main details')] as HTMLDetailsElement[];
		expect(details.map((d) => d.id)).toEqual(RECHT.impressum.abschnitte.map((a) => a.id));
		expect(document.querySelector('main nav[aria-label="Inhalt"]')).toBeNull();
		expect(details.every((d) => !d.open)).toBe(true);
		location.hash = '#kontakt';
		window.dispatchEvent(new HashChangeEvent('hashchange'));
		await expect.poll(() => details.find((d) => d.id === 'kontakt')?.open).toBe(true);
		history.replaceState(null, '', location.pathname);
	});

	for (const form of ['aktenblatt', 'schaukasten', 'schlicht'] as const)
		it(`Form „${form}“ zeigt alle Abschnitte und den Hinweis`, async () => {
			designSetzen('recht', form);
			zeigen(Nutzungsbedingungen);
			await expect
				.element(page.getByText(/Mustertext: So sieht die Seite im Echtbetrieb aus/))
				.toBeVisible();
			for (const a of RECHT.nutzungsbedingungen.abschnitte)
				await expect
					.element(page.getByRole('heading', { level: 2, name: a.titel, exact: true }))
					.toBeInTheDocument();
		});
});
