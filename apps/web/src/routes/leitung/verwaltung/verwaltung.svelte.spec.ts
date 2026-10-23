import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Zugriffsschutz der Verwaltung (Paket 5a Task 4): Eine GL sieht nur „Kein
 * Zugriff“. Als Komponententest, weil `page.goto` im E2E die Anmeldung auf
 * Elternteil zurücksetzen würde.
 */
describe('Verwaltung: Zugriff', () => {
	beforeEach(() => demoZuruecksetzen());

	it('GL (Katrin) sieht nur „Kein Zugriff“, keine Teile und keine Aktionen', async () => {
		demo.rolle = 'leitung';
		demo.ichId = 'p-katrin';

		await render(Seite, {} as never);

		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Verwaltung');
		await expect.element(page.getByText('Kein Zugriff')).toBeVisible();
		await expect
			.element(page.getByText('Diesen Bereich sehen nur Jungschar-Verantwortliche und Admin.'))
			.toBeVisible();
		expect(document.querySelector('[role="radiogroup"]')).toBeNull();
		expect(page.getByRole('button', { name: 'Gruppe anlegen' }).elements()).toHaveLength(0);
	});

	it('Verantwortliche (Theresa) sieht die Teile und „Gruppe anlegen“', async () => {
		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa';

		await render(Seite, {} as never);

		await expect.element(page.getByRole('radio', { name: 'Gruppen' })).toBeChecked();
		await expect.element(page.getByRole('radio', { name: 'Anfragen (1)' })).toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: 'Gruppe anlegen' })).toBeVisible();
		expect(document.body.textContent).not.toContain('Kein Zugriff');
	});
});
