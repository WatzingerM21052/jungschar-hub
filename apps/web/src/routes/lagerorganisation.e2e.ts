import { alsLeitung, expect, test } from '../lib/e2e-hilfen';

/* Block E2 (19.12.): vom Leitungsraum in die Lager-Organisation, Essen planen, Kassa buchen. */
test('Lager-Organisation: Karte im Leitungsraum, Mahlzeit planen, Einkauf, Buchung', async ({
	page
}) => {
	await alsLeitung(page);
	await page.getByRole('link', { name: /Lager-Organisation Jungscharlager 2027/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lager-Organisation');
	await expect(page.getByText(/8 von 21 Mahlzeiten geplant/)).toBeVisible();

	await page
		.getByRole('button', { name: /Mittagessen: noch offen/ })
		.first()
		.click();
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('combobox', { name: 'Gericht' }).click();
	await page.getByRole('option', { name: /Gemüsecurry/ }).click();
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByText(/9 von 21 Mahlzeiten geplant/)).toBeVisible();

	await page.getByText('Einkauf', { exact: true }).click();
	await expect(page.getByRole('heading', { name: /Obst & Gemüse/ })).toBeVisible();

	await page.getByText('Kassa', { exact: true }).click();
	await page.getByRole('button', { name: 'Buchung', exact: true }).click();
	await page.getByRole('dialog').getByRole('textbox', { name: /Wofür/ }).fill('Einkauf Bäckerei');
	await page
		.getByRole('dialog')
		.getByRole('textbox', { name: /Betrag/ })
		.fill('12,50');
	await page.getByRole('dialog').getByRole('button', { name: 'Buchen' }).click();
	await expect(page.getByText('Einkauf Bäckerei')).toBeVisible();
});
