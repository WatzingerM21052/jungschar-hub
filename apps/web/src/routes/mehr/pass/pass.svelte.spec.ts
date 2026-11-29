import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { PASS_SCHLUESSEL, passAnsichtZuruecksetzen } from '#lib/pass/ansicht.svelte.ts';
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

	it('Wanderkarte: Jahreszeiten im Wegweiser, Abzeichen öffnet die Sprechblase', async () => {
		await zeigen();
		const wegweiser = page.getByRole('navigation', { name: /Wegweiser/ });
		await expect.element(wegweiser.getByRole('button', { name: 'Winter 2025/26' })).toBeVisible();
		await expect.element(wegweiser.getByRole('button', { name: 'Heute' })).toBeVisible();
		const lager = page.getByRole('button', { name: '1. Lager' });
		await lager.click();
		await expect.element(page.getByText('Zum ersten Mal auf Lager')).toBeVisible();
		expect(lager.element().getAttribute('aria-expanded')).toBe('true');
		expect(document.body.textContent).not.toMatch(/\d+ Abzeichen/);
	});

	it('Pass-Heft als Alternative, gemerkt auf dem Gerät', async () => {
		await zeigen();
		await page.getByRole('button', { name: 'Pass-Heft' }).click();
		await expect.element(page.getByText('noch frei')).toBeVisible();
		expect(document.querySelector('.wanderkarte')).toBeNull();
		expect(localStorage.getItem(PASS_SCHLUESSEL)).toBe('heft');
	});
});
