import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Meldungen from '#lib/components/Meldungen.svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { geraetKurz } from '#lib/feedback.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import Seite from './+page.svelte';

/*
 * Feedback & Kontakt (Rework P4, Spez. §5): drei Karten, je ein Dialog mit
 * Formular. „Senden“ prüft die Pflichtfelder und meldet, dass in der
 * Testversion nichts verschickt wird. `afterNavigate` gibt es hier nicht:
 * ohne Herkunft gilt `/feedback` als Seite (Direktaufruf). Den Weg vom
 * Kalender prüft `profilmenue.e2e.ts`.
 */
vi.mock('$app/navigation', () => ({ afterNavigate: vi.fn(), goto: vi.fn() }));

const MELDUNG = 'In der Testversion wird nichts verschickt.';

afterEach(() => designsZuruecksetzen());

describe('Feedback & Kontakt (Rework P4)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		meldungen.liste = [];
		anmelden('eltern');
	});

	it('drei Karten, „Fehler melden“ öffnet den Dialog mit Betreff und „Wird mitgeschickt“', async () => {
		render(Seite);
		render(Meldungen);
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Feedback & Kontakt');
		for (const name of [/^Feedback geben/, /^Fehler melden/, /^Kontaktanfrage/])
			await expect.element(page.getByRole('button', { name })).toBeVisible();
		await page.getByRole('button', { name: /^Fehler melden/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Fehler melden' });
		await expect.element(dialog).toBeVisible();
		await expect.element(dialog.getByLabelText('Betreff')).toHaveValue('Fehler im Jungschar-Hub');
		const mit = dialog.getByRole('group', { name: 'Wird mitgeschickt' });
		await expect.element(mit.getByRole('checkbox', { name: 'Seite: /feedback' })).toBeChecked();
		const geraet = mit.getByRole('checkbox', { name: `Gerät: ${geraetKurz(navigator.userAgent)}` });
		await expect.element(geraet).toBeChecked();
		await geraet.click();
		await expect.element(geraet).not.toBeChecked();
	});

	it('Feedback geben und Kontaktanfrage: eigener Betreff, ohne „Wird mitgeschickt“', async () => {
		render(Seite);
		await page.getByRole('button', { name: /^Kontaktanfrage/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Kontaktanfrage' });
		await expect.element(dialog.getByLabelText('Betreff')).toHaveValue('Anfrage');
		expect(dialog.getByRole('group', { name: 'Wird mitgeschickt' }).elements()).toHaveLength(0);
		await dialog.getByRole('button', { name: 'Abbrechen' }).click();
		await page.getByRole('button', { name: /^Feedback geben/ }).click();
		await expect
			.element(page.getByRole('dialog', { name: 'Feedback geben' }).getByLabelText('Betreff'))
			.toHaveValue('Feedback zum Jungschar-Hub');
	});

	it('Zeichenzähler zeigt 0 / 2000 und zählt mit, die Nachricht hat maxlength 2000', async () => {
		render(Seite);
		await page.getByRole('button', { name: /^Feedback geben/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Feedback geben' });
		await expect.element(dialog.getByText('0 / 2000')).toBeVisible();
		const nachricht = dialog.getByLabelText('Nachricht');
		await expect.element(nachricht).toHaveAttribute('maxlength', '2000');
		await nachricht.fill('Hallo');
		await expect.element(dialog.getByText('5 / 2000')).toBeVisible();
	});

	it('Senden mit leerer Nachricht bleibt offen und zeigt den Fehler am Feld', async () => {
		render(Seite);
		render(Meldungen);
		await page.getByRole('button', { name: /^Fehler melden/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Fehler melden' });
		await dialog.getByRole('button', { name: 'Senden' }).click();
		await expect.element(dialog).toBeVisible();
		const nachricht = dialog.getByLabelText('Nachricht');
		await expect.element(nachricht).toHaveAttribute('aria-invalid', 'true');
		await expect.element(dialog.getByText('Bitte schreib eine Nachricht.')).toBeVisible();
		expect(meldungen.liste).toHaveLength(0);
	});

	it('mit Nachricht: Dialog schließt, Meldung „In der Testversion wird nichts verschickt.“', async () => {
		render(Seite);
		render(Meldungen);
		await page.getByRole('button', { name: /^Fehler melden/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Fehler melden' });
		await dialog.getByLabelText('Nachricht').fill('Der Kalender lädt nicht.');
		await dialog.getByRole('button', { name: 'Senden' }).click();
		await expect.element(dialog).not.toBeInTheDocument();
		await expect.element(page.getByRole('status').getByText(MELDUNG)).toBeVisible();
		expect(meldungen.liste.map((m) => m.text)).toEqual([MELDUNG]);
	});

	it('nach dem Senden startet das Formular wieder leer', async () => {
		render(Seite);
		await page.getByRole('button', { name: /^Feedback geben/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Feedback geben' });
		await dialog.getByLabelText('Betreff').fill('Anderer Betreff');
		await dialog.getByLabelText('Nachricht').fill('Schön!');
		await userEvent.click(dialog.getByRole('button', { name: 'Senden' }));
		await page.getByRole('button', { name: /^Feedback geben/ }).click();
		await expect.element(dialog.getByLabelText('Nachricht')).toHaveValue('');
		await expect
			.element(dialog.getByLabelText('Betreff'))
			.toHaveValue('Feedback zum Jungschar-Hub');
	});

	// Design-Runde 13.12.: vier Formen, jede mit denselben drei Knöpfen und Dialogen.
	for (const form of ['briefkasten', 'schreibtisch', 'gespraech', 'karten'] as const)
		it(`Form „${form}“: drei Knöpfe, „Kontaktanfrage“ öffnet den Dialog`, async () => {
			designSetzen('feedback', form);
			render(Seite);
			for (const name of [/^Feedback geben/, /^Fehler melden/, /^Kontaktanfrage/]) {
				const knopf = page.getByRole('button', { name });
				await expect.element(knopf).toBeVisible();
				await expect.element(knopf).toHaveAttribute('aria-haspopup', 'dialog');
			}
			await page.getByRole('button', { name: /^Kontaktanfrage/ }).click();
			await expect.element(page.getByRole('dialog', { name: 'Kontaktanfrage' })).toBeVisible();
			await expect
				.element(page.getByText(/In der Testversion wird nichts verschickt und nichts gespeichert/))
				.toBeVisible();
		});
});
