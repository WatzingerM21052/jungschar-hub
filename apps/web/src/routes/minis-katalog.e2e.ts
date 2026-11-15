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

test('Familie: Katalog mit Archiv, „Gehe zu“ und gemerkter Ansicht (P9c)', async ({ page }) => {
	await page.goto('/minis');
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	await expect(titel(page, 'Advent & Weihnachten')).toBeVisible();
	await expect(page.getByRole('tab', { name: /Advent & Weihnachten/ })).toHaveAttribute(
		'aria-selected',
		'true'
	);

	// Ins Archiv, eine ältere Ausgabe öffnen, zurück.
	await page.getByRole('button', { name: /^Archiv/ }).click();
	await page.getByRole('tab', { name: /Osterzeit/ }).click();
	await expect(titel(page, 'Osterzeit')).toBeVisible();
	await page.getByRole('button', { name: 'Zurück zu aktuell' }).click();
	await expect(titel(page, 'Advent & Weihnachten')).toBeVisible();

	// „Gehe zu“ ohne Plan.
	await page.getByLabel('Gehe zu').fill('2027-03-03');
	await expect(page.getByText('Für den 3. März gibt es noch keinen Plan.')).toBeVisible();

	// Kompakt wählen, neu laden (vor jeder Änderung am Demo-Zustand): bleibt kompakt.
	await page.getByRole('radio', { name: 'Kompakt' }).check();
	await expect(page.getByRole('button', { name: /Advent & Weihnachten/ })).toHaveAttribute(
		'aria-expanded',
		'true'
	);
	await page.reload();
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	await expect(page.getByRole('radio', { name: 'Kompakt' })).toBeChecked();
	await expect(page.getByRole('button', { name: /Advent & Weihnachten/ })).toHaveAttribute(
		'aria-expanded',
		'true'
	);
	// Nie waagrecht scrollen.
	const breite = await page.evaluate(() => [
		document.documentElement.scrollWidth,
		window.innerWidth
	]);
	expect(breite[0]).toBeLessThanOrEqual(breite[1]);
});

test('Leitung: Titel und Gruß ändern, neuer Plan mit eigenem Titel im Regal (P9c)', async ({
	page
}) => {
	await direktAls(page, 'minis', '/leitung/minis');
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	await expect(titel(page, 'Advent & Weihnachten')).toBeVisible();

	await page.getByRole('button', { name: 'Weitere Aktionen: Advent & Weihnachten' }).click();
	await page.getByRole('button', { name: 'Titel und Gruß ändern …' }).click();
	const dialog = page.getByRole('dialog', { name: 'Titel und Gruß ändern' });
	await expect(dialog).toContainText('Keine Gesundheits- oder Familiendaten');
	await dialog.getByLabel('Titel').fill('Minis im Advent');
	await dialog.getByLabel('Gruß an die Familien').fill('Danke für euren Dienst!');
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(titel(page, 'Minis im Advent')).toBeVisible();
	await expect(page.locator('.titelblatt')).toContainText('Danke für euren Dienst!');
	await expect(page.getByRole('status').getByText('Titel und Gruß geändert.')).toBeVisible();

	// Neuer Plan: Die Vorschau zeigt den automatischen Titel, dann einen eigenen.
	await page.getByRole('radio', { name: 'Neu', exact: true }).check();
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

	// Im Reiter „Plan“ steht die neue Ausgabe im Regal.
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	await page.getByRole('tab', { name: /Minis im Frühling/ }).click();
	await expect(titel(page, 'Minis im Frühling')).toBeVisible();
	await expect(page.locator('.heft .wochen .woche')).toHaveCount(13);
});
