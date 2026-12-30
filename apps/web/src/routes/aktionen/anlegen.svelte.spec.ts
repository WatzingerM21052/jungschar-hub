import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { goto } from '$app/navigation';
import '#lib/design/tokens.css';
import { angefangenesAufraeumen } from '#lib/angefangen.ts';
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

const teil = (name: string) => page.getByRole('heading', { level: 3, name });
/** Füllt die drei Teile mit Pflichtfeldern aus und steht danach bei „Bild und Ablauf“. */
async function pflichtAusfuellen() {
	await page.getByLabelText('Name').fill('Badetag am See');
	await page.getByLabelText('Beschreibung').fill('Wir fahren mit dem Bus.');
	await knopf('Weiter').click();
	await page.getByLabelText('Beginn').fill('2027-08-19');
	await expect.element(page.getByLabelText('Ende')).toHaveValue('2027-08-19');
	await page.getByRole('combobox', { name: 'Ort' }).fill('Badesee');
	await knopf('Weiter').click();
	await knopf('2 Wochen vorher').click();
	await expect.element(page.getByLabelText('Anmeldung möglich bis')).toHaveValue('2027-08-05');
	await knopf('Weiter').click();
}

describe('Aktion anlegen, bearbeiten, löschen', () => {
	beforeEach(async () => {
		await page.viewport(1280, 900);
		angefangenesAufraeumen(true);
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
		await page.getByRole('button', { name: /^Leer beginnen/ }).click();
		await knopf('Weiter').click();
		await expect.element(page.getByText('Wie heißt die Aktion?')).toBeVisible();
		await expect.element(page.getByLabelText('Name')).toHaveFocus();

		await pflichtAusfuellen();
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
		await knopf('Weiter').click();
		await expect.element(teil('Vorschau')).toHaveFocus();
		await expect.element(page.getByText(/9:00 bis 16:00 Uhr/)).toBeVisible();
		await knopf('Anlegen').click();

		await expect.poll(() => vi.mocked(goto).mock.calls.length).toBe(1);
		expect(demo.aktionen.at(-1)).toMatchObject({
			titel: 'Badetag am See',
			motiv: 'baden',
			ablauf: [{ wann: '9:00', was: 'Abfahrt' }]
		});
	});

	it('macht nach dem Schließen am selben Teil weiter; nach dem Anlegen ist nichts mehr gemerkt', async () => {
		anmelden('leitung');
		await render(Liste);
		await knopf('Aktion anlegen').click();
		await page.getByRole('button', { name: /^Leer beginnen/ }).click();
		await pflichtAusfuellen();
		await knopf('Schließen').click();
		await expect.poll(() => document.querySelectorAll('dialog[open]').length).toBe(0);

		await knopf('Aktion anlegen').click();
		await page.getByRole('button', { name: /^Weitermachen.*Badetag am See/ }).click();
		await expect.element(teil('Bild und Ablauf')).toBeVisible();
		await knopf('Weiter').click();
		await knopf('Anlegen').click();
		await expect.poll(() => vi.mocked(goto).mock.calls.length).toBe(1);
		expect(demo.aktionen.at(-1)!.titel).toBe('Badetag am See');

		await knopf('Aktion anlegen').click();
		await expect.element(page.getByRole('button', { name: /^Leer beginnen/ })).toBeVisible();
		expect(page.getByRole('button', { name: /^Weitermachen/ }).elements()).toHaveLength(0);
	});

	it('übernimmt eine frühere Aktion ohne Termine, das Lager bleibt gleich lang', async () => {
		anmelden('leitung');
		await render(Liste);
		await knopf('Aktion anlegen').click();
		await page.getByRole('button', { name: /^Jungscharlager 2027/ }).click();
		await expect.element(page.getByLabelText('Name')).toHaveValue('Jungscharlager 2027');
		await knopf('Weiter').click();
		await expect.element(page.getByLabelText('Beginn')).toHaveValue('');
		await page.getByLabelText('Beginn').fill('2028-07-10');
		await expect.element(page.getByLabelText('Ende')).toHaveValue('2028-07-16');
		await knopf('Weiter').click();
		await expect.element(page.getByLabelText('Anmeldung möglich bis')).toHaveValue('');
	});

	it('fragt beim Bearbeiten, bevor Änderungen verloren gehen, und springt zum Fehler', async () => {
		anmelden('leitung');
		await render(Detail, { data: { id: 'herbstausflug' } } as never);
		await page.getByRole('button', { name: /Herbstausflug/ }).click();
		await page.getByRole('button', { name: 'Bearbeiten' }).click();
		await page.getByRole('button', { name: /Wann und wo/ }).click();
		await page.getByRole('combobox', { name: 'Ort' }).fill('');
		await page.getByRole('button', { name: /Worum es geht/ }).click();
		await knopf('Speichern').click();
		await expect.element(page.getByText('Bitte gib einen Ort ein.')).toBeVisible();

		await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
		const frage = page.getByRole('dialog', { name: 'Änderungen verwerfen?' });
		await frage.getByRole('button', { name: 'Weiter bearbeiten' }).click();
		await expect.element(page.getByText('Bitte gib einen Ort ein.')).toBeVisible();
		await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
		await frage.getByRole('button', { name: 'Verwerfen' }).click();
		await expect.poll(() => document.querySelectorAll('dialog[open]').length).toBe(0);
		expect(aktionVon('herbstausflug')!.ort).not.toBe('');
	}, 30_000);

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
