import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { wochenEnde } from '#lib/minis/dienstwochen.ts';
import MinisPflegen from './MinisPflegen.svelte';

/*
 * Reiter „Minis“ (Rework P9b, Spez. §3): Merkmale, Geschwister von Hand und
 * Zeiträume je Mini. Markus ist Minis-Verantwortlicher. Startdaten: 17 Minis,
 * davon 3 Oberminis (Elias, Hannah, Katharina) und 2 in Vorbereitung.
 */
const menue = (name: string) => page.getByRole('button', { name: `Weitere Aktionen: ${name}` });
const dialog = (name: string | RegExp) => page.getByRole('dialog', { name });
const zeile = (name: string) => page.getByRole('listitem').filter({ hasText: name }).first();

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('minis');
});

describe('Minis pflegen', () => {
	it('Zähler und alle Minis alphabetisch', async () => {
		await render(MinisPflegen);
		await expect.element(page.getByText(/davon 3 Oberminis und 2 in Vorbereitung/)).toBeVisible();
		const namen = [...document.querySelectorAll('.liste .name')].map((n) => n.textContent);
		expect(namen).toHaveLength(17);
		expect(namen).toEqual([...namen].sort((a, b) => a!.localeCompare(b!, 'de')));
		// Markus darf die Verwaltung nicht öffnen: kein Link, nur der Hinweis.
		await expect
			.element(page.getByText(/Neue Minis trägt die Jungschar-Verwaltung ein/))
			.toBeVisible();
		expect(page.getByRole('link', { name: 'Zur Verwaltung' }).elements()).toHaveLength(0);
	});

	it('die Verwaltung bekommt den Link zur Verwaltung', async () => {
		anmelden('admin');
		await render(MinisPflegen);
		await expect.element(page.getByRole('link', { name: 'Zur Verwaltung' })).toBeVisible();
	});

	it('Theo wird Obermini, sofort und mit Marke', async () => {
		await render(MinisPflegen);
		await menue('Theo').click();
		await page.getByRole('button', { name: 'Als Obermini markieren' }).click();
		expect(demo.minisMerkmale['k-theo']?.obermini).toBe(true);
		await expect.element(zeile('Theo').getByText('Obermini')).toBeVisible();
	});

	it('wer in Vorbereitung ist, wird kein Obermini', async () => {
		await render(MinisPflegen);
		await menue('Amelie').click();
		await page.getByRole('button', { name: 'Als Obermini markieren' }).click();
		expect(demo.minisMerkmale['k-amelie']?.obermini).toBeUndefined();
		expect(demo.minisMerkmale['k-amelie']?.inVorbereitung).toBe(true);
	});

	it('Elias und Theo verbinden und wieder lösen', async () => {
		await render(MinisPflegen);
		await menue('Elias').click();
		await page.getByRole('button', { name: 'Geschwister verbinden …' }).click();
		const d = dialog('Geschwister von Elias verbinden');
		await d.getByRole('combobox').selectOptions('Theo');
		await d.getByRole('button', { name: 'Verbinden' }).click();
		expect(demo.minisFamilien['k-elias']).toBeDefined();
		expect(demo.minisFamilien['k-elias']).toBe(demo.minisFamilien['k-theo']);
		await expect
			.element(zeile('Elias').getByText('Geschwister: Theo (von Hand verbunden)'))
			.toBeVisible();
		await menue('Elias').click();
		await page.getByRole('button', { name: 'Geschwister-Verbindung lösen' }).click();
		expect(demo.minisFamilien).toEqual({});
	});

	it('Konto-Geschwister: Hinweis, kein Lösen', async () => {
		await render(MinisPflegen);
		await menue('Valentin').click();
		expect(
			page.getByRole('button', { name: 'Geschwister-Verbindung lösen' }).elements()
		).toHaveLength(0);
		await page.getByRole('button', { name: 'Geschwister verbinden …' }).click();
		const d = dialog('Geschwister von Valentin verbinden');
		await expect
			.element(d.getByText(/Mit Magdalena über das Eltern-Konto verbunden/))
			.toBeVisible();
		// Magdalena steht nicht noch einmal zur Auswahl.
		expect(d.getByRole('option', { name: 'Magdalena' }).elements()).toHaveLength(0);
	});

	it('Wann kann Jonas nicht? Ersatz-Hinweis vorher, löschen mit Nachfrage in der Zeile', async () => {
		await render(MinisPflegen);
		await menue('Jonas').click();
		await page.getByRole('button', { name: 'Wann kann Jonas nicht?' }).click();
		const d = dialog('Wann kann Jonas nicht?');
		expect(d.getByRole('button', { name: /^Zeitraum .* löschen …$/ }).elements()).toHaveLength(1);
		const w = demo.dienstwochen.find(
			(x) => x.veroeffentlicht && x.minis.includes('k-jonas') && x.beginn >= '2026-12-13'
		)!;
		await d.getByLabelText('Von').fill(w.beginn);
		await d.getByLabelText('Bis').fill(wochenEnde(w.beginn));
		await expect.element(d.getByText('Dafür wird Ersatz gesucht')).toBeVisible();
		const vorher = demo.vertretungen.length;
		await d.getByRole('button', { name: 'Eintragen' }).click();
		expect(demo.zeitraeume.filter((z) => z.miniId === 'k-jonas')).toHaveLength(2);
		expect(demo.vertretungen.length).toBeGreaterThan(vorher);

		await menue('Jonas').click();
		await page.getByRole('button', { name: 'Wann kann Jonas nicht?' }).click();
		await d
			.getByRole('button', { name: /^Zeitraum .* löschen …$/ })
			.first()
			.click();
		await expect.element(d.getByText('Wirklich löschen?')).toBeVisible();
		// Abbrechen lässt den Zeitraum stehen.
		await d.getByRole('button', { name: 'Abbrechen', exact: true }).first().click();
		expect(demo.zeitraeume.filter((z) => z.miniId === 'k-jonas')).toHaveLength(2);
		await d
			.getByRole('button', { name: /^Zeitraum .* löschen …$/ })
			.first()
			.click();
		await d.getByRole('button', { name: /^Zeitraum .* löschen$/ }).click();
		expect(demo.zeitraeume.filter((z) => z.miniId === 'k-jonas')).toHaveLength(1);
		// Der Dialog bleibt offen.
		await expect.element(d).toBeVisible();
	});
});
