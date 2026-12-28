import type { Page } from '@playwright/test';
import { amHandy, direktAls, expect, test } from '../lib/e2e-hilfen';

/* Suche im Kopf jeder Seite (Entscheidung 0030). */
async function suchen(page: Page, wort: string) {
	const feld = page.getByRole('combobox', { name: 'Suchen', exact: true });
	if (amHandy(page)) await page.getByRole('button', { name: 'Suche öffnen' }).click();
	else {
		// Das Kürzel gilt erst, wenn die Seite steht.
		await expect(feld).toBeVisible();
		await page.keyboard.press('Control+k');
	}
	await expect(feld).toBeFocused();
	await feld.pressSequentially(wort);
	return feld;
}

test('Familie: tippen und Enter führt zur Aktion', async ({ page }) => {
	await direktAls(page, 'eltern', '/');
	const feld = await suchen(page, 'jungscharlager');
	await expect(page.getByRole('option', { name: /Jungscharlager 2027/ })).toBeVisible();
	await feld.press('Enter');
	await expect(page).toHaveURL(/\/aktionen\/[^/]+$/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Jungscharlager');
});

test('Termin öffnet sich auch, wenn der Kalender schon offen ist', async ({ page }) => {
	await direktAls(page, 'eltern', '/kalender');
	for (let i = 0; i < 2; i++) {
		await suchen(page, 'gruppenstunde');
		await page
			.getByRole('group', { name: /^Termine und Aktionen/ })
			.getByRole('option')
			.first()
			.click();
		await expect(page).toHaveURL(/\/kalender/);
		const termin = page.getByRole('dialog');
		await expect(termin).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(termin).toBeHidden();
	}
});

test('Leitung: ein Kind finden und sein Stammblatt öffnen', async ({ page }) => {
	await direktAls(page, 'admin', '/leitung');
	await suchen(page, 'an');
	await page
		.getByRole('group', { name: /^Kinder/ })
		.getByRole('option')
		.first()
		.click();
	await expect(page).toHaveURL(/\/leitung\/gruppe\/[^/]+$/);
});
