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
 * Abenteuer-Pass (Entwurfsrunde 30.11., Pass-Rework 12.12.): Geschwister über
 * einen Umschalter, das aufgeklappte Heft als Standard, dazu Wanderkarte,
 * Aufnähertuch und Album.
 */
async function zeigen() {
	anmelden('eltern');
	const r = render(Seite, {} as never);
	await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible();
	return r;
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

	it('Standard ist das Heft; die Ansicht wählt man nur in den Einstellungen', async () => {
		await zeigen();
		await expect.element(page.getByRole('heading', { name: 'Lenas Abenteuer-Pass' })).toBeVisible();
		expect(page.getByRole('group', { name: 'Ansicht des Passes' }).elements()).toHaveLength(0);
		await expect.element(page.getByText('noch frei')).toBeVisible();
		expect(document.querySelector('.wanderkarte')).toBeNull();
		// Filter und Suche sind immer da, auch mit wenigen Abzeichen (User 12.12.).
		const wege = page.getByRole('navigation', { name: /Im Pass von Lenas/ });
		await expect.element(wege.getByRole('combobox', { name: /Abzeichen suchen/ })).toBeVisible();
	});

	it('Wanderkarte: Wegweiser mit Jahr, Jahreszeiten Frühling bis Winter und Abzeichen-Suche', async () => {
		passAnsichtSetzen('karte');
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
		// Suche nach Name oder Datum.
		const suche = wegweiser.getByRole('combobox', { name: /Abzeichen suchen/ });
		await suche.fill('juli');
		await page.getByRole('option', { name: /1\. Lager · 18\. Juli 2026/ }).click();
		await expect.element(page.getByText('Zum ersten Mal auf Lager')).toBeVisible();
		expect(document.body.textContent).not.toMatch(/\d+ Abzeichen/);
	});

	it('das Neueste steht oben, der Beitritt unten', async () => {
		passAnsichtSetzen('karte');
		await zeigen();
		const namen = [...document.querySelectorAll('.stationen .aufnaeher .name')].map((n) =>
			n.textContent?.replace(/­/g, '').trim()
		);
		expect(namen).toEqual(['Rallye', '1. Lager', 'Sternsingen']);
		const oben = (sel: string) => document.querySelector(sel)!.getBoundingClientRect().top;
		expect(oben('.frei')).toBeLessThan(oben('.start-schild'));
	});

	it('Antippen eines Abzeichens öffnet die Sprechblase', async () => {
		passAnsichtSetzen('karte');
		await zeigen();
		const lager = page.getByRole('button', { name: '1. Lager' });
		await lager.click();
		await expect.element(page.getByText('Zum ersten Mal auf Lager')).toBeVisible();
		expect(lager.element().getAttribute('aria-expanded')).toBe('true');
	});

	it('Wanderkarte, wenn sie gespeichert ist', async () => {
		passAnsichtSetzen('karte');
		await zeigen();
		await expect.element(page.getByRole('navigation', { name: /Wegweiser/ })).toBeVisible();
		expect(localStorage.getItem(PASS_SCHLUESSEL)).toBe('karte');
	});

	it('zeigt die in den Einstellungen gewählte Ansicht', async () => {
		const faelle: [Parameters<typeof passAnsichtSetzen>[0], RegExp][] = [
			['tuch', /Lenas Aufnähertuch/],
			['album', /Lenas Erinnerungen/],
			['heft', /Lenas Abenteuer-Pass/]
		];
		for (const [schluessel, titel] of faelle) {
			passAnsichtSetzen(schluessel);
			const r = await zeigen();
			await expect.element(page.getByRole('heading', { name: titel })).toBeVisible();
			r.unmount();
		}
	});
});
