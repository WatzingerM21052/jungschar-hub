import { expect, test, type Page } from '@playwright/test';

/** Rollenwechsel wie in der Testversion: über „Mehr“ (Handy) bzw. die Seitenleiste (PC). */
async function alsLeitung(page: Page, handy: boolean) {
	if (handy) {
		await page.goto('/mehr');
		await page.getByRole('radio', { name: 'Leitung' }).check();
		await page.getByRole('link', { name: /Leitungsbereich/ }).click();
	} else {
		await page.goto('/');
		await page
			.getByRole('navigation', { name: 'Hauptnavigation' })
			.locator('visible=true')
			.getByRole('radio', { name: 'Leitung' })
			.check();
		await page
			.getByRole('navigation', { name: 'Hauptnavigation' })
			.locator('visible=true')
			.getByRole('link', { name: 'Übersicht' })
			.last()
			.click();
	}
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Übersicht');
}

test('Leitung: Rollenwechsel öffnet den Bereich mit Kennzahlen und Aufgaben', async ({
	page
}, info) => {
	await alsLeitung(page, info.project.name === 'handy');
	await expect(page.getByRole('list', { name: 'Kennzahlen' })).toContainText(
		'Tausche zu bestätigen'
	);
	await expect(page.getByRole('link', { name: /1 Tausch wartet auf Bestätigung/ })).toBeVisible();
});

test('Leitung: Tausch bestätigen ändert den Dienstplan', async ({ page }) => {
	await page.goto('/leitung/minis');
	await expect(page.getByRole('heading', { name: 'Hanna übernimmt für Elias' })).toBeVisible();

	// Abbrechen ändert nichts.
	await page.getByRole('button', { name: 'Tausch bestätigen' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
	await expect(page.getByRole('heading', { name: 'Hanna übernimmt für Elias' })).toBeVisible();

	await page.getByRole('button', { name: 'Tausch bestätigen' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Tausch bestätigen' }).click();
	await expect(page.getByText('Nichts zu bestätigen')).toBeVisible();

	await page.getByRole('radio', { name: 'Dienstplan bearbeiten' }).check();
	const plan = page.getByRole('region', { name: '30. Sonntag im Jahreskreis' });
	await expect(plan.getByRole('listitem').filter({ hasText: 'Weihrauchfass' })).toContainText(
		'Hanna'
	);
});

test('Leitung: freien Dienst einteilen, doppelt Eingeteilte sind gesperrt', async ({ page }) => {
	await page.goto('/leitung/minis');
	await page.getByRole('radio', { name: 'Dienstplan bearbeiten' }).check();
	await page.getByRole('button', { name: /Schiffchen am .* einteilen/ }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByRole('option', { name: 'Mia (schon eingeteilt)' })).toHaveAttribute(
		'disabled'
	);
	await dialog.getByRole('combobox').selectOption('Paul');
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	const plan = page.getByRole('region', { name: '29. Sonntag im Jahreskreis' });
	await expect(plan.getByRole('listitem').filter({ hasText: 'Schiffchen' })).toContainText('Paul');
});

test('Leitung: zurück auf „Familie“ verlässt den Bereich', async ({ page }, info) => {
	await alsLeitung(page, info.project.name === 'handy');
	const schalter =
		info.project.name === 'handy'
			? page.getByRole('link', { name: 'Mehr' })
			: page.getByRole('navigation', { name: 'Hauptnavigation' }).locator('visible=true');
	if (info.project.name === 'handy') {
		await schalter.click();
		await page.getByRole('radio', { name: 'Familie' }).check();
		await expect(page.getByRole('link', { name: /Leitungsbereich/ })).toHaveCount(0);
	} else {
		await schalter.getByRole('radio', { name: 'Familie' }).check();
		await expect(page).toHaveURL(/\/$/);
		await expect(schalter.getByRole('link', { name: 'Dienstplan' })).toHaveCount(0);
	}
});
