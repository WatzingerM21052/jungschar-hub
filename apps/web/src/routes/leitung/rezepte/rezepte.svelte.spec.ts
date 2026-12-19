import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { waehle } from '#lib/klappwahl-test.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen, meldungRueckgaengig } from '#lib/meldung.svelte.ts';
import Seite from './+page.svelte';

vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 19, 10, 0) });
});

/* Block E2b (19.12.): Rezeptsammlung unter „Anmeldungen & Küche“. */
const namen = () =>
	[...document.querySelectorAll('.rezepte .r-name')].map((e) => e.textContent?.trim());
const dialogText = () =>
	(document.querySelector('dialog[open]')?.textContent ?? '').replace(/\s+/g, ' ');
const r = (id: string) => demo.rezepte.find((x) => x.id === id);

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung');
});

describe('Block E2b: Rezeptsammlung', () => {
	it('Reiter, Liste A bis Z, Suche nach Zutat, Filter vegan', async () => {
		render(Seite);
		await expect.element(page.getByRole('link', { name: /Anmeldungen/ })).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: /Rezepte/ }))
			.toHaveAttribute('aria-current', 'page');
		expect(namen()).toHaveLength(demo.rezepte.length);
		expect(namen()).toEqual([...namen()].sort((a, b) => a!.localeCompare(b!, 'de')));
		await userEvent.fill(page.getByRole('searchbox'), 'Faschiertes');
		await expect.poll(namen).toEqual(['Spaghetti Bolognese']);
		await userEvent.fill(page.getByRole('searchbox'), '');
		await waehle(page.getByRole('combobox', { name: 'Ernährung' }), 'Vegan');
		await expect.poll(() => namen().length).toBeLessThan(demo.rezepte.length);
		const vegan = demo.rezepte.filter((x) => x.vegan).map((x) => x.name);
		expect(namen().every((n) => vegan.includes(n!))).toBe(true);
	});

	it('Detail rechnet für die gewählte Personenzahl, nach Bedarf ohne Zahl', async () => {
		render(Seite);
		await page.getByRole('button', { name: /Kaiserschmarrn/ }).click();
		await expect.element(page.getByRole('heading', { name: 'Zutaten' })).toBeVisible();
		// 10 Personen (Standard): Mehl 70 g je Portion = 700 g.
		expect(dialogText()).toMatch(/700 g\s*Mehl/);
		await page.getByRole('button', { name: 'Mehr: Personen' }).click();
		await expect.poll(dialogText).toMatch(/770 g\s*Mehl/);
	});

	it('Archiv: Rezept verschwindet aus der Liste, Rückgängig holt es zurück', async () => {
		render(Seite);
		await page
			.getByRole('button', { name: /Würstel/ })
			.first()
			.click();
		await page.getByRole('button', { name: 'Ins Archiv' }).click();
		await expect.poll(() => r('wuerstel')?.archiviert).toBe(true);
		await expect.poll(() => namen().some((n) => /Würstel/.test(n!))).toBe(false);
		await page.getByRole('button', { name: /Archiv \(1\)/ }).click();
		await expect.poll(namen).toEqual([r('wuerstel')!.name]);
		meldungRueckgaengig(meldungen.liste.at(-1)!.id);
		expect(r('wuerstel')!.archiviert).toBeUndefined();
	});

	it('Import: Text einfügen, Vorschau, übernehmen mit Rückgängig', async () => {
		render(Seite);
		const anzahl = demo.rezepte.length;
		await page.getByRole('button', { name: 'Weitere Aktionen: Rezepte' }).click();
		await page.getByRole('button', { name: 'Rezepte importieren' }).click();
		await expect.poll(dialogText).toMatch(/Rezepte importieren/);
		await userEvent.fill(
			page.getByRole('textbox', { name: /Rezepttext/ }),
			'Linsen-Dal\nfür 4 Personen\n300 g rote Linsen\n1 Dose Kokosmilch\nZubereitung\nAlles kochen.'
		);
		await page.getByRole('button', { name: 'Erkennen' }).click();
		await expect.element(page.getByText('Erkanntes Rezept')).toBeVisible();
		expect(dialogText()).toMatch(/2 Zutaten · 1 Schritte · Vorlage für 4 Personen/);
		await page.getByRole('button', { name: 'Übernehmen' }).click();
		await expect.poll(() => demo.rezepte.length).toBe(anzahl + 1);
		expect(r('linsen-dal')).toMatchObject({ vegan: true, portionen: 4 });
		expect(r('linsen-dal')!.zutaten[0]).toMatchObject({ name: 'Rote Linsen', menge: 75 });
		meldungRueckgaengig(meldungen.liste.at(-1)!.id);
		expect(demo.rezepte.length).toBe(anzahl);
	});

	it('Familien sehen nur, ändern nichts', async () => {
		anmelden('eltern');
		render(Seite);
		await expect.element(page.getByRole('button', { name: /Kaiserschmarrn/ })).toBeVisible();
		expect(document.querySelector('[aria-label="Weitere Aktionen: Rezepte"]')).toBeNull();
		expect(page.getByRole('button', { name: 'Neues Rezept' }).elements()).toHaveLength(0);
	});
});
