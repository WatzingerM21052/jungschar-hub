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

/* 20.12.: Kategorien der Kassa je Lager umbenennen, ausblenden, neu anlegen. */
test('Lager-Organisation: Kassa-Kategorien selbst einstellen', async ({ page }) => {
	await alsLeitung(page);
	await page.getByRole('link', { name: /Lager-Organisation Jungscharlager 2027/ }).click();
	await page.getByText('Kassa', { exact: true }).click();

	await page.getByRole('button', { name: 'Kategorien', exact: true }).click();
	const dialog = page.getByRole('dialog', { name: 'Kategorien der Kassa' });
	const namen = dialog.getByRole('textbox', { name: /Name der Kategorie/ });
	await expect(namen).toHaveCount(7);
	await namen.nth(5).fill('Unterkunft');
	await dialog.getByRole('button', { name: 'Weitere Aktionen: Programm' }).click();
	await dialog.getByRole('button', { name: 'Ausblenden', exact: true }).click();
	await dialog.getByRole('button', { name: 'Für Ausgaben' }).click();
	await namen.nth(7).fill('Getränke');
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByText('Kategorien gespeichert.')).toBeVisible();

	// Der alte Beleg zeigt den neuen Namen, Programm steht nicht mehr zur Wahl.
	await expect(page.locator('.beleg', { hasText: 'Anzahlung Lagerhaus' })).toContainText(
		'Unterkunft'
	);
	await page.getByRole('button', { name: 'Buchung', exact: true }).click();
	const buchung = page.getByRole('dialog', { name: 'Neue Buchung' });
	await buchung.getByRole('textbox', { name: /Wofür/ }).fill('Saft und Sirup');
	await buchung.getByRole('textbox', { name: /Betrag/ }).fill('18,90');
	await buchung.getByRole('combobox', { name: 'Kategorie' }).click();
	await expect(page.getByRole('option', { name: 'Programm' })).toHaveCount(0);
	await page.getByRole('option', { name: 'Getränke' }).click();
	await buchung.getByRole('button', { name: 'Buchen' }).click();
	await expect(page.locator('.beleg', { hasText: 'Saft und Sirup' })).toContainText('Getränke');
});
