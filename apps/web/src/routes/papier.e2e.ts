import type { Page } from '@playwright/test';
import { datumText } from '#lib/verwaltung/stammblatt.ts';
import { alsAnsicht, alsLeitung, expect, test } from '../lib/e2e-hilfen';

/*
 * Paket 5b Task 5: Stammblatt ohne Eltern-Konto und Papier-Erklärungen
 * (Spez. §4.4). Noah (Wichtel) hat kein Eltern-Konto: Sarah (GL Wichtel)
 * lädt die Erklärung hoch und pflegt die Notfallkarte. Das Datum der
 * Unterschrift liegt vor jedem Demo-Stichtag (13.10.–12.12.).
 */
const UNTERSCHRIFT = '2026-10-01';
const pdf = {
	name: 'erklaerung.pdf',
	mimeType: 'application/pdf',
	buffer: Buffer.from('%PDF-1.4')
};

const bereichsKarte = (page: Page, name: RegExp) =>
	page.getByRole('region', { name: 'Deine Bereiche' }).getByRole('link', { name }).first();

/** Abschnitt des Stammblatts aufklappen. Am PC sind die meisten fest offen (ohne summary). */
async function aufklappen(page: Page, titel: string) {
	const abschnitt = page
		.locator('.abschnitt')
		.filter({ has: page.getByText(titel, { exact: true }) });
	await expect(abschnitt).toBeVisible();
	const zu = await abschnitt.evaluate((el) => el instanceof HTMLDetailsElement && !el.open);
	if (zu) await abschnitt.locator('summary').click();
}

async function zuNoahAlsSarah(page: Page) {
	await alsAnsicht(page, /Sarah/);
	await bereichsKarte(page, /^Gruppe Wichtel/).click();
	await page.getByRole('radio', { name: /^Kinder \(/ }).check();
	await page.getByRole('main').getByRole('link', { name: /^Noah/ }).first().click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Noah Steiner');
}

async function erklaerungHochladen(page: Page, art: string) {
	await aufklappen(page, 'Zustimmungen');
	await page.getByRole('button', { name: 'Erklärung hochladen' }).click();
	const dialog = page.getByRole('dialog', { name: 'Erklärung hochladen' });
	await expect(
		dialog.getByText('Testversion: Die Datei selbst wird nicht gespeichert.')
	).toBeVisible();
	await dialog.getByRole('radio', { name: art, exact: true }).check();
	await dialog.getByLabel('Datum der Unterschrift').fill(UNTERSCHRIFT);
	await dialog.getByLabel('Datei').setInputFiles(pdf);
	await dialog.getByRole('button', { name: 'Hochladen' }).click();
	await expect(dialog).toBeHidden();
}

test('Sarah lädt für Noah die Erklärung zu Gesundheitsdaten hoch und trägt eine Allergie ein', async ({
	page
}) => {
	await zuNoahAlsSarah(page);
	await expect(page.getByText('Ohne Eltern-Konto', { exact: true })).toBeVisible();

	await erklaerungHochladen(page, 'Gesundheitsdaten');
	await expect(page.getByText(`Papier, ${datumText(UNTERSCHRIFT)}`, { exact: true })).toBeVisible();
	// Eigener Upload: Sarah sieht die Datei in der Liste.
	await expect(page.getByText('erklaerung.pdf')).toBeVisible();

	await aufklappen(page, 'Notfallkarte');
	await page.getByRole('button', { name: 'Notfallkarte bearbeiten' }).click();
	const dialog = page.getByRole('dialog', { name: 'Notfallkarte von Noah' });
	await dialog.locator('#notfall-name-0-k-noah').fill('Erna Steiner');
	await dialog.locator('#notfall-beziehung-0-k-noah').fill('Oma');
	await dialog.locator('#notfall-telefon-0-k-noah').fill('0664 1234567');
	await dialog.getByRole('checkbox', { name: 'Erdnüsse' }).check();
	await dialog.getByRole('button', { name: 'Speichern' }).click();

	await expect(page.getByRole('status').getByText('Notfallkarte gespeichert.')).toBeVisible();
	await expect(
		page.locator('#notfall .allergien').getByText('Erdnüsse', { exact: true })
	).toBeVisible();
	await expect(
		page.getByRole('list', { name: 'Auf einen Blick' }).getByText('Allergie')
	).toBeVisible();
});

test('Katrin (Füchse) erreicht Noahs Stammblatt nicht', async ({ page }) => {
	await alsLeitung(page);
	await bereichsKarte(page, /^Gruppe Füchse/).click();
	await page.getByRole('radio', { name: /^Kinder \(/ }).check();
	await expect(page.getByRole('main').getByRole('link', { name: /^Ben/ }).first()).toBeVisible();
	await expect(page.getByRole('main').getByRole('link', { name: /^Noah/ })).toHaveCount(0);
});

test('Admin schaltet „Ohne Eltern-Konto“ aus: die Bearbeiten-Knöpfe sind weg', async ({ page }) => {
	await alsAnsicht(page, /^Admin/);
	await bereichsKarte(page, /^Gruppen/).click();
	await page.getByRole('radio', { name: 'Wichtel', exact: true }).check();
	await page.getByRole('radio', { name: /^Kinder \(/ }).check();
	await page.getByRole('main').getByRole('link', { name: /^Noah/ }).first().click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Noah Steiner');

	const stammdatenBearbeiten = page.getByRole('button', { name: 'Stammdaten bearbeiten' });
	await expect(stammdatenBearbeiten).toBeVisible();

	await page.getByRole('button', { name: 'Weitere Aktionen: Noah' }).click();
	await page.getByRole('button', { name: 'Ohne Eltern-Konto ausschalten…' }).click();
	const dialog = page.getByRole('dialog', { name: 'Ohne Eltern-Konto ausschalten?' });
	await expect(
		dialog.getByText(
			'Die Gruppenleitung kann das Stammblatt dann nicht mehr bearbeiten. Hochgeladene Erklärungen bleiben.'
		)
	).toBeVisible();
	await dialog.getByRole('button', { name: 'Ausschalten' }).click();

	await expect(page.getByText('Ohne Eltern-Konto', { exact: true })).toHaveCount(0);
	await expect(stammdatenBearbeiten).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Erlaubnisse bearbeiten' })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Person hinzufügen' })).toHaveCount(0);
});

test('Stammblatt ohne Eltern-Konto scrollt bei 390 px nicht seitwärts', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await zuNoahAlsSarah(page);
	const breiter = () =>
		page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
	await page.getByRole('button', { name: 'Was heißt „Ohne Eltern-Konto“?' }).click();
	await expect(page.getByText(/Die Erziehungsberechtigten haben kein Konto\./)).toBeVisible();
	// Design-Runde B2: Dialog statt Aufklappen, vor dem Weitermachen schließen.
	expect(await breiter()).toBe(false);
	await page.getByRole('dialog').getByRole('button', { name: 'Verstanden' }).click();
	await erklaerungHochladen(page, 'Datenschutzinfo');
	await expect(page.getByText('erklaerung.pdf')).toBeVisible();
	expect(await breiter()).toBe(false);
});
