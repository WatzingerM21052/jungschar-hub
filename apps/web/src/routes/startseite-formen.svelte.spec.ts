import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Wählbare Formen von „Als Nächstes“ (Entwurf 6.12.): Karte (Standard),
 * Wochenband, Kalenderblatt, Fahrplan. Jonas hat in den Startdaten keine
 * Notfallkarte, die Aufgabe steht in jeder Form direkt da und ist dringend.
 * Tests laufen schmal (Handy): das Band zeigt eine Woche und blättert.
 */
const notfall = () => page.getByRole('link', { name: /Notfallkarte von Jonas ausfüllen/ });

describe('Startseite: Formen von „Als Nächstes“', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		designsZuruecksetzen();
		anmelden('eltern');
	});
	afterEach(() => designsZuruecksetzen());

	it('Karte (Standard): die gewohnte Karte, keine neue Form', async () => {
		render(Seite, {} as never);
		const container = document.body;
		await expect.element(page.getByRole('button', { name: /^Aufgaben:/ })).toBeVisible();
		expect(container.querySelector('.naechstes')).not.toBeNull();
		expect(container.querySelector('.band, .blatt-raster, .fahrplan')).toBeNull();
	});

	it('Wochenband: sieben Tage am Handy, blättert zur nächsten Woche', async () => {
		designSetzen('startseite', 'wochenband');
		render(Seite, {} as never);
		const container = document.body;
		await expect.element(page.getByText('Diese Woche', { exact: true })).toBeVisible();
		expect(container.querySelectorAll('.tage > .tag')).toHaveLength(7);
		const ersterTag = container.querySelector('.tage > .tag')!.getAttribute('aria-label');
		expect(ersterTag).toContain('heute');
		await page.getByRole('button', { name: 'Nächste Woche' }).click();
		await expect.element(page.getByText('Nächste Woche', { exact: true })).toBeVisible();
		expect(container.querySelector('.tage > .tag')!.getAttribute('aria-label')).not.toContain(
			'heute'
		);
		await expect.element(notfall()).toHaveClass(/dringend/);
	});

	it('Kalenderblatt: Abreißkalender mit Countdown, Aufgaben auf dem Zettel', async () => {
		designSetzen('startseite', 'kalenderblatt');
		render(Seite, {} as never);
		const container = document.body;
		await expect.element(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
		expect(container.querySelector('.abreiss-tag')?.textContent).toMatch(/^\d{1,2}$/);
		expect(container.querySelector('.countdown')?.textContent).toMatch(
			/heute|morgen|noch \d+ Tage/
		);
		await expect.element(notfall()).toHaveClass(/dringend/);
		expect(notfall().element().closest('.zettel')).not.toBeNull();
	});

	it('Fahrplan: das Dringende steht ganz oben auf der Linie, dann die Termine', async () => {
		designSetzen('startseite', 'fahrplan');
		render(Seite, {} as never);
		const container = document.body;
		await expect.element(notfall()).toBeVisible();
		const halte = [...container.querySelectorAll('.linie > .halt')];
		expect(halte.length).toBeGreaterThan(1);
		expect(halte[0].classList.contains('halt-aufgabe')).toBe(true);
		expect(halte[0].querySelector('.wann')?.textContent).toContain('heute');
		expect(container.querySelectorAll('.linie .halt.haupt')).toHaveLength(1);
	});
});
