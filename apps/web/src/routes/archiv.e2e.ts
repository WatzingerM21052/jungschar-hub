import { direktAls, expect, test } from '../lib/e2e-hilfen';

/**
 * Seitenweites Archiv (Entscheidung 28.11., Issue #146; seit Designplan
 * 29.11. eigene Seite „Archiv“): Was erledigt oder gelöscht wird, steht dort
 * mit Suche. Auf den Seiten führt nur ein leises Uhr-Symbol im Seitenkopf hin.
 */
test('Fundbüro: ausgetragenes Stück steht im Archiv, ohne Foto', async ({ page }) => {
	await direktAls(page, 'leitung', '/fundbuero');
	// Fundbüro v3: Antippen öffnet die Detailansicht mit allen Aktionen.
	await page.getByRole('button', { name: /^Trinkflasche/ }).click();
	await page.getByRole('button', { name: 'Abgeholt, austragen' }).click();
	await expect(page.getByRole('button', { name: /^Trinkflasche/ })).toHaveCount(0);

	// Keine Archiv-Leiste mehr auf der Seite, nur das Symbol im Seitenkopf.
	await expect(page.locator('details.archiv')).toHaveCount(0);
	await page.getByRole('link', { name: 'Archiv: Fundbüro' }).click();
	await expect(page).toHaveURL(/\/archiv$/);
	// Zeitstrahl (Standard seit 13.12.): nur der Bereich vom Link ist eingeblendet.
	const filter = page.getByRole('group', { name: 'Bereiche zeigen' });
	await expect(filter.getByRole('button', { name: /^Fundbüro/ })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(filter.getByRole('button', { name: /^Termine/ })).toHaveAttribute(
		'aria-pressed',
		'false'
	);

	const archiv = page.getByRole('region', { name: 'Archiv', exact: true });
	await expect(archiv.getByRole('listitem')).toHaveCount(1);
	await expect(archiv.getByRole('listitem')).toContainText('Trinkflasche');
	await expect(archiv.getByRole('listitem')).toContainText('ausgetragen von');
	await expect(archiv.getByRole('img')).toHaveCount(0);
});

test('Kalender: Archiv mit Suche', async ({ page }) => {
	await direktAls(page, 'eltern', '/kalender');
	await page.getByRole('link', { name: 'Archiv: Termine' }).click();
	const archiv = page.getByRole('region', { name: 'Archiv', exact: true });
	const suche = archiv.getByRole('searchbox', { name: 'Archiv durchsuchen' });
	await suche.fill('herbstausflug');
	await expect(archiv.getByRole('listitem')).toHaveCount(1);
	await expect(archiv.getByRole('listitem')).toContainText('Herbstausflug Tierpark');
	await suche.fill('gibt es nicht');
	await expect(archiv.getByRole('status')).toHaveText('Nichts gefunden.');
});

test('Archiv: Zeitstrahl blendet Bereiche ein und aus, Infos nur für Familie und Leitung', async ({
	page
}) => {
	await direktAls(page, 'eltern', '/archiv');
	await expect(page.getByRole('heading', { level: 1, name: 'Archiv' })).toBeVisible();
	const filter = page.getByRole('group', { name: 'Bereiche zeigen' });
	for (const name of ['Termine', 'Aktionen', 'Infos', 'Galerie', 'Fundbüro'])
		await expect(filter.getByRole('button', { name: new RegExp(`^${name}`) })).toHaveCount(1);
	await filter.getByRole('button', { name: /^Termine/ }).click();
	await expect(filter.getByRole('button', { name: /^Termine/ })).toHaveAttribute(
		'aria-pressed',
		'false'
	);
});

test('Archiv: Reiter (Design-Werkstatt) wechselt Bereiche', async ({ page }) => {
	await direktAls(page, 'eltern', '/archiv');
	await page.evaluate(() => localStorage.setItem('jh.design.archiv', 'reiter'));
	await page.reload();
	await page.getByRole('radio', { name: 'Aktionen' }).check();
	await expect(page.getByRole('region', { name: 'Aktionen im Archiv' })).toBeVisible();
});
