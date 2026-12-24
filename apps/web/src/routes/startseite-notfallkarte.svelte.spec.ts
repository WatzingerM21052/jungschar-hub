import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Seitenleiste from '#lib/components/Seitenleiste.svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Design-Runde D1: „Notfallkarte von Jonas ausfüllen“ steht ganz vorne in den
 * Aufgaben und ist dringend markiert (Zustandskette 7). Jonas hat in den
 * Startdaten keine Gesundheits-Einwilligung, Lena schon. Seit Rework P6 steht
 * die Liste hinter der Aufgaben-Zeile. Dazu das Zelt-Icon für „Aktionen“ in
 * der Navigation.
 */
const zeile = () => page.getByRole('button', { name: /^Aufgaben:/ });
const liste = () => page.getByRole('dialog', { name: 'Aufgaben' });

describe('Startseite: Notfallkarte-Aufgabe', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Kette 7: Jonas ohne Gesundheits-Einwilligung: Aufgabe ganz vorne, dringend', async () => {
		anmelden('eltern');
		render(Seite, {} as never);
		await expect.element(zeile()).toHaveAccessibleName(/· 1 dringend$/);
		await zeile().click();
		await expect.element(liste().getByRole('link').first()).toBeVisible();
		const erste = liste().getByRole('link').elements()[0];
		expect(erste.textContent).toContain('Notfallkarte von Jonas ausfüllen');
		expect(erste.classList.contains('dringend')).toBe(true);
		expect(erste.getAttribute('href')).toMatch(/\/mehr\/kinder\/k-jonas$/);
		expect(liste().element().textContent).not.toContain('Notfallkarte von Lena ausfüllen');
	});

	it('mit gültiger Einwilligung keine Notfallkarte-Aufgabe und nichts Dringendes', async () => {
		anmelden('eltern');
		demo.kinder.find((k) => k.id === 'k-jonas')!.einwilligung.gesundheit = { am: '2026-09-01' };
		render(Seite, {} as never);
		await expect.element(zeile()).toBeVisible();
		expect(zeile().element().getAttribute('aria-label')).not.toContain('dringend');
		await zeile().click();
		await expect.element(liste()).toBeVisible();
		expect(liste().element().textContent).not.toContain('Notfallkarte von Jonas ausfüllen');
	});
});

describe('Navigation: Zelt-Icon für Aktionen', () => {
	beforeEach(() => demoZuruecksetzen());

	it('„Aktionen“ zeigt das Zelt (Boden, Eingang, Wimpel), nicht mehr das Dreieck mit Mittelstrich', async () => {
		anmelden('eltern');
		render(Seitenleiste);
		await page.getByRole('button', { name: 'Aktivitäten aufklappen' }).click();
		const link = page.getByRole('link', { name: /^Aktionen/ }).first();
		await expect.element(link).toBeInTheDocument();
		const d = link.element().querySelector('svg path')!.getAttribute('d')!;
		expect(d).not.toBe('M3 20L12 4l9 16zM12 4v16');
		expect(d).toMatch(/^M2 20h20/); // Boden über die ganze Breite
		expect(d).toContain('M12 8V3l4 1.5-4 1.5'); // Mast mit Wimpel
	});
});
