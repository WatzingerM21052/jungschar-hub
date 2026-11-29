import { direktAls, expect, test } from '../lib/e2e-hilfen';

/**
 * P9f2c (#145) in der echten App: Plan nachträglich ändern, Überblick
 * klickbar, Mini im Team-Dialog verschieben. Die Einzelheiten prüfen die
 * Komponententests; hier geht es um den Weg durch die Oberfläche ohne
 * Neuladen (der Demo-Zustand lebt nur im Tab).
 */

/** Fester Stichtag wie in minis-dialoge.e2e: mitten im Demo-Prüffenster. */
const STICHTAG = new Date(2026, 10, 22, 7, 0);

test.beforeEach(async ({ page }) => {
	await page.clock.setFixedTime(STICHTAG);
});

test('Plan: künftige Woche über ⋯ ändern, Marke „geändert“; laufende Woche ohne ⋯', async ({
	page
}) => {
	await direktAls(page, 'minis', '/leitung/minis');
	await page.getByRole('radio', { name: 'Plan', exact: true }).click();
	// User 30.11.: Die Erklärung steht hinter „Plan ändern ⓘ“.
	await page.getByRole('button', { name: 'Was heißt „Plan ändern“?' }).click();
	await expect(
		page.getByRole('dialog', { name: 'Plan ändern' }).getByText(/über die drei Punkte an der Woche/)
	).toBeVisible();
	await page.keyboard.press('Escape');

	const menues = page.getByRole('button', { name: /^Weitere Aktionen: Woche ab / });
	await expect(menues.first()).toBeVisible();
	// Die laufende Woche (ab 22.11.) hat kein ⋯.
	await expect(
		page.getByRole('button', { name: /^Weitere Aktionen: Woche ab So\., 22\. Nov/ })
	).toHaveCount(0);

	await menues.first().click();
	await page.getByRole('button', { name: 'Woche ändern …' }).click();
	const dialog = page.locator('dialog[open]').last();
	await expect(dialog.getByText(/bekommen eine\s+Meldung in der Glocke/)).toBeVisible();
	await dialog.getByRole('switch', { name: /Woche für alle/ }).click();
	await dialog.getByRole('button', { name: 'Übernehmen' }).click();
	await expect(dialog).toBeHidden();
	await expect(page.locator('.geaendert-marke')).toHaveCount(1);
});

test('Minis: Überblick klickbar, Mini in ein anderes Team und zurück', async ({ page }) => {
	await direktAls(page, 'minis', '/leitung/minis');
	await page.getByRole('radio', { name: /^Minis/ }).click();
	const ueberblick = page.getByRole('complementary', { name: 'Überblick' });
	await ueberblick.getByRole('region', { name: 'Teams' }).getByRole('button').first().click();

	const d = page.locator('dialog[open]').last();
	await expect(d.getByRole('heading', { level: 2, name: /^Team \d+$/ })).toBeVisible();
	const bereich = d.getByRole('region', { name: 'In ein anderes Team' });
	await expect(bereich.getByText(/Gilt für die Wochen von/)).toBeVisible();

	const mini = d.getByRole('combobox', { name: 'Mini' });
	const wahl = await mini
		.locator('option')
		.evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter(Boolean));
	await mini.selectOption(wahl[0]);
	const ziel = d.getByRole('combobox', { name: 'Neues Team' });
	const ziele = await ziel
		.locator('option')
		.evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter(Boolean));
	await ziel.selectOption(ziele[0]);
	await d.getByRole('button', { name: 'Verschieben' }).click();
	await expect(d.getByRole('status')).toContainText(`jetzt in Team ${ziele[0]}.`);
	await d.getByRole('button', { name: 'Rückgängig' }).click();
	await expect(d.getByRole('status')).toContainText('Rückgängig gemacht.');
	await d.getByRole('button', { name: 'Fertig' }).click();
	await expect(d).toBeHidden();
});

test('Ohne Minis-Recht (Katrin): kein Zugriff auf den Dienstplan, also kein ⋯', async ({
	page
}) => {
	await direktAls(page, 'leitung', '/leitung/minis');
	await expect(page.getByText('Kein Zugriff')).toBeVisible();
	await expect(page.getByRole('button', { name: /^Weitere Aktionen: Woche ab / })).toHaveCount(0);
});

test('Abmelden: Meldung verdeckt die geänderte Zeile nicht, Fokus auf „Zurückziehen“', async ({
	page
}) => {
	await direktAls(page, 'eltern', '/minis');
	const knopf = page
		.getByRole('main')
		.getByRole('button', { name: /^Jonas kann nicht: / })
		.first();
	await knopf.scrollIntoViewIfNeeded();
	await knopf.click();
	await page
		.locator('dialog[open]')
		.last()
		.getByRole('button', { name: 'Abmelden', exact: true })
		.click();

	const zurueck = page.getByRole('button', { name: /^Abmeldung von Jonas für .* zurückziehen$/ });
	await expect(zurueck).toBeFocused();
	const meldung = page.locator('.meldung').last();
	await expect(meldung).toContainText('Jonas ist abgemeldet');
	// Meldung und Zeile überschneiden sich nicht (am Handy steht die Meldung dann oben).
	await expect
		.poll(async () => {
			const zeile = await zurueck.evaluate((b) => b.closest('li')!.getBoundingClientRect());
			const m = await meldung.evaluate((x) => x.getBoundingClientRect());
			return zeile.bottom <= m.top || zeile.top >= m.bottom;
		})
		.toBe(true);
});
