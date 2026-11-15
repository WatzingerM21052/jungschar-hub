import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import { wortschatz } from '#lib/wortschatz.ts';
import Erklaerung from './Erklaerung.svelte';

/*
 * Design-Runde B2 §2.1: ⓘ hinter einem Begriff, öffnet ein natives <dialog>
 * mit Name und Erklärung aus dem Wortschatz. Schließen mit „Verstanden“, Esc
 * oder Tipp auf den Hintergrund, danach Fokus zurück auf den Auslöser.
 */
const offenerDialog = () => document.querySelector('dialog[open]');

describe('Erklaerung (ⓘ)', () => {
	it('ⓘ hat die Bezeichnung „Was heißt …?“ und mindestens 44 × 44 px', async () => {
		await render(Erklaerung, { begriff: 'erlaubnisse' });
		const knopf = page.getByRole('button', { name: 'Was heißt „Erlaubnisse“?' });
		await expect.element(knopf).toBeVisible();
		const r = knopf.element().getBoundingClientRect();
		expect(r.width).toBeGreaterThanOrEqual(44);
		expect(r.height).toBeGreaterThanOrEqual(44);
		expect(offenerDialog()).toBeNull();
	});

	it('Klick öffnet den Dialog mit Name und Erklärung, „Verstanden“ schließt, Fokus zurück', async () => {
		await render(Erklaerung, { begriff: 'erlaubnisse' });
		const knopf = page.getByRole('button', { name: 'Was heißt „Erlaubnisse“?' });
		await knopf.click();
		const dialog = page.getByRole('dialog', { name: 'Erlaubnisse' });
		await expect.element(dialog).toBeVisible();
		expect(offenerDialog()).not.toBeNull();
		await expect.element(dialog.getByText(wortschatz.erlaubnisse.erklaerung)).toBeVisible();

		await dialog.getByRole('button', { name: 'Verstanden' }).click();
		await expect.poll(offenerDialog).toBeNull();
		await expect.poll(() => document.activeElement).toBe(knopf.element());
	});

	it('Tastatur: Enter öffnet, Esc schließt, Fokus zurück', async () => {
		await render(Erklaerung, { begriff: 'einwilligungen' });
		const knopf = page.getByRole('button', { name: 'Was heißt „Einwilligungen“?' });
		(knopf.element() as HTMLElement).focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(offenerDialog).not.toBeNull();
		await userEvent.keyboard('{Escape}');
		await expect.poll(offenerDialog).toBeNull();
		await expect.poll(() => document.activeElement).toBe(knopf.element());
	});

	it('Tipp auf den Hintergrund schließt', async () => {
		await render(Erklaerung, { begriff: 'erlaubnisse' });
		await page.getByRole('button', { name: 'Was heißt „Erlaubnisse“?' }).click();
		const dialog = offenerDialog() as HTMLDialogElement;
		expect(dialog).not.toBeNull();
		dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await expect.poll(offenerDialog).toBeNull();
	});

	it('freier Titel und Text statt Wortschatz-Eintrag', async () => {
		await render(Erklaerung, { titel: 'Kleingruppe', text: 'Lena darf in der Kleingruppe gehen.' });
		await page.getByRole('button', { name: 'Was heißt „Kleingruppe“?' }).click();
		const dialog = page.getByRole('dialog', { name: 'Kleingruppe' });
		await expect.element(dialog.getByText('Lena darf in der Kleingruppe gehen.')).toBeVisible();
	});

	it('eigener Auslöser öffnet den Dialog ohne ⓘ', async () => {
		const ausloeser = createRawSnippet((oeffnen: () => () => void) => ({
			render: () => '<button type="button">Obermini</button>',
			setup: (el) => {
				el.addEventListener('click', () => oeffnen()());
			}
		}));
		await render(Erklaerung, { titel: 'Obermini', text: 'Ein erfahrener Mini.', ausloeser });
		expect(page.getByRole('button', { name: /Was heißt/ }).elements()).toHaveLength(0);
		const chip = page.getByRole('button', { name: 'Obermini' });
		await chip.click();
		await expect.element(page.getByRole('dialog', { name: 'Obermini' })).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.poll(offenerDialog).toBeNull();
		await expect.poll(() => document.activeElement).toBe(chip.element());
	});
});
