import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { goto } from '$app/navigation';
import { aktionVon } from '#lib/demo/aktionenJetzt.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Liste from './+page.svelte';
import Detail from './[id]/+page.svelte';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(() => Promise.resolve()),
	beforeNavigate: () => {},
	afterNavigate: () => {}
}));

const knopf = (name: string | RegExp) => page.getByRole('button', { name, exact: true });

describe('Aktion anlegen, bearbeiten, löschen', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		vi.mocked(goto).mockClear();
	});

	it('Eltern sehen keinen Knopf zum Anlegen', async () => {
		anmelden('eltern');
		await render(Liste);
		await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible();
		expect(knopf('Aktion anlegen').elements()).toHaveLength(0);
	});

	it('zeigt beim leeren Formular, was fehlt, und legt dann an', async () => {
		anmelden('leitung');
		await render(Liste);
		await knopf('Aktion anlegen').click();
		await knopf('Anlegen').click();
		await expect.element(page.getByText('Wie heißt die Aktion?')).toBeVisible();

		await page.getByLabelText('Name').fill('Badetag am See');
		await page.getByLabelText('Beschreibung').fill('Wir fahren mit dem Bus.');
		await page.getByLabelText('Beginn').fill('2027-08-19');
		await expect.element(page.getByLabelText('Ende')).toHaveValue('2027-08-19');
		await page.getByRole('combobox', { name: 'Ort' }).fill('Badesee');
		await page.getByLabelText('Anmeldung möglich bis').fill('2027-08-10');
		// Abbrechen im Bild-Dialog ändert nichts.
		await knopf('Bild auswählen: Titelbild').click();
		await page.getByRole('radio', { name: 'Lagerfeuer' }).click({ force: true });
		const bildDialog = page.getByRole('dialog', { name: 'Titelbild auswählen' });
		await bildDialog.getByRole('button', { name: 'Abbrechen' }).click();
		await expect.element(page.getByText('Wandern', { exact: true })).toBeVisible();
		await knopf('Bild auswählen: Titelbild').click();
		await page.getByRole('radio', { name: 'Badetag' }).click({ force: true });
		await knopf('Übernehmen').click();
		await knopf('Punkt hinzufügen').click();
		await page.getByLabelText('Punkt 1: Wann').fill('9:00');
		await page.getByLabelText('Punkt 1: Was').fill('Abfahrt');
		await knopf('Anlegen').click();

		await expect.poll(() => vi.mocked(goto).mock.calls.length).toBe(1);
		expect(demo.aktionen.at(-1)).toMatchObject({
			titel: 'Badetag am See',
			motiv: 'baden',
			ablauf: [{ wann: '9:00', was: 'Abfahrt' }]
		});
	});

	it('bearbeitet auf der Detailseite; Löschen erklärt, warum es nicht geht', async () => {
		anmelden('leitung');
		await render(Detail, { data: { id: 'herbstausflug' } } as never);
		await page.getByRole('button', { name: /Herbstausflug/ }).click();
		await page.getByRole('button', { name: 'Bearbeiten' }).click();
		await page.getByLabelText('Name').fill('Ausflug in den Tierpark');
		await knopf('Speichern').click();
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Ausflug in den Tierpark' }))
			.toBeVisible();
		expect(aktionVon('herbstausflug')!.titel).toBe('Ausflug in den Tierpark');

		await page.getByRole('button', { name: /Ausflug in den Tierpark/ }).click();
		await page.getByRole('button', { name: 'Aktion löschen' }).click();
		await expect.element(page.getByText(/Kinder angemeldet/)).toBeVisible();
	});

	it('unbekannte Aktion: Hinweis mit Rückweg', async () => {
		anmelden('leitung');
		await render(Detail, { data: { id: 'gibt-es-nicht' } } as never);
		await expect.element(page.getByText('Diese Aktion gibt es nicht')).toBeVisible();
	});
});
