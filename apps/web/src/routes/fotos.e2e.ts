import type { Page } from '@playwright/test';
import {
	direktAls,
	expect,
	kontoWechseln,
	test,
	ueberMehr,
	zumStammblatt
} from '../lib/e2e-hilfen';

/*
 * Foto-Zustimmung (seit 20.12.2026 eine Zustimmung mit Anmerkung): an einer
 * Stelle geregelt, im Stammblatt, und überall derselbe Stand. Zustand bleibt
 * nur ohne Neuladen erhalten, darum wird über den Schalter gewechselt.
 * Familie Mayr hat keinen Knopf im Schalter: Sophie (15) ändert ihre Seite,
 * die Eltern-Seite ist die aus den Startdaten (zugestimmt). Die Sicht der Eltern
 * Mayr prüft der Komponententest `fotos.svelte.spec.ts`. Nichts hängt am
 * echten Datum.
 */

async function aufklappen(page: Page, titel: string) {
	const abschnitt = page
		.locator('.abschnitt')
		.filter({ has: page.getByText(titel, { exact: true }) });
	await expect(abschnitt).toBeVisible();
	const zu = await abschnitt.evaluate((el) => el instanceof HTMLDetailsElement && !el.open);
	if (zu) await abschnitt.locator('summary').click();
}

/** Der eine Schalter im offenen Foto-Dialog. */
const schalter = (page: Page) => page.getByRole('dialog').getByRole('switch');

test('Eltern schreiben eine Anmerkung bei Lena dazu, die Leitung sieht sie', async ({ page }) => {
	await page.goto('/');
	await ueberMehr(page, 'Meine Kinder');
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Lena Berger/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lena Berger');
	await aufklappen(page, 'Einwilligungen und Rechte');
	const zeile = page.locator('#fotos');
	await expect(zeile).toContainText('Fotos erlaubt');

	await zeile.getByRole('button', { name: 'Fotos ändern' }).click();
	const dialog = page.getByRole('dialog', { name: 'Fotos von Lena' });
	await expect(dialog.getByText('in der Galerie des Jungschar-Hubs')).toBeVisible();
	await expect(schalter(page)).toHaveCount(1);
	await expect(schalter(page)).toBeChecked();
	await dialog.getByRole('textbox', { name: /Anmerkung/ }).fill('Bitte keine Fotos im Badegewand.');
	await dialog.getByRole('button', { name: 'Übernehmen' }).click();

	await expect(page.getByRole('status').getByText('Foto-Zustimmung gespeichert.')).toBeVisible();
	await expect(zeile).toContainText('Fotos erlaubt, mit Anmerkung');
	await expect(zeile).toContainText('Bitte keine Fotos im Badegewand.');

	// Katrin (GL Füchse) sieht ohne Neuladen dieselbe Zustimmung samt Anmerkung.
	await kontoWechseln(page, /Katrin/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	await page.getByRole('radio', { name: /Kinder \(/ }).check();
	await zumStammblatt(page, 'Lena');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lena Berger');
	const blick = page.getByRole('list', { name: 'Auf einen Blick' });
	await expect(blick).toContainText('Fotos: ja · Anmerkung');
	await expect(blick).toContainText('Bitte keine Fotos im Badegewand.');
});

test('Zustimmung zurücknehmen: „Keine Fotos“, Rückgängig stellt den alten Stand her', async ({
	page
}) => {
	await page.goto('/');
	await ueberMehr(page, 'Meine Kinder');
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Lena Berger/ })
		.click();
	await aufklappen(page, 'Einwilligungen und Rechte');
	const zeile = page.locator('#fotos');
	await zeile.getByRole('button', { name: 'Fotos ändern' }).click();
	await schalter(page).uncheck();
	await expect(page.getByRole('dialog').getByRole('textbox', { name: /Anmerkung/ })).toHaveCount(0);
	await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
	await expect(zeile).toContainText('Keine Fotos');

	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).click();
	await expect(zeile).toContainText('Fotos erlaubt');
	await expect(zeile).not.toContainText('Keine Fotos');
});

test('Sophie (15) sagt nein: es gilt nur, wenn beide zustimmen', async ({ page }) => {
	await page.goto('/');
	await kontoWechseln(page, /Jugendliche\*r/);
	await ueberMehr(page, 'Meine Daten');
	await aufklappen(page, 'Einwilligungen und Rechte');
	const zeile = page.locator('#fotos');
	await expect(zeile).toContainText('Es gilt, wenn du und deine Eltern beide zustimmen.');

	await zeile.getByRole('button', { name: 'Fotos ändern' }).click();
	const dialog = page.getByRole('dialog', { name: 'Fotos von dir' });
	await expect(schalter(page)).toHaveAccessibleDescription('Eltern: ja, du: ja, gilt: ja');
	await schalter(page).uncheck();
	await expect(schalter(page)).toHaveAccessibleDescription('Eltern: ja, du: nein, gilt: nein');
	await dialog.getByRole('button', { name: 'Übernehmen' }).click();
	await expect(zeile).toContainText('Keine Fotos');
});

test('Elternbrief: „Zur Foto-Zustimmung“ öffnet den Dialog des Kindes', async ({ page }) => {
	await direktAls(page, 'eltern', '/neuigkeiten?filter=briefe');
	await page.getByRole('link', { name: /Willkommen im Jungscharjahr/ }).click();
	const lena = page.getByRole('link', { name: 'Zur Foto-Zustimmung von Lena' });
	await expect(lena).toBeVisible();
	await expect(page.locator('.foto-kinder')).toContainText('Zugestimmt');
	await lena.click();
	await expect(page.getByRole('dialog', { name: 'Fotos von Lena' })).toBeVisible();
});
