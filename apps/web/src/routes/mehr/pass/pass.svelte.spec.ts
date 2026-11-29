import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import {
	PASS_SCHLUESSEL,
	passAnsichtSetzen,
	passAnsichtZuruecksetzen
} from '#lib/pass/ansicht.svelte.ts';
import Seite from './+page.svelte';

/*
 * Abenteuer-Pass (Entwurfsrunde 30.11.): Geschwister über einen Umschalter,
 * Wanderkarte als Standard, Pass-Heft als Alternative.
 */
async function zeigen() {
	anmelden('eltern');
	render(Seite, {} as never);
	await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible();
}

describe('Abenteuer-Pass-Seite', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		passAnsichtZuruecksetzen();
	});

	it('zeigt ein Kind auf einmal und wechselt über den Umschalter', async () => {
		await zeigen();
		await expect.element(page.getByRole('heading', { name: 'Lenas Abenteuer-Pass' })).toBeVisible();
		expect(page.getByRole('heading', { name: /Jonas/ }).elements()).toHaveLength(0);
		await page
			.getByRole('group', { name: 'Pass von' })
			.getByRole('button', { name: 'Jonas' })
			.click();
		await expect
			.element(page.getByRole('heading', { name: 'Jonas’ Abenteuer-Pass' }))
			.toBeVisible();
		expect(page.getByRole('heading', { name: /Lenas/ }).elements()).toHaveLength(0);
	});

	it('Wanderkarte: Wegweiser mit Jahr, vier Jahreszeiten, Heute und Abzeichen-Suche', async () => {
		await zeigen();
		const wegweiser = page.getByRole('navigation', { name: /Wegweiser/ });
		await expect.element(wegweiser.getByRole('combobox', { name: 'Jahr' })).toBeVisible();
		// Am PC Knöpfe, am Handy eine Auswahl (User 30.11.); beide kennen dieselben Jahreszeiten.
		const knoepfe = [...document.querySelectorAll('.leiste .jahreszeiten button')];
		expect(knoepfe.map((b) => b.textContent?.trim())).toEqual([
			'Winter',
			'Frühling',
			'Sommer',
			'Herbst'
		]);
		const wahl = [...document.querySelectorAll('.leiste .jz-wahl option')];
		expect(wahl.map((o) => o.textContent?.trim())).toEqual([
			'Winter',
			'Frühling',
			'Sommer',
			'Herbst',
			'Heute'
		]);
		expect(document.querySelector('.leiste .heute')?.textContent?.trim()).toBe('Heute');
		// Keine Ansichtswahl auf der Seite (nur in den Einstellungen).
		expect(page.getByRole('button', { name: 'Pass-Heft' }).elements()).toHaveLength(0);
		await wegweiser.getByRole('combobox', { name: 'Abzeichen finden' }).selectOptions('lager-1');
		await expect.element(page.getByText('Zum ersten Mal auf Lager')).toBeVisible();
		expect(document.body.textContent).not.toMatch(/\d+ Abzeichen/);
	});

	it('Antippen eines Abzeichens öffnet die Sprechblase', async () => {
		await zeigen();
		const lager = page.getByRole('button', { name: '1. Lager' });
		await lager.click();
		await expect.element(page.getByText('Zum ersten Mal auf Lager')).toBeVisible();
		expect(lager.element().getAttribute('aria-expanded')).toBe('true');
	});

	it('Pass-Heft, wenn es in den Einstellungen gewählt ist', async () => {
		passAnsichtSetzen('heft');
		await zeigen();
		await expect.element(page.getByText('noch frei')).toBeVisible();
		expect(document.querySelector('.wanderkarte')).toBeNull();
		expect(localStorage.getItem(PASS_SCHLUESSEL)).toBe('heft');
	});
});
