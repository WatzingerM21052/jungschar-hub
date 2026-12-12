import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { Component } from 'svelte';
import PassAlbum from './PassAlbum.svelte';
import PassHeft from './PassHeft.svelte';
import PassTuch from './PassTuch.svelte';
import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
import type { PassAbzeichen } from '#lib/pass/blaetter.ts';

/*
 * Pass-Rework 12.12.: Heft (Standard), Aufnähertuch und Album. Ältestes
 * zuerst, je Jungscharjahr eigene Blätter, kein Zähler (Brief §11.4). Jede
 * Größe passt: nur ein Blatt im DOM, Wegweiser ab vier Blättern, Suche
 * springt zum richtigen Blatt.
 */
const abzeichen: PassAbzeichen[] = [
	{ id: 'rallye', titel: 'Rallye', datum: '2026-09-26', wofuer: 'Bei einer Rätselrallye dabei' },
	{
		id: 'sternsingen',
		titel: 'Stern­singen',
		datum: '2026-01-05',
		wofuer: 'Beim Sternsingen dabei'
	},
	{ id: 'lager-1', titel: '1. Lager', datum: '2026-07-18', wofuer: 'Zum ersten Mal auf Lager' }
];
const kind = { vorname: 'Jonas', farbe: '#6a3d9a', gruppen: 'Füchse' };
const angaben = { jungschar: '2025-09-20' };
const text = () => (document.body.textContent ?? '').replace(/\s+/g, ' ');
const sauber = (t: string | null) => (t ?? '').replaceAll('­', '').replace(/\s+/g, ' ').trim();

function viele(n: number): PassAbzeichen[] {
	const start = Date.UTC(2020, 8, 1);
	const spanne = Date.UTC(2026, 10, 1) - start;
	return Array.from({ length: n }, (_, i) => ({
		id: `a-${i}`,
		titel: `Erlebnis ${i}`,
		datum: new Date(start + Math.floor((spanne * i) / n)).toISOString().slice(0, 10),
		wofuer: `Erinnerung ${i}`,
		motiv: 'rallye'
	}));
}

type Ansicht = {
	name: string;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	komponente: Component<any>;
	titel: RegExp;
	/** Auswahl der Abzeichen-Plätze (ohne „noch frei“). */
	plaetze: string;
	proBlatt: number;
	antippen: boolean;
};
const ANSICHTEN: Ansicht[] = [
	{
		name: 'Heft',
		komponente: PassHeft,
		titel: /Jonas’ Abenteuer-Pass/,
		plaetze: 'button.platz',
		proBlatt: 6,
		antippen: true
	},
	{
		name: 'Aufnähertuch',
		komponente: PassTuch,
		titel: /Jonas’ Aufnähertuch/,
		plaetze: 'button.fleck',
		proBlatt: 8,
		antippen: true
	},
	{
		name: 'Album',
		komponente: PassAlbum,
		titel: /Jonas’ Erinnerungen/,
		plaetze: 'li.karte:not(.frei)',
		proBlatt: 8,
		antippen: false
	}
];

const zeigen = (a: Ansicht, liste: PassAbzeichen[]) =>
	render(a.komponente, { kind, angaben, seit: '2025-09-20', abzeichen: liste } as never);
const namen = (a: Ansicht) =>
	[...document.querySelectorAll(a.plaetze)].map((b) =>
		sauber(b.querySelector('.titel, strong')?.textContent ?? '').replace(', neu', '')
	);

