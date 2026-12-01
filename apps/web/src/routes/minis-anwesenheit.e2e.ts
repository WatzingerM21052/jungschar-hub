import { direktAls, expect, test } from '../lib/e2e-hilfen';

/**
 * Rework P9f1 (Spez. §6): „Wer war da?“, Gerechtigkeit und Suche mit dem
 * echten Datum. Die Demo legt die Gottesdienste relativ zu heute an: die der
 * letzten 7 Tage sind offen, beim jüngsten springt Elias (Obermini, Konto
 * „Mitglied ab 18“) bestätigt ein. Der Demo-Zustand lebt nur im Tab.
 */
test('Leitung hakt ab: die Zeile verschwindet aus „Bitte erledigen“ (P9f1)', async ({ page }) => {
	await direktAls(page, 'minis', '/leitung/minis');
	const zeilen = page.getByRole('listitem').filter({ hasText: 'Wer war da?' });
	await expect(zeilen.first()).toBeVisible();
	const vorher = await zeilen.count();
	await expect(zeilen.first()).toContainText('noch offen');

	await zeilen.first().getByRole('button', { name: 'Abhaken' }).click();
	const d = page.getByRole('dialog', { name: /^Wer war da\? · / });
	await expect(d).toBeVisible();
	await d.getByRole('button', { name: 'Alle da' }).click();
	await expect(d.getByRole('button', { name: /, nicht da$/ })).toHaveCount(0);
	await d.getByRole('button', { name: 'Speichern' }).click();

	await expect(page.getByRole('status').getByText(/^Eingetragen: \d+ von \d+ da\.$/)).toBeVisible();
	await expect(zeilen).toHaveCount(vorher - 1);
});

test('Obermini hakt auf /minis ab und sieht „Danke, eingetragen“ (P9f1)', async ({ page }) => {
	await direktAls(page, 'mitglied', '/minis');
	const knopf = page.getByRole('button', { name: 'Wer war da? Abhaken' }).first();
	await expect(knopf).toBeVisible();
	await knopf.click();
	const d = page.getByRole('dialog', { name: /^Wer war da\? · / });
	await expect(d).toBeVisible();
	// Nur die Minis dieses Gottesdienstes, keine weiteren.
	await expect(d.getByRole('button', { name: 'Jemand anderer war auch da' })).toHaveCount(0);
	await d.getByRole('button', { name: /^Elias, nicht da$/ }).click();
	await expect(d.getByRole('button', { name: /^Elias, da$/ })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await d.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByText('Danke, eingetragen')).toBeVisible();
});

test('Leitung: „Wann ist … dran?“ im Plan hebt die Wochen hervor (P9f1)', async ({ page }) => {
	await direktAls(page, 'minis', '/leitung/minis');
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	const feld = page.getByRole('combobox', { name: 'Wann ist … dran?' });
	await feld.fill('Elias');
	const satz = page.getByText(/^Elias ist \d+× dran/);
	await expect(satz).toBeVisible();
	await expect(page.locator('.woche.gesucht').first()).toContainText('Elias');
	await page.getByRole('button', { name: 'Suche löschen' }).click();
	await expect(page.locator('.woche.gesucht')).toHaveCount(0);
});

test('Leitung: Reiter „Minis“ zeigt die Dienste je Mini mit Wort (P9f1)', async ({ page }) => {
	await direktAls(page, 'minis', '/leitung/minis');
	await page.getByRole('radio', { name: 'Minis', exact: true }).check();
	await expect(page.getByText(/^Gezählt werden die Gottesdienste/)).toBeVisible();
	// User 30.11.: Karten sind kompakt, die Dienste stehen im Detail-Dialog des Minis.
	await page.getByRole('region', { name: 'Alle Minis' }).locator('button.oeffnen').first().click();
	const detail = page.locator('dialog[open]').last();
	await expect(detail.getByText(/\d+ Dienste? in 12 Monaten/)).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.locator('dialog[open]')).toHaveCount(0);
	await page.getByRole('button', { name: 'Seltener zuerst' }).click();
	await expect(page.getByRole('button', { name: 'Seltener zuerst' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
});
