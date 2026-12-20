import { direktAls, expect, test } from '../lib/e2e-hilfen';

/* Block F1 (20.12.): Lagerbrief an der Aktion schreiben, Lücke füllen, verschicken. */
test('Elternbrief: an der Aktion anlegen, Telefon eintragen, verschicken', async ({ page }) => {
	await direktAls(page, 'leitung', '/aktionen/lager-2027');
	await page.getByRole('button', { name: 'Brief schreiben' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Entwurf anlegen' }).click();

	await expect(page.getByRole('heading', { level: 1 })).toHaveText(
		'Einladung zum Jungscharlager 2027'
	);
	await expect(page.getByText('Entwurf', { exact: true }).first()).toBeVisible();

	await page.getByRole('textbox', { name: /Telefon im Lager/ }).fill('0664 000 00 00');
	await page.getByRole('button', { name: 'Verschicken' }).click();
	const dialog = page.getByRole('dialog', { name: 'Brief verschicken?' });
	await expect(dialog.getByText('Alles ausgefüllt.')).toBeVisible();
	await dialog.getByRole('button', { name: 'Jetzt verschicken' }).click();
	await expect(page.getByText('Verschickt', { exact: true }).first()).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Gelesen', exact: true })).toBeVisible();
	await expect(page.locator('.lese-zahl')).toHaveText(/0\s+von\s+\d+\s+Famili/);
});

/* Familie: Brief in den Neuigkeiten, lesen, als gelesen markieren. */
test('Elternbrief: Familie liest und bestätigt', async ({ page }) => {
	await direktAls(page, 'eltern', '/neuigkeiten?filter=briefe');
	await page.getByRole('link', { name: /Willkommen im Jungscharjahr/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(
		'Willkommen im Jungscharjahr 2026/27'
	);
	await expect(page.getByRole('link', { name: 'Zur Foto-Zustimmung von Lena' })).toBeVisible();
	await page.getByRole('button', { name: 'Gelesen', exact: true }).click();
	await expect(page.getByText('Ihr habt den Brief als gelesen markiert.')).toBeVisible();
});
