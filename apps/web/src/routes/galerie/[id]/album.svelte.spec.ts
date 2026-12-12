import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/* Albumansicht mit Bildbetrachter (Entwurfsrunde 30.11.). */
const zeigen = (id: string) => render(Seite, { data: { id }, params: { id } } as never);

describe('Album und Bildbetrachter', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		// Ohne View Transition: Chromium bringt die Testseite zum Absturz, wenn sie im
		// Test-iframe parallel zu anderen Testdateien mit showModal zusammentrifft
		// (CI #194). Die App selbst läuft nie in so einem iframe.
		Object.defineProperty(document, 'startViewTransition', {
			value: undefined,
			configurable: true
		});
	});
	afterEach(() => {
		delete (document as { startViewTransition?: unknown }).startViewTransition;
	});

	it('zeigt so viele Kacheln wie das Album Fotos hat', async () => {
		anmelden('leitung');
		zeigen('erntedank');
		await expect.element(page.getByRole('heading', { level: 1, name: 'Erntedank' })).toBeVisible();
		expect(document.querySelectorAll('.kachel')).toHaveLength(18);
	});

	it('öffnet den Betrachter, blättert mit Pfeiltasten und springt über den Streifen', async () => {
		anmelden('leitung');
		zeigen('erntedank');
		await page.getByRole('button', { name: /^Foto 2 von 18 öffnen/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Fotos: Erntedank' });
		await expect.element(dialog.getByText('2 von 18')).toBeVisible();
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(dialog.getByText('3 von 18')).toBeVisible();
		await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}');
		await expect.element(dialog.getByText('18 von 18')).toBeVisible();
		await dialog.getByRole('button', { name: 'Foto 5', exact: true }).click();
		await expect.element(dialog.getByText('5 von 18')).toBeVisible();
		await dialog.getByRole('button', { name: 'Bildbetrachter schließen' }).click();
		await expect.element(dialog).not.toBeInTheDocument();
	});

	it('Familien sehen ein Album „Nur wer dabei war“ nicht', async () => {
		anmelden('eltern');
		zeigen('start');
		await expect
			.element(page.getByText('Dieses Album ist nicht für dich freigegeben'))
			.toBeVisible();
		expect(document.querySelectorAll('.kachel')).toHaveLength(0);
	});
});
