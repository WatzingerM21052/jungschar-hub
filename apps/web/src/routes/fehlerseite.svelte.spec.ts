import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Fehler from './+error.svelte';

/*
 * Eigene Fehlerseite (User 28.11.): Wegweiser statt „404 Not Found“, seine
 * Schilder sind die Wege weiter.
 */
const zustand = vi.hoisted(() => ({ status: 404 }));
vi.mock('$app/state', () => ({
	page: {
		get status() {
			return zustand.status;
		},
		error: { message: 'Not Found' }
	}
}));

describe('Fehlerseite', () => {
	it('404: Wegweiser, klarer Satz und Link zur Startseite', async () => {
		zustand.status = 404;
		await render(Fehler);
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Hier geht’s nicht weiter' }))
			.toBeVisible();
		await expect.element(page.getByText('Diese Seite gibt es nicht.')).toBeVisible();
		await expect.element(page.getByRole('link', { name: 'Zur Startseite' })).toBeVisible();
		await expect.element(page.getByRole('link', { name: 'Kalender' })).toBeVisible();
		await expect.element(page.getByRole('link', { name: 'Ideenkiste' })).toBeVisible();
		expect(document.body.textContent).not.toContain('Not Found');
	});

	it('andere Fehler: eigener Satz', async () => {
		zustand.status = 500;
		await render(Fehler);
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Da ist etwas schiefgelaufen' }))
			.toBeVisible();
	});
});
