import { direktAls, expect, test } from '../lib/e2e-hilfen';

/* Block F2 (20.12.): Elternabend planen, Punkt ergänzen, Einladung verschicken. */
test('Elternabend: planen, Tagesordnung ergänzen, einladen', async ({ page }) => {
	await direktAls(page, 'leitung', '/leitung/elternbriefe?ansicht=elternabende');
	await expect(page.getByRole('link', { name: 'Elternabend der Füchse' })).toBeVisible();

	await page.getByRole('button', { name: 'Elternabend planen' }).first().click();
	const plan = page.getByRole('dialog', { name: 'Elternabend planen' });
	await plan.getByRole('textbox', { name: 'Titel' }).fill('Elternabend vor dem Lager');
	await plan.getByLabel('Tag').fill('2027-06-15');
	await plan.getByRole('button', { name: 'Planen' }).click();

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Elternabend vor dem Lager');
	await expect(page.locator('.punkte > li')).toHaveCount(4);

	await page.getByRole('button', { name: 'Punkt', exact: true }).click();
	const punkt = page.getByRole('dialog', { name: 'Punkt hinzufügen' });
	await punkt.getByRole('textbox', { name: /Worum geht es/ }).fill('Packliste und Anreise');
	await punkt.getByRole('textbox', { name: /Dauer in Minuten/ }).fill('20');
	await punkt.getByRole('button', { name: 'Hinzufügen' }).click();
	await expect(page.locator('.punkte > li')).toHaveCount(5);
	await expect(page.locator('.punkte > li').last()).toContainText('Packliste und Anreise');

	await page.getByRole('button', { name: 'Einladung schreiben' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Einladung zum Elternabend');
	await expect(page.locator('.art-tagesordnung').first()).toContainText('Packliste und Anreise');
	await page.getByRole('button', { name: 'Verschicken' }).click();
	const senden = page.getByRole('dialog', { name: 'Brief verschicken?' });
	await senden.getByRole('button', { name: 'Jetzt verschicken' }).click();
	await expect(page.getByText('Verschickt', { exact: true }).first()).toBeVisible();
});

/* Familie sagt in der Einladung zu, mit Rückgängig. */
test('Elternabend: Familie sagt zu und wieder zurück', async ({ page }) => {
	await direktAls(page, 'eltern', '/neuigkeiten/brief/b-elternabend');
	await expect(page.getByText('Kommst du?')).toBeVisible();
	await page.getByRole('button', { name: 'Wir kommen', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Wir kommen', exact: true })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(page.getByText('Zusage gespeichert.')).toBeVisible();
	await page.getByRole('button', { name: 'Rückgängig' }).click();
	await expect(page.getByRole('button', { name: 'Wir kommen', exact: true })).toHaveAttribute(
		'aria-pressed',
		'false'
	);
});

/* Am Abend: Notiz zu einem Punkt, daraus das Protokoll als Brief. */
test('Elternabend: Notiz schreiben, Protokoll als Brief', async ({ page }) => {
	await direktAls(page, 'leitung', '/leitung/elternabend/ea-fruehjahr');
	await expect(page.getByRole('button', { name: 'Protokoll als Brief' })).toBeDisabled();

	await page.getByRole('button', { name: 'Notizen zu Das Lager im Sommer' }).click();
	await page
		.getByRole('textbox', { name: 'Notiz zu Das Lager im Sommer' })
		.fill('Lager vom 12. bis 18. Juli');
	await page.getByRole('button', { name: 'Notiz speichern' }).click();
	await expect(page.locator('.notiz-text')).toHaveText('Lager vom 12. bis 18. Juli');

	await page.getByRole('button', { name: 'Protokoll als Brief' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(
		'Protokoll: Elternabend der Füchse'
	);
	await expect(page.locator('.blatt').first()).toContainText('Lager vom 12. bis 18. Juli');
});
