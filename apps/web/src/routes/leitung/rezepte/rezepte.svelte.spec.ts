import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { goto } from '$app/navigation';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen, meldungRueckgaengig } from '#lib/meldung.svelte.ts';
import Seite from './+page.svelte';

vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 19, 10, 0) });
});
vi.mock('$app/navigation', () => ({
	goto: vi.fn(() => Promise.resolve()),
	beforeNavigate: vi.fn(),
	afterNavigate: vi.fn(),
	replaceState: vi.fn()
}));
vi.mock('$app/state', async () => {
	const { SvelteURL } = await import('svelte/reactivity');
	return {
		page: { url: new SvelteURL('http://localhost/leitung/rezepte'), route: { id: null } }
	};
});

/* Block E2b (19.12.), Ausbau E2c: Rezeptsammlung mit Karten und Chips. */
const namen = () =>
	[...document.querySelectorAll('.rezepte .name')].map((e) => e.textContent?.trim());
const dialogText = () =>
	(document.querySelector('dialog[open]')?.textContent ?? '').replace(/\s+/g, ' ');
const r = (id: string) => demo.rezepte.find((x) => x.id === id);

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung');
	vi.mocked(goto).mockClear();
});

describe('Rezeptsammlung (E2b/E2c)', () => {
	it('Reiter, Karten A bis Z mit Link, Suche nach Zutat, Chip vegan', async () => {
		render(Seite);
		await expect
			.element(page.getByRole('link', { name: /Alle Rezepte/ }))
			.toHaveAttribute('aria-current', 'page');
		expect(namen()).toHaveLength(demo.rezepte.length);
		expect(namen()).toEqual([...namen()].sort((a, b) => a!.localeCompare(b!, 'de')));
		await expect
			.element(page.getByRole('link', { name: /Kaiserschmarrn/ }))
			.toHaveAttribute('href', expect.stringMatching(/\/leitung\/rezepte\/kaiserschmarrn$/));
		await userEvent.fill(page.getByRole('searchbox'), 'Faschiertes');
		await expect.poll(namen).toEqual(['Spaghetti Bolognese']);
		await page.getByRole('button', { name: /Filter zurücksetzen/ }).click();
		await expect.poll(() => namen().length).toBe(demo.rezepte.length);
		await page.getByRole('button', { name: 'Filter', exact: true }).click();
		await page.getByRole('button', { name: 'Vegan', exact: true }).click();
		const vegan = demo.rezepte.filter((x) => x.vegan).map((x) => x.name);
		await expect.poll(() => namen().length).toBe(vegan.length);
		expect(namen().every((n) => vegan.includes(n!))).toBe(true);
	});

	it('Suche: Treffer im Namen stehen vor denen, die es nur als Zutat haben', async () => {
		const vorlage = JSON.parse(JSON.stringify(demo.rezepte[0]));
		const neu = (id: string, name: string, zutat: string) => ({
			...vorlage,
			id,
			name,
			zutaten: [{ ...vorlage.zutaten[0], name: zutat }]
		});
		demo.rezepte.push(neu('p1', 'Apfelprobe', 'Quittenmus'), neu('p2', 'Quittenkekse', 'Mehl'));
		render(Seite);
		await userEvent.fill(page.getByRole('searchbox'), 'Quitten');
		await expect.poll(namen).toEqual(['Quittenkekse', 'Apfelprobe']);
		await expect
			.element(page.getByRole('heading', { name: 'Mit „Quitten“ in den Zutaten' }))
			.toBeVisible();
	});

	it('Mahlzeit-Chip zeigt die Zahl und filtert', async () => {
		render(Seite);
		const abend = demo.rezepte.filter((x) => x.mahlzeiten.includes('Abend')).length;
		await page.getByRole('button', { name: 'Filter', exact: true }).click();
		await page.getByRole('button', { name: `Abend ${abend}` }).click();
		await expect.poll(() => namen().length).toBe(abend);
		await expect
			.element(page.getByRole('button', { name: `Abend ${abend}` }))
			.toHaveAttribute('aria-pressed', 'true');
	});

	it('Archiv über das Menü der Karte, Rückgängig holt es zurück', async () => {
		render(Seite);
		await page.getByRole('button', { name: /Weitere Aktionen: Würstel/ }).click();
		await page.getByRole('button', { name: 'Ins Archiv' }).click();
		await expect.poll(() => r('wuerstel')?.archiviert).toBe(true);
		await expect.poll(() => namen().some((n) => /Würstel/.test(n!))).toBe(false);
		await page.getByRole('button', { name: /Archiv \(1\)/ }).click();
		await expect.poll(namen).toEqual([r('wuerstel')!.name]);
		meldungRueckgaengig(meldungen.liste.at(-1)!.id);
		expect(r('wuerstel')!.archiviert).toBeUndefined();
	});

	it('Import aus „Neues Rezept“: Text, Vorschau, übernehmen, dann zur Rezeptseite', async () => {
		render(Seite);
		const anzahl = demo.rezepte.length;
		await page.getByRole('button', { name: 'Neues Rezept' }).click();
		await page.getByRole('button', { name: 'Aus Text einfügen' }).click();
		await userEvent.fill(
			page.getByRole('textbox', { name: /Rezepttext/ }),
			'Linsen-Dal\nfür 4 Personen\n300 g rote Linsen\n1 Dose Kokosmilch\nZubereitung\nAlles kochen.'
		);
		// Schon beim Einfügen zeigt der Dialog, was er erkennt.
		await expect.poll(dialogText).toMatch(/Linsen-Dal\s*2 Zutaten · 1 Schritt\b/);
		await page.getByRole('button', { name: 'Erkennen' }).click();
		await expect.element(page.getByText('Erkanntes Rezept')).toBeVisible();
		expect(dialogText()).toMatch(/2 Zutaten · 1 Schritt · Vorlage für 4 Personen/);
		await page.getByRole('button', { name: 'Übernehmen' }).click();
		await expect.poll(() => demo.rezepte.length).toBe(anzahl + 1);
		expect(r('linsen-dal')).toMatchObject({ vegan: true, portionen: 4 });
		expect(r('linsen-dal')!.zutaten[0]).toMatchObject({ name: 'Rote Linsen', menge: 75 });
		expect(goto).toHaveBeenCalledWith(expect.stringMatching(/\/leitung\/rezepte\/linsen-dal$/));
		meldungRueckgaengig(meldungen.liste.at(-1)!.id);
		expect(demo.rezepte.length).toBe(anzahl);
	});

	it('„Prüfen“ in der Vorschau ändert nur den Entwurf, gespeichert wird erst beim Übernehmen', async () => {
		render(Seite);
		const anzahl = demo.rezepte.length;
		await page.getByRole('button', { name: 'Neues Rezept' }).click();
		await page.getByRole('button', { name: 'Aus Text einfügen' }).click();
		await userEvent.fill(
			page.getByRole('textbox', { name: /Rezepttext/ }),
			'Linsen-Dal\nfür 4 Personen\n300 g rote Linsen'
		);
		await page.getByRole('button', { name: 'Erkennen' }).click();
		await page.getByRole('button', { name: 'Prüfen' }).click();
		await userEvent.fill(page.getByRole('textbox', { name: 'Name' }), 'Dal für alle');
		await page.getByRole('button', { name: 'Fertig' }).click();
		await expect.poll(dialogText).toMatch(/Dal für alle/);
		expect(demo.rezepte.length).toBe(anzahl);
		await page.getByRole('button', { name: 'Übernehmen' }).click();
		await expect.poll(() => demo.rezepte.length).toBe(anzahl + 1);
		expect(demo.rezepte.at(-1)!.name).toBe('Dal für alle');
	});

	it('Von einem Foto: eigener Weg, den Link gibt es nur im echten Konto', async () => {
		render(Seite);
		await page.getByRole('button', { name: 'Neues Rezept' }).click();
		await expect
			.element(page.getByRole('button', { name: 'Von einer Webseite' }))
			.not.toBeInTheDocument();
		await page.getByRole('button', { name: 'Von einem Foto' }).click();
		await expect.element(page.getByRole('radio', { name: 'Foto' })).toBeChecked();
		await expect.element(page.getByRole('radio', { name: 'Link' })).not.toBeInTheDocument();
		await page.getByRole('button', { name: 'Erkennen' }).click();
		await expect.poll(dialogText).toMatch(/Bitte ein Foto wählen/);
	});

	it('Familien sehen nur, ändern nichts', async () => {
		anmelden('eltern');
		render(Seite);
		await expect.element(page.getByRole('link', { name: /Kaiserschmarrn/ })).toBeVisible();
		expect(page.getByRole('button', { name: 'Neues Rezept' }).elements()).toHaveLength(0);
		expect(document.querySelector('[aria-label^="Weitere Aktionen"]')).toBeNull();
	});
});
