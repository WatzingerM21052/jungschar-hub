import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import {
	KIRCHENZEIT_SCHLUESSEL,
	THEME_SCHLUESSEL,
	kirchenzeitAm,
	theme,
	themeAmDokument,
	themeAnwenden,
	themeSetzen,
	themeZuruecksetzen
} from '#lib/darstellung/themes.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Einstellungen from '../../../routes/einstellungen/+page.svelte';

/*
 * Themes-Editor (6.12.): Einstellungen → Aussehen öffnet den Dialog
 * „Themes“, die Wahl gilt sofort und bleibt auf dem Gerät. Wald ist der
 * Standard und braucht keinen Eintrag im Speicher.
 */
describe('Themes-Editor', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		themeZuruecksetzen();
		demo.rolle = 'eltern';
	});
	afterEach(() => themeZuruecksetzen());

	it('öffnet sich aus den Einstellungen und wählt sofort', async () => {
		location.hash = 'aussehen';
		render(Einstellungen);
		await expect.element(page.getByText('12 Themes zur Wahl', { exact: false })).toBeVisible();
		await page.getByRole('button', { name: 'Theme wählen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Themes' });
		await expect.element(dialog).toBeVisible();
		const liste = dialog.getByRole('radiogroup', { name: 'Themes' });
		await expect.element(liste.getByRole('radio', { name: /^Wald Petrol/ })).toBeChecked();
		await expect.element(dialog.getByRole('button', { name: 'Zurück zu Wald' })).toBeDisabled();

		await liste.getByText('Sonnenwiese', { exact: true }).click();
		expect(theme()).toBe('wiese');
		expect(localStorage.getItem(THEME_SCHLUESSEL)).toBe('wiese');
		await expect.element(dialog.getByRole('heading', { name: 'Sonnenwiese' })).toBeVisible();

		await dialog.getByRole('button', { name: 'Zurück zu Wald' }).click();
		expect(theme()).toBe('wald');
		expect(localStorage.getItem(THEME_SCHLUESSEL)).toBeNull();

		await dialog.getByRole('button', { name: 'Fertig' }).click();
		await expect.element(dialog).not.toBeInTheDocument();
	});

	it('die Karte zeigt das gewählte Theme', async () => {
		themeSetzen('alm');
		location.hash = 'aussehen';
		render(Einstellungen);
		await expect.element(page.getByText(/Enzianblau und Bergkamm\. 12 Themes/)).toBeVisible();
		expect(document.querySelector('.theme-bild [data-theme]')?.getAttribute('data-theme')).toBe(
			'alm'
		);
	});
});

describe('Themes am Dokument', () => {
	afterEach(() => themeZuruecksetzen());

	it('setzt data-theme und wechselt mit der Wahl', () => {
		const el = document.createElement('div');
		themeAnwenden('klar', el);
		expect(el.dataset.theme).toBe('klar');
		themeAnwenden('hofkirchen', el);
		expect(el.dataset.theme).toBe('hofkirchen');
	});

	it('Kirchenzeit am <html> und für den nächsten Start gespeichert', () => {
		const el = document.createElement('div');
		const aufraeumen = themeAmDokument(el, () => new Date(2026, 11, 6, 10));
		expect(el.dataset.kirchenzeit).toBe('advent');
		expect(localStorage.getItem(KIRCHENZEIT_SCHLUESSEL)).toBe('advent');
		aufraeumen();
	});

	it.each([
		[new Date(2026, 11, 25), 'weihnachten'],
		[new Date(2027, 2, 1), 'fastenzeit'],
		[new Date(2027, 3, 4), 'ostern'],
		[new Date(2027, 4, 16), 'pfingsten'],
		[new Date(2027, 6, 12), 'jahreskreis']
	])('%s liegt in der Zeit %s', (tag, zeit) => {
		expect(kirchenzeitAm(tag)).toBe(zeit);
	});

	it('Unbekanntes aus dem Speicher wird ignoriert', () => {
		themeSetzen('gibts-nicht' as never);
		expect(theme()).toBe('wald');
	});
});
