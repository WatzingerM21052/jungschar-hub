import { expect, test } from '../lib/e2e-hilfen';

/**
 * Rework P9e2: Die App startet ohne Netz. Nur hier ist der Service Worker
 * erlaubt (playwright.config.ts blockt ihn sonst), damit die übrigen Tests
 * einander nicht über den Speicher beeinflussen.
 */
test.use({ serviceWorkers: 'allow' });

test('ohne Netz: Startseite, Minis-Plan und Marke „Offline“ (P9e2)', async ({ page, context }) => {
	await page.goto('/');
	// Bereit heißt: installiert, aktiv und für diese Seite zuständig.
	await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
		if (!navigator.serviceWorker.controller)
			await new Promise((fertig) =>
				navigator.serviceWorker.addEventListener('controllerchange', fertig, { once: true })
			);
	});

	await context.setOffline(true);
	await page.reload();
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Offline. Was heißt das?' })).toBeVisible();

	// Tiefer Einstieg ohne Netz: Der Seitenaufruf kommt aus dem Speicher.
	await page.goto('/minis');
	await expect(page.getByRole('heading', { level: 1, name: /Minis/ })).toBeVisible();
	await expect(page.getByRole('button', { name: 'In meinen Kalender' })).toBeVisible();

	await page.goto('/einstellungen');
	await expect(page.getByRole('heading', { name: 'App installieren' })).toBeVisible();

	await page.getByRole('button', { name: 'Offline. Was heißt das?' }).click();
	await expect(page.getByRole('dialog')).toContainText('keine Internetverbindung');

	await context.setOffline(false);
	await expect(page.getByRole('button', { name: 'Offline. Was heißt das?' })).toHaveCount(0);
});
