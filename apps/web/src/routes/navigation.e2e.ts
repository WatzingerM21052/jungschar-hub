import { alsLeitung, amHandy, expect, hauptnavigation, test } from '../lib/e2e-hilfen';

test('Handy: Aktivitäten führt zu Aktionen und Minis und bleibt dort aktiv', async ({ page }) => {
	test.skip(!amHandy(page), 'nur Handy');
	await page.goto('/');
	await hauptnavigation(page).getByRole('link', { name: 'Aktivitäten' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aktivitäten');
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Minis/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Minis');
	await expect(hauptnavigation(page).getByRole('link', { name: 'Aktivitäten' })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await page.goBack();
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Aktionen/ })
		.click();
	await expect(page).toHaveURL(/\/aktionen$/);
});

test('Handy: Menü zeigt Entdecken, für die Leitung auch Organisation', async ({ page }) => {
	test.skip(!amHandy(page), 'nur Handy');
	await page.goto('/');
	await hauptnavigation(page).getByRole('link', { name: 'Menü' }).click();
	await expect(page.getByRole('heading', { level: 2, name: 'Entdecken' })).toBeVisible();
	await expect(page.getByRole('heading', { level: 2, name: 'Organisation' })).toHaveCount(0);
	await alsLeitung(page);
	await hauptnavigation(page).getByRole('link', { name: 'Menü' }).click();
	await page
		.getByRole('main')
		.getByRole('link', { name: /Anmeldungen & Küche/ })
		.click();
	await expect(page).toHaveURL(/\/leitung\/aktionen$/);
	await expect(hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' })).toHaveAttribute(
		'aria-current',
		'page'
	);
});

test('Handy: Kopfleiste ohne Kontonamen, Hilfe & Schutz mit einem Tipp', async ({ page }) => {
	test.skip(!amHandy(page), 'nur Handy');
	await page.goto('/');
	const kopf = page.locator('.kopfleiste');
	await expect(kopf).toContainText('Jungschar-Hub');
	await expect(kopf).not.toContainText('Familie Berger');
	await kopf.getByRole('link', { name: 'Hilfe & Schutz' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hilfe & Schutz');
});

test('PC: /aktivitaeten ist erreichbar', async ({ page }) => {
	test.skip(amHandy(page), 'nur PC');
	// Die Fixture meldet bei jedem Seitenaufruf als Elternteil an.
	await page.goto('/aktivitaeten');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aktivitäten');
});
