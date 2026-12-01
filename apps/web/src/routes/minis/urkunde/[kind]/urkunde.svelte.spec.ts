import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { urkundeDaten, urkundenAnlaesse } from '#lib/demo/minisUrkunde.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Urkunde (Entscheidung 28.11., Issue #146): Aufnahme und Jubiläum für
 * aktive Minis, Abschied nach bestätigtem Abschied; drei Stile zur Wahl.
 * Sehen dürfen sie die eigene Familie und die Leitung mit Plan-Recht.
 */
const seite = (kindId: string) =>
	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- PageProps im Test
	render(Seite, { data: { kindId } } as any);

beforeEach(() => demoZuruecksetzen());

describe('Urkunde: Daten und Rechte', () => {
	it('aktive Minis: Aufnahme und Jubiläum; in Vorbereitung: keine', () => {
		anmelden('minis');
		expect(urkundenAnlaesse('k-elias')).toEqual(['aufnahme', 'jubilaeum']);
		expect(urkundenAnlaesse('k-amelie')).toEqual([]);
		expect(urkundeDaten('k-elias', 'abschied')).toBeNull();
		expect(urkundeDaten('k-elias', 'jubilaeum', 3)).toMatchObject({ name: 'Elias', jahre: 3 });
	});

	it('Aufnahme-Tag: zuletzt „nicht mehr in Vorbereitung“', () => {
		anmelden('minis');
		demo.minisMerkmalVerlauf = [
			{ id: 'mv-1', miniId: 'k-elias', am: '2025-10-04T10:00', art: 'inVorbereitung', wert: false }
		];
		expect(urkundeDaten('k-elias', 'aufnahme')?.seit).toBe('2025-10-04');
	});

	it('ohne Recht (fremde Familie) keine Urkunde', () => {
		anmelden('eltern');
		expect(urkundenAnlaesse('k-elias')).toEqual([]);
	});
});

describe('Seite /minis/urkunde/[kind]', () => {
	it('Leitung: Anlass und Stil wählen, Jahre prüfen, Drucken', async () => {
		anmelden('minis');
		await seite('k-elias');
		const anlass = page.getByRole('radiogroup', { name: 'Anlass' });
		await expect.element(anlass).toBeVisible();
		await page.getByText('Aufnahme', { exact: true }).click();
		await expect.element(page.getByText('Willkommen im Team!')).toBeVisible();
		await page.getByText('Feierlich', { exact: true }).click();
		await expect.element(page.getByText('Urkunde zur Aufnahme')).toBeVisible();
		await page.getByText('Mit Bild', { exact: true }).click();
		await expect.element(page.getByText('Urkunde zur Aufnahme')).toBeVisible();
		expect(document.querySelector('.urkunde.stil-bild .szene')).not.toBeNull();
		await page.getByText('Jubiläum', { exact: true }).click();
		const jahre = page.getByRole('spinbutton', { name: 'Jahre als Mini' });
		await jahre.fill('4');
		await expect.element(page.getByText('4 Jahre Mini in unserer Pfarre')).toBeVisible();
		await jahre.fill('100');
		await expect.element(page.getByText('Bitte 1 bis 99.')).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Drucken / als PDF speichern' }))
			.toBeVisible();
	});

	it('kein Recht oder in Vorbereitung: nur der Hinweis', async () => {
		anmelden('eltern');
		await seite('k-elias');
		await expect
			.element(
				page.getByText('Eine Urkunde gibt es für aktive Minis und nach einem bestätigten Abschied.')
			)
			.toBeVisible();
	});
});
