import { amHandy, expect, test } from '../lib/e2e-hilfen';

/* Einstellungen in vier Bereichen (24.12.). */
test('Am Handy öffnet ein Tipp den Bereich, Zurück führt zur Liste', async ({ page }) => {
	test.skip(!amHandy(page), 'Am PC steht beides nebeneinander.');
	await page.goto('/einstellungen');
	const liste = page.getByRole('navigation', { name: 'Bereiche der Einstellungen' });
	await liste.getByRole('link', { name: /^Benachrichtigungen/ }).click();
	await expect(page.getByRole('heading', { level: 2, name: 'Benachrichtigungen' })).toBeVisible();
	await expect(liste).toBeHidden();
	await page.goBack();
	await expect(liste).toBeVisible();
	await liste.getByRole('link', { name: /^Aussehen/ }).click();
	await page.getByRole('link', { name: 'Alle Einstellungen' }).click();
	await expect(liste).toBeVisible();
});

test('Schriftgröße gilt überall, bleibt nach dem Neuladen und sprengt nichts', async ({ page }) => {
	await page.goto('/einstellungen#aussehen');
	const groesse = () =>
		page
			.getByRole('heading', { level: 1 })
			.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
	const vorher = await groesse();
	await page.getByRole('radio', { name: 'Sehr groß' }).check({ force: true });
	await expect.poll(groesse).toBeCloseTo(vorher * 1.25, 0);
	for (const pfad of ['/', '/kalender', '/spiele', '/minis', '/konto', '/einstellungen']) {
		await page.goto(pfad);
		await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
		await expect(page.locator('html')).toHaveAttribute('data-schrift', 'sehr-gross');
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
			pfad
		).toBeLessThanOrEqual(0);
	}
});