for (const a of ANSICHTEN) {
	describe(`Abenteuer-Pass: ${a.name}`, () => {
		it('öffnet beim neuesten Jungscharjahr, ältestes zuerst, ohne Zähler', async () => {
			zeigen(a, abzeichen);
			await expect.element(page.getByRole('heading', { name: a.titel })).toBeVisible();
			// 2026/27 ist das neueste Jahr: nur die Rallye, dazu der freie Platz.
			expect(namen(a)).toEqual(['Rallye']);
			expect(text()).toContain('2026/27');
			expect(text()).toContain('noch frei');
			expect(text()).not.toMatch(/\d+ Abzeichen/);
			// Wenige Blätter: kein Wegweiser, die Pfeile reichen.
			expect(page.getByRole('navigation', { name: /Im Pass von/ }).elements()).toHaveLength(0);
			await page
				.getByRole('button', { name: /2025\/26/ })
				.first()
				.click();
			expect(namen(a)).toEqual(['Sternsingen', '1. Lager']);
		});

		if (a.antippen) {
			it('Antippen zeigt Datum und Erinnerung, erneutes Antippen schließt', async () => {
				zeigen(a, abzeichen);
				const rallye = page.getByRole('button', { name: /^Rallye/ });
				await rallye.click();
				expect(text()).toContain('Bei einer Rätselrallye dabei');
				expect(rallye.element().getAttribute('aria-expanded')).toBe('true');
				await rallye.click();
				expect(text()).not.toContain('Bei einer Rätselrallye dabei');
			});
		}

		it('ohne Abzeichen: nur der freie Platz', async () => {
			zeigen(a, []);
			await expect.element(page.getByRole('heading', { name: a.titel })).toBeVisible();
			expect(document.querySelectorAll(a.plaetze)).toHaveLength(0);
			expect(text()).toContain('noch frei');
		});

		it('frisch vergebene Abzeichen tragen „Neu“', async () => {
			const d = demoJetzt();
			const heute = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
			zeigen(a, [
				...abzeichen,
				{ id: 'neu', titel: 'Tierpark', datum: heute, wofuer: 'Im Tierpark' }
			]);
			await expect.element(page.getByRole('heading', { name: a.titel })).toBeVisible();
			expect(document.querySelectorAll('.neu-marke')).toHaveLength(1);
			expect(document.querySelector('.neu-marke')?.getAttribute('aria-hidden')).toBe('true');
			expect(text()).toContain('Tierpark, neu');
		});

		it('viele Abzeichen (200, die Aufteilung ist bis 100 000 getestet): nur ein Blatt im DOM, Wegweiser mit Jahr, Blatt und Suche', async () => {
			zeigen(a, viele(200));
			const wege = page.getByRole('navigation', { name: 'Im Pass von Jonas’ blättern' });
			await expect.element(wege).toBeVisible();
			expect(document.querySelectorAll(a.plaetze).length).toBeLessThanOrEqual(a.proBlatt);
			expect(text()).not.toMatch(/200/);
			// Jahr wählen springt aufs erste Blatt dieses Jahres.
			const vorher = namen(a);
			const jahr = wege.getByRole('combobox', { name: 'Jungscharjahr' });
			await jahr.selectOptions('2021');
			await expect.poll(() => namen(a)).not.toEqual(vorher);
			expect((jahr.element() as HTMLSelectElement).value).toBe('2021');
			// Suche springt zum Blatt des Abzeichens.
			await wege.getByRole('combobox', { name: /Abzeichen suchen/ }).fill('Erlebnis 123 ');
			await page.getByRole('option', { name: /^Erlebnis 123 · / }).click();
			await expect.poll(() => namen(a)).toContain('Erlebnis 123');
			expect(document.querySelectorAll(a.plaetze).length).toBeLessThanOrEqual(a.proBlatt);
		});
	});
}

describe('Abenteuer-Pass: Heft', () => {
	it('Steckbrief mit echten Angaben und Sprung zum ersten Abenteuer', async () => {
		zeigen(ANSICHTEN[0], abzeichen);
		await expect.element(page.getByText('Jungschar seit')).toBeVisible();
		expect(text()).toContain('September 2025');
		expect(text()).toContain('Füchse');
		await page.getByRole('button', { name: /Das erste Abenteuer/ }).click();
		expect(namen(ANSICHTEN[0])).toEqual(['Sternsingen', '1. Lager']);
		expect(text()).toContain('Beim Sternsingen dabei');
	});

	it('Lesezeichen je Jahr am PC, keine Endlos-Animation', async () => {
		await page.viewport(1280, 900);
		zeigen(ANSICHTEN[0], abzeichen);
		const zeichen = page.getByRole('group', { name: 'Jungscharjahr aufschlagen' });
		await expect.element(zeichen).toBeVisible();
		await zeichen.getByRole('button', { name: /2025\/26/ }).click();
		expect(namen(ANSICHTEN[0])).toEqual(['Sternsingen', '1. Lager']);
		for (const an of document.querySelector('.heft')!.getAnimations({ subtree: true }))
			expect(an.effect?.getTiming().iterations).not.toBe(Infinity);
	});
});
