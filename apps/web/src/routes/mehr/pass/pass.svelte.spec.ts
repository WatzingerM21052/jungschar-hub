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

	it('Wanderkarte: Wegweiser mit Jahr, Jahreszeiten Frühling bis Winter und Abzeichen-Suche', async () => {
		await zeigen();
		const wegweiser = page.getByRole('navigation', { name: /Wegweiser/ });
		await expect.element(wegweiser.getByRole('combobox', { name: 'Jahr' })).toBeVisible();
		// Am PC Knöpfe, am Handy eine Auswahl (User 30.11.); beide in derselben Reihenfolge.
		const knoepfe = [...document.querySelectorAll('.leiste .jahreszeiten button')];
		expect(knoepfe.map((b) => b.textContent?.trim())).toEqual([
			'Frühling',
			'Sommer',
			'Herbst',
			'Winter'
		]);
		const wahl = [...document.querySelectorAll('.leiste .jz-wahl option')];
		expect(wahl.map((o) => o.textContent?.trim())).toEqual([
			'Frühling',
			'Sommer',
			'Herbst',
			'Winter'
		]);
		// Kein „Heute“ mehr: das Neueste steht ohnehin oben.
		expect(document.querySelector('.leiste')?.textContent).not.toContain('Heute');
		// Struktur-Audit 30.11. (Nr. 4): Die Ansicht wählt man hier, nicht in den Einstellungen.
		const ansicht = page.getByRole('group', { name: 'Ansicht des Passes' });
		await expect
			.element(ansicht.getByRole('button', { name: 'Wanderkarte' }))
			.toHaveAttribute('aria-pressed', 'true');
		// Suche nach Name oder Datum.
		const suche = wegweiser.getByRole('combobox', { name: /Abzeichen suchen/ });
		await suche.fill('juli');
		await page.getByRole('option', { name: /1\. Lager · 18\. Juli 2026/ }).click();
		await expect.element(page.getByText('Zum ersten Mal auf Lager')).toBeVisible();
		expect(document.body.textContent).not.toMatch(/\d+ Abzeichen/);
	});

	it('das Neueste steht oben, der Beitritt unten', async () => {
		await zeigen();
		const namen = [...document.querySelectorAll('.stationen .aufnaeher .name')].map((n) =>
			n.textContent?.replace(/­/g, '').trim()
		);
		expect(namen).toEqual(['Rallye', '1. Lager', 'Sternsingen']);
		const oben = (sel: string) => document.querySelector(sel)!.getBoundingClientRect().top;
		expect(oben('.frei')).toBeLessThan(oben('.start-schild'));
	});

	it('Antippen eines Abzeichens öffnet die Sprechblase', async () => {
		await zeigen();
		const lager = page.getByRole('button', { name: '1. Lager' });
		await lager.click();
		await expect.element(page.getByText('Zum ersten Mal auf Lager')).toBeVisible();
		expect(lager.element().getAttribute('aria-expanded')).toBe('true');
	});

	it('Pass-Heft, wenn es gespeichert ist', async () => {
		passAnsichtSetzen('heft');
		await zeigen();
		await expect.element(page.getByText('noch frei')).toBeVisible();
		expect(document.querySelector('.wanderkarte')).toBeNull();
		expect(localStorage.getItem(PASS_SCHLUESSEL)).toBe('heft');
	});

	it('Umschalter wechselt zwischen Wanderkarte und Pass-Heft und merkt sich die Wahl', async () => {
		await zeigen();
		const ansicht = page.getByRole('group', { name: 'Ansicht des Passes' });
		await ansicht.getByRole('button', { name: 'Pass-Heft' }).click();
		await expect.element(page.getByText('noch frei')).toBeVisible();
		expect(localStorage.getItem(PASS_SCHLUESSEL)).toBe('heft');
		await ansicht.getByRole('button', { name: 'Wanderkarte' }).click();
		await expect
			.element(ansicht.getByRole('button', { name: 'Wanderkarte' }))
			.toHaveAttribute('aria-pressed', 'true');
		expect(localStorage.getItem(PASS_SCHLUESSEL)).toBe('karte');
	});
});
