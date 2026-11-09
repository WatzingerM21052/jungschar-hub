import type { Page } from '@playwright/test';
import { expect, kontoWechseln, test, ueberMehr, ueberProfilMenue } from '../lib/e2e-hilfen';

/*
 * Design-Runde D2 „Fotos“ (Spez. 2026-11-01, Tests E2E): Fotos sind an einer
 * Stelle geregelt, im Stammblatt, und zeigen überall dasselbe. Zustand bleibt
 * nur ohne Neuladen erhalten, darum wird über den Schalter gewechselt.
 * Familie Mayr hat keinen Knopf im Schalter: Sophie (15) ändert ihre Seite,
 * die Eltern-Seite ist die aus den Startdaten (F1 + F2). Die Sicht der Eltern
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

/** Ein Schalter im offenen Foto-Dialog, nach dem Anfang seines Textes. */
const schalter = (page: Page, anfang: string) =>
	page.getByRole('dialog').getByRole('switch', { name: new RegExp(`^${anfang}`) });

test('Eltern ändern Fotos bei Lena, die Leitung sieht dieselbe Zusammenfassung', async ({
	page
}) => {
	await page.goto('/');
	await ueberMehr(page, 'Meine Kinder');
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Lena Berger/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lena Berger');
	await aufklappen(page, 'Einwilligungen und Rechte');
	const zeile = page.locator('#fotos');
	await expect(zeile).toContainText('Galerie');

	await zeile.getByRole('button', { name: 'Fotos ändern' }).click();
	const dialog = page.getByRole('dialog', { name: 'Fotos von Lena' });
	await expect(dialog.getByText('Wo dürfen Fotos gezeigt werden?')).toBeVisible();
	await expect(schalter(page, 'Vorname darf')).toBeDisabled();
	await schalter(page, 'Fotos im Pfarrblatt').check();
	await schalter(page, 'Vorname darf').check();
	await dialog.getByRole('button', { name: 'Übernehmen' }).click();

	await expect(page.getByRole('status').getByText('Fotos übernommen.')).toBeVisible();
	await expect(zeile).toContainText('Galerie, Pfarrblatt · mit Vorname');

	// Katrin (GL Füchse) sieht ohne Neuladen dieselbe Zusammenfassung.
	await kontoWechseln(page, /Katrin/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	await page.getByRole('radio', { name: /Kinder \(/ }).check();
	await page.getByRole('link', { name: /^Lena/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lena Berger');
	await expect(page.getByRole('list', { name: 'Auf einen Blick' })).toContainText(
		'Fotos: Galerie, Pfarrblatt · mit Vorname'
	);
});

test('F1 abschalten: „Keine Fotos“, Rückgängig stellt den alten Stand her', async ({ page }) => {
	await page.goto('/');
	await ueberMehr(page, 'Meine Kinder');
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Lena Berger/ })
		.click();
	await aufklappen(page, 'Einwilligungen und Rechte');
	const zeile = page.locator('#fotos');
	await zeile.getByRole('button', { name: 'Fotos ändern' }).click();
	await schalter(page, 'Darf bei Aktionen').uncheck();
	await expect(schalter(page, 'Fotos in der Galerie für Familien')).toBeDisabled();
	await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
	await expect(zeile).toContainText('Keine Fotos');

	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).click();
	await expect(zeile).toContainText('Galerie');
	await expect(zeile).not.toContainText('Keine Fotos');
});

test('Sophie (15) und Eltern Mayr wählen verschieden: es gilt das Gemeinsame', async ({ page }) => {
	await page.goto('/');
	await kontoWechseln(page, /Jugendliche\*r/);
	await ueberMehr(page, 'Meine Daten');
	await aufklappen(page, 'Einwilligungen und Rechte');
	const zeile = page.locator('#fotos');
	await expect(zeile).toContainText('Es gilt nur, was du und deine Eltern beide wählt.');

	await zeile.getByRole('button', { name: 'Fotos ändern' }).click();
	const dialog = page.getByRole('dialog', { name: 'Fotos von dir' });
	await schalter(page, 'Fotos auf der Website').check();
	// Die Eltern Mayr haben nur F1 + F2 gewählt: Website gilt nicht.
	await expect(schalter(page, 'Fotos auf der Website')).toHaveAccessibleDescription(
		'Eltern: nein, du: ja, gilt: nein'
	);
	await expect(dialog.locator('.vergleich[data-punkt="F4"]')).toHaveAttribute(
		'data-eltern',
		'nein'
	);
	await expect(dialog.locator('.punkt:has([data-punkt="F4"])')).toHaveAttribute(
		'data-ton',
		'gilt-nicht'
	);
	await dialog.getByRole('button', { name: 'Übernehmen' }).click();
	await expect(zeile).toContainText('Galerie');
	await expect(zeile).not.toContainText('Website');
});

test('Einstellungen: „Fotos von Lena im Stammblatt“ führt zur Foto-Zeile', async ({ page }) => {
	await page.goto('/');
	await ueberProfilMenue(page, 'Einstellungen');
	await expect(page.getByRole('switch', { name: 'Darf fotografiert werden' })).toHaveCount(0);
	await page.getByRole('link', { name: 'Fotos von Lena im Stammblatt' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lena Berger');
	await expect(page.locator('#fotos')).toBeVisible();
	await expect(page.locator('#fotos')).toContainText('Galerie');
});
