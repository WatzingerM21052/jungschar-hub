import { direktAls, expect, test } from '../lib/e2e-hilfen';

/**
 * Rework P9c: der Minis-Plan als Katalog. Familie Berger blättert im Archiv,
 * springt mit „Gehe zu“ und merkt sich „Kompakt“ über ein Neuladen. Markus
 * ändert Titel und Gruß der aktuellen Ausgabe und veröffentlicht einen neuen
 * Plan mit eigenem Titel. Läuft an jedem Stichtag 13.10.–12.12. (aktuell ist
 * immer „Advent & Weihnachten“ ab 11.10.).
 */
const titel = (page: import('@playwright/test').Page, name: string, level = 2) =>
	page.getByRole('heading', { level, name, exact: true });
// P9c2: Ansicht und Aktionen im „⋯“ der Bedienzeile (Name der gewählten Ausgabe).
const mehr = (page: import('@playwright/test').Page, ausgabe: string) =>
	page.getByRole('button', { name: `Weitere Aktionen: ${ausgabe}`, exact: true });
// Der Band-Kopf in Kompakt beginnt mit dem Titel (das „⋯“ heißt „Weitere Aktionen: …“).
const band = (page: import('@playwright/test').Page, ausgabe: string) =>
	page.getByRole('button', { name: new RegExp(`^${ausgabe}`) });

test('Familie: Katalog mit Archiv, „Gehe zu“ und gemerkter Ansicht (P9c)', async ({ page }) => {
	await page.goto('/minis');
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	await expect(titel(page, 'Advent & Weihnachten')).toBeVisible();
	// Seit 6.12. wie bei der Leitung: Kopfband mit Planwahl statt Reiterleiste.
	await expect(page.getByRole('tablist')).toHaveCount(0);
	await expect(page.locator('.kopfband-karte')).toBeVisible();

	// Ins Archiv, eine ältere Ausgabe öffnen, zurück.
	await page.getByRole('button', { name: /^Archiv/ }).click();
	await page.getByRole('option', { name: /Osterzeit/ }).click();
	await expect(titel(page, 'Osterzeit')).toBeVisible();
	await page.getByRole('button', { name: 'Zurück zu aktuell' }).click();
	await expect(titel(page, 'Advent & Weihnachten')).toBeVisible();

	// Christwoche 20.–26.12.: geteilter Zeitleisten-Punkt, Zeitname neben der Datumsmarke (P9c2, D4).
	const christwoche = page.locator('.heft .woche').filter({ hasText: '20. bis 26. Dezember' });
	await expect(christwoche.locator('.zeit')).toContainText('Advent → Weihnachtszeit');
	await expect(christwoche.locator('.punkt .teil')).toHaveCount(2);
	await expect(christwoche).toContainText('Christmette');
	// Legende vollständig, mit der eigenen Dienstwoche der Familie (im Dialog hinter „Zeichen ⓘ“).
	await page.getByRole('button', { name: 'Was heißt „Zeichen im Plan“?' }).click();
	await expect(page.getByRole('list', { name: 'Legende' })).toContainText(
		'fett, gelb hinterlegt = eure Dienstwoche'
	);
	await expect(page.getByRole('list', { name: 'Legende' })).toContainText(
		'Farbe der Datumsmarke: Zeit im Kirchenjahr'
	);
	await page.getByRole('button', { name: 'Verstanden' }).click();

	// „Gehe zu“ ohne Plan: mit Jahr, weil 2027 an keinem Stichtag das laufende ist.
	await page.getByLabel('Gehe zu').fill('2027-03-03');
	await expect(page.getByText('Für den 3. März 2027 gibt es noch keinen Plan.')).toBeVisible();

	// Kompakt im „⋯“ wählen, neu laden (vor jeder Änderung am Demo-Zustand): bleibt kompakt.
	await mehr(page, 'Advent & Weihnachten').click();
	await expect(page.getByRole('menuitemradio', { name: 'Ausführlich' })).toHaveAttribute(
		'aria-checked',
		'true'
	);
	await page.getByRole('menuitemradio', { name: 'Kompakt' }).click();
	await expect(page.getByRole('menu')).toHaveCount(0);
	await expect(band(page, 'Advent & Weihnachten')).toHaveAttribute('aria-expanded', 'true');
	await page.reload();
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	await expect(band(page, 'Advent & Weihnachten')).toHaveAttribute('aria-expanded', 'true');
	await mehr(page, 'Advent & Weihnachten').click();
	await expect(page.getByRole('menuitemradio', { name: 'Kompakt' })).toHaveAttribute(
		'aria-checked',
		'true'
	);
	await page.keyboard.press('Escape');
	// Nie waagrecht scrollen.
	const breite = await page.evaluate(() => [
		document.documentElement.scrollWidth,
		window.innerWidth
	]);
	expect(breite[0]).toBeLessThanOrEqual(breite[1]);
});

test('Leitung: Titel und Gruß ändern, neuer Plan mit eigenem Titel in der Planwahl (P9c)', async ({
	page
}) => {
	await direktAls(page, 'minis', '/leitung/minis');
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	await expect(titel(page, 'Advent & Weihnachten')).toBeVisible();

	await mehr(page, 'Advent & Weihnachten').click();
	await page.getByRole('menuitem', { name: 'Titel und Gruß ändern …' }).click();
	const dialog = page.getByRole('dialog', { name: 'Titel und Gruß ändern' });
	await expect(dialog).toContainText('Keine Gesundheits- oder Familiendaten');
	await dialog.getByLabel('Titel').fill('Minis im Advent');
	await dialog.getByLabel('Gruß an die Familien').fill('Danke für euren Dienst!');
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(titel(page, 'Minis im Advent')).toBeVisible();
	await expect(page.locator('.kopfband')).toContainText('Danke für euren Dienst!');
	await expect(page.getByRole('status').getByText('Titel und Gruß geändert.')).toBeVisible();

	// Neuer Plan: Die Vorschau zeigt den automatischen Titel, dann einen eigenen.
	await page.getByRole('radio', { name: 'Neuer Plan', exact: true }).check();
	await page.getByRole('button', { name: 'Vorschlag erstellen' }).click();
	await expect(page.getByRole('heading', { name: 'So sehen es die Familien' })).toBeVisible();
	await expect(titel(page, 'Fastenzeit & Ostern', 3)).toBeVisible();
	const vorschau = page.getByRole('region', { name: 'So sehen es die Familien' });
	await vorschau.getByLabel('Titel', { exact: true }).fill('Minis im Frühling');
	await expect(titel(page, 'Minis im Frühling', 3)).toBeVisible();
	await page.getByRole('button', { name: 'Plan veröffentlichen …' }).click();
	const frage = page.getByRole('dialog', { name: 'Plan veröffentlichen?' });
	await expect(frage).toContainText('Titel: „Minis im Frühling“');
	await frage.getByRole('button', { name: 'Veröffentlichen' }).click();
	await expect(page.getByRole('button', { name: 'Vorschlag erstellen' })).toBeVisible();

	// Im Reiter „Plan“ steht die neue Ausgabe in der Planwahl (Kopf A, 5.12.).
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	await page.getByRole('button', { name: /Aktuelle und kommende Pläne/ }).click();
	await page.getByRole('option', { name: /Minis im Frühling/ }).click();
	await expect(titel(page, 'Minis im Frühling')).toBeVisible();
	await expect(page.locator('.heft .wochen .woche')).toHaveCount(13);
});
