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

	it('Wanderkarte: ein langer Weg mit Wegweiser und Suche (User 13.12.)', async () => {
		passAnsichtSetzen('karte');
		await zeigen();
		await expect.element(page.getByRole('heading', { name: 'Lenas Wanderkarte' })).toBeVisible();
		const wege = page.getByRole('navigation', { name: /Wegweiser durch Lenas Jahre/ });
		await expect.element(wege.getByRole('combobox', { name: /Abzeichen suchen/ })).toBeVisible();
		expect(localStorage.getItem(PASS_SCHLUESSEL)).toBe('karte');
		// Das Neueste steht oben, der Anfang unten.
		const oben = (sel: string) => document.querySelector(sel)!.getBoundingClientRect().top;
		expect(oben('.frei')).toBeLessThan(oben('.start-schild'));
		expect(document.body.textContent).not.toMatch(/\d+ Abzeichen/);
	});

	it('Wanderkarte: Antippen eines Abzeichens öffnet den Dialog', async () => {
		passAnsichtSetzen('karte');
		await zeigen();
		await page.getByRole('button', { name: /^Rallye/ }).click();
		await expect.element(page.getByRole('dialog', { name: 'Rallye' })).toBeVisible();
	});

	it('zeigt die in den Einstellungen gewählte Ansicht', async () => {
		const faelle: [Parameters<typeof passAnsichtSetzen>[0], RegExp][] = [
			['tuch', /Lenas Aufnähertuch/],
			['album', /Lenas Erinnerungen/],
			['karte', /Lenas Wanderkarte/],
			['reisepass', /Lenas Reisepass/],
			['sternbild', /Lenas Sternenhimmel/],
			['sternbild-schlicht', /Lenas Sternenhimmel/],
			['rucksack', /Lenas Rucksack/],
			['heft', /Lenas Abenteuer-Pass/]
		];
		for (const [schluessel, titel] of faelle) {
			passAnsichtSetzen(schluessel);
			const r = await zeigen();
			await expect.element(page.getByRole('heading', { name: titel })).toBeVisible();
			r.unmount();
		}
	});

	it('Sternenhimmel: der Seitentitel ist auch am Tag hell (Nachthimmel dahinter)', async () => {
		document.documentElement.dataset.tageszeit = 'vormittag';
		passAnsichtSetzen('sternbild');
		await zeigen();
		const kopf = document.querySelector('.seitenkopf h1')!;
		expect(getComputedStyle(kopf).color).toBe('rgb(255, 255, 255)');
		delete document.documentElement.dataset.tageszeit;
	});

	it('hält den Druckknopf auch vor dem Sternenhimmel lesbar', async () => {
		passAnsichtSetzen('sternbild');
		await zeigen();
		const knopf = page.getByRole('button', { name: 'Drucken' }).first().element();
		const titel = page.getByRole('heading', { level: 1 }).element();
		// Der Titel ist hell auf Nachthimmel, der Knopf hat eine eigene Fläche und normale Schrift.
		expect(getComputedStyle(titel).color).toBe('rgb(255, 255, 255)');
		expect(getComputedStyle(knopf).color).not.toBe('rgb(255, 255, 255)');
	});
});
