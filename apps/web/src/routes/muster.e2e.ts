import { expect, test } from '@playwright/test';

/*
 * Musterseite (D1, Spez. §4; D2, Spez. §5): ohne Anmeldung erreichbar, lädt
 * bei 390 und 1440 px ohne Konsolenfehler und ohne seitliches Scrollen. Bewusst
 * `@playwright/test` direkt: geprüft wird der abgemeldete Aufruf.
 */
for (const [breite, hoehe] of [
	[390, 844],
	[1440, 900]
] as const) {
	test(`/muster bei ${breite} px: ohne Fehler, ohne seitliches Scrollen`, async ({ page }) => {
		const fehler: string[] = [];
		page.on('console', (m) => {
			if (m.type() === 'error') fehler.push(m.text());
		});
		page.on('pageerror', (e) => fehler.push(e.message));

		await page.setViewportSize({ width: breite, height: hoehe });
		await page.goto('/muster');
		await expect(page).toHaveURL(/\/muster$/);
		await expect(page.getByRole('heading', { level: 1, name: 'Bausteine' })).toBeVisible();
		await expect(page.getByRole('heading', { level: 2, name: 'Datumsmarken' })).toBeVisible();
		await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();

		// D2/D3: alle 14 Vignetten (mit den drei Kalendern) und beide Szenen sind geladen (nicht kaputt).
		await expect(page.getByRole('heading', { level: 2, name: 'Vignetten' })).toBeVisible();
		await expect(page.getByRole('heading', { level: 2, name: 'Szene' })).toBeVisible();
		const bilder = page.locator('.vignetten img, .szene img');
		await expect(bilder).toHaveCount(16);
		for (const bild of await bilder.all()) {
			await bild.scrollIntoViewIfNeeded();
			await expect
				.poll(() => bild.evaluate((b: HTMLImageElement) => b.complete && b.naturalWidth > 0))
				.toBe(true);
		}

		const { scroll, client } = await page.evaluate(() => ({
			scroll: document.documentElement.scrollWidth,
			client: document.documentElement.clientWidth
		}));
		expect(scroll).toBeLessThanOrEqual(client);

		// Der Dialog öffnet und schließt.
		await page.getByRole('button', { name: 'Dialog öffnen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Ich kann nicht' });
		await expect(dialog).toBeVisible();
		await dialog.getByRole('button', { name: 'Abbrechen' }).click();
		await expect(dialog).toBeHidden();

		expect(fehler).toEqual([]);
	});
}
