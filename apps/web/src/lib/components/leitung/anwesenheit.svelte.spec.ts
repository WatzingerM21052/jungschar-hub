import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import type { Kind } from '#lib/verwaltung/modell.ts';
import Anwesenheit from './Anwesenheit.svelte';

/*
 * Rework P12a (Brief §11.3): „Alle auswählen“ und „Alle abwählen“ oben, Zähler,
 * Suche erst ab 12 Kindern; bei aktiver Suche gelten die Knöpfe nur für die
 * Treffer und sagen das. Katrin leitet die Füchse (9 Kinder).
 */
const fuechse = () => demo.gruppen.find((g) => g.id === 'fuechse')!;
const knopf = (name: string | RegExp) => page.getByRole('button', { name });
const angehakt = () =>
	[...document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')].filter(
		(c) => c.checked
	).length;

/** Füchse auf 12 Kinder auffüllen: drei erfundene Kinder nach dem Muster von Lena. */
function aufZwoelf() {
	const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
	for (const [id, vorname] of [
		['k-test-1', 'Quirin'],
		['k-test-2', 'Quentin'],
		['k-test-3', 'Yvonne']
	])
		demo.kinder.push({ ...(JSON.parse(JSON.stringify(lena)) as Kind), id, vorname });
}

describe('Anwesenheit: Sammelknöpfe und Suche', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('leitung');
	});

	it('Knöpfe oben, Zähler, „Alle abwählen“ erst nach einem Haken', async () => {
		render(Anwesenheit, { gruppe: fuechse() });
		await expect.element(page.getByText('0 von 9 da')).toBeVisible();
		await expect.element(knopf('Alle abwählen')).toBeDisabled();
		await knopf('Alle auswählen').click();
		await expect.element(page.getByText('9 von 9 da')).toBeVisible();
		// Alle da: Zähler grün mit Haken (User 28.11.).
		expect(document.querySelector('.zaehler.alle svg')).not.toBeNull();
		await expect.element(knopf('Alle auswählen')).toBeDisabled();
		await knopf('Alle abwählen').click();
		await expect.element(page.getByText('0 von 9 da')).toBeVisible();
		expect(document.querySelector('.zaehler.alle')).toBeNull();
		expect(angehakt()).toBe(0);
		// Unter 12 Kindern keine Suche.
		expect(page.getByRole('searchbox').elements()).toHaveLength(0);
	});

	it('ab 12 Kindern: Suche, Knöpfe nennen und betreffen nur die Treffer', async () => {
		aufZwoelf();
		render(Anwesenheit, { gruppe: fuechse() });
		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('qu');
		await expect.element(knopf('Alle 2 Treffer auswählen')).toBeVisible();
		await knopf('Alle 2 Treffer auswählen').click();
		// Der Zähler bleibt bei der ganzen Gruppe.
		await expect.element(page.getByText('2 von 12 da')).toBeVisible();

		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('yvo');
		await expect.element(knopf('1 Treffer auswählen')).toBeVisible();
		await expect.element(knopf('1 Treffer abwählen')).toBeDisabled();

		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('');
		await knopf('Alle abwählen').click();
		await expect.element(page.getByText('0 von 12 da')).toBeVisible();
	});

	it('ohne Treffer ein Satz statt einer leeren Liste', async () => {
		aufZwoelf();
		render(Anwesenheit, { gruppe: fuechse() });
		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('zzz');
		await expect.element(page.getByText('Kein Kind passt zu „zzz“.')).toBeVisible();
		await expect.element(knopf(/Treffer auswählen/)).toBeDisabled();
	});

	it('ohne Recht „Anwesenheit“ nur lesen: keine Knöpfe, keine Suche', async () => {
		aufZwoelf();
		demo.personen.find((p) => p.id === 'p-katrin')!.eingeschraenkt = ['anwesenheit'];
		render(Anwesenheit, { gruppe: fuechse() });
		await expect.element(page.getByText('0 von 12 da')).toBeVisible();
		expect(page.getByRole('button').elements()).toHaveLength(0);
		expect(page.getByRole('searchbox').elements()).toHaveLength(0);
	});
});
