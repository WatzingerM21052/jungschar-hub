import { direktAls, expect, test } from '../lib/e2e-hilfen';

/**
 * Seitenweites Archiv (Entscheidung 28.11., Issue #146): Was erledigt oder
 * gelöscht wird, steht eingeklappt im „Archiv“ beim Ding selbst, mit Suche.
 */
test('Fundbüro: ausgetragenes Stück steht im Archiv, ohne Foto', async ({ page }) => {
	await direktAls(page, 'leitung', '/fundbuero');
	await page.getByRole('button', { name: 'Weitere Aktionen: Trinkflasche' }).click();
	await page.getByRole('button', { name: 'Abgeholt, austragen' }).click();
	await expect(page.getByRole('heading', { name: 'Trinkflasche' })).toHaveCount(0);

	const archiv = page.locator('details.archiv');
	await archiv.getByText('Archiv', { exact: true }).click();
	await expect(archiv.getByRole('listitem')).toHaveCount(1);
	await expect(archiv.getByRole('listitem')).toContainText('Trinkflasche');
	await expect(archiv.getByRole('listitem')).toContainText('ausgetragen von');
	await expect(archiv.getByRole('img')).toHaveCount(0);
});

test('Kalender: Archiv mit Suche', async ({ page }) => {
	await direktAls(page, 'eltern', '/kalender');
	const archiv = page.locator('details.archiv');
	await archiv.getByText('Archiv', { exact: true }).click();
	const suche = archiv.getByRole('searchbox', { name: 'Archiv durchsuchen' });
	await suche.fill('herbstausflug');
	await expect(archiv.getByRole('listitem')).toHaveCount(1);
	await expect(archiv.getByRole('listitem')).toContainText('Herbstausflug Tierpark');
	await suche.fill('gibt es nicht');
	await expect(archiv.getByRole('status')).toHaveText('Nichts gefunden.');
});
