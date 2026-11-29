import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import {
	alsAnsicht,
	amHandy,
	expect,
	hauptnavigation,
	kontoWechseln,
	test,
	ueberMehr
} from '../lib/e2e-hilfen';

/*
 * Paket 6: Protokoll-Ansicht und Kind-Protokoll (Spez. §6). Der Zeitraum
 * bleibt beim Standard „1 Jahr“: Die festen Startdaten sind so für jeden
 * Stichtag (13.10.–12.12.) sichtbar, unabhängig vom echten Datum. Zwischen
 * den Konten wird ohne Neuladen gewechselt (`page.goto` setzt den Zustand
 * zurück).
 */
const bereiche = (page: Page) => page.getByRole('region', { name: 'Deine Bereiche' });
const erledigen = (page: Page) => page.getByRole('region', { name: /^Bitte erledigen/ });
/** Admin: seit F1 stehen mehr Minis-Zeilen davor, das Archiv kann hinter „+ n weitere“ liegen. */
async function alleAufgaben(page: Page) {
	await expect(erledigen(page).getByRole('listitem').first()).toBeVisible();
	const mehr = erledigen(page).getByRole('button', { name: /^\+ \d+ weitere/ });
	if (await mehr.isVisible()) await mehr.click();
}
const verlauf = (page: Page) => page.getByRole('region', { name: 'Verlauf' });

async function zumLeitungsraum(page: Page) {
	await hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
}

/** Als Verantwortliche ins Stammblatt von Lena (Füchse). */
async function zuLenasStammblatt(page: Page) {
	await bereiche(page)
		.getByRole('link', { name: /^Gruppen/ })
		.click();
	await page.getByRole('radio', { name: 'Füchse', exact: true }).check();
	await page.getByRole('radio', { name: /^Kinder \(/ }).check();
	await page.getByRole('main').getByRole('link', { name: /^Lena/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lena Berger');
}

/** Über das ⋯-Menü des Stammblatts zum Kind-Protokoll. */
async function lenasProtokoll(page: Page) {
	await zuLenasStammblatt(page);
	await page.getByRole('button', { name: 'Weitere Aktionen: Lena', exact: true }).click();
	await page.getByRole('button', { name: 'Protokoll ansehen', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Protokoll');
	await expect(page).toHaveURL(/\/leitung\/verwaltung\/protokoll\?kind=k-lena/);
	await expect(
		page.getByText('Alle gespeicherten Einträge zu Lena, auch aus dem Archiv.')
	).toBeVisible();
}

/** Als Familie Berger zu „Meine Kinder“ → Lena, ohne Neuladen. */
async function alsElternZuLena(page: Page) {
	await kontoWechseln(page, /Elternteil/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');
	await ueberMehr(page, 'Meine Kinder');
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Lena Berger/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lena Berger');
}

const protokollAbschnitt = (page: Page) =>
	page.locator('details.abschnitt').filter({ has: page.getByText('Protokoll', { exact: true }) });

test('Kind-Protokoll: freigeben, Familie sieht es, Freigabe zurücknehmen', async ({ page }) => {
	await alsAnsicht(page, /Theresa/);
	await lenasProtokoll(page);

	// Alles zu Lena, auch der Archiv-Eintrag von 2024, kein Zeitraum.
	await expect(
		verlauf(page).getByText(/Katrin hat die Notfallkarte von Lena Berger \(Füchse\) geöffnet\./)
	).toBeVisible();
	await expect(verlauf(page).getByText('Archiv', { exact: true })).toBeVisible();
	await expect(page.getByRole('radiogroup', { name: 'Zeitraum' })).toHaveCount(0);

	await page.getByRole('button', { name: 'Für die Familie freigeben…' }).click();
	const dialog = page.getByRole('dialog', { name: 'Protokoll von Lena freigeben?' });
	await expect(dialog).toContainText(
		'Die Familie sieht dann im Konto alle Einträge zu Lena. Du kannst die Freigabe jederzeit zurücknehmen.'
	);
	await expect(dialog.getByRole('checkbox', { name: 'Familie Berger' })).toBeChecked();
	await dialog.getByRole('button', { name: 'Freigeben' }).click();
	await expect(page.getByText(/Freigegeben für Familie Berger seit/)).toBeVisible();
	await expect(
		verlauf(page).getByText(
			/Theresa hat das Protokoll von Lena Berger \(Füchse\) für die Familie freigegeben\./
		)
	).toBeVisible();

	// Die Familie sieht den Abschnitt „Protokoll“.
	await alsElternZuLena(page);
	await expect(protokollAbschnitt(page)).toBeVisible();
	await protokollAbschnitt(page).locator('summary').click();
	// User 30.11.: Der Erklärsatz steht hinter ⓘ.
	await protokollAbschnitt(page).getByRole('button', { name: 'Was heißt „Protokoll“?' }).click();
	await expect(
		page
			.getByRole('dialog', { name: 'Protokoll' })
			.getByText('Die Jungschar hat euch freigegeben, wer wann was zu Lena gemacht hat.')
	).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(
		page.getByText(/Katrin hat einen Vorschlag für Lena Berger \(Füchse\) gemacht\./)
	).toBeVisible();

	// Zurück zur Verantwortlichen: Freigabe zurücknehmen.
	await kontoWechseln(page, /Theresa/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await lenasProtokoll(page);
	await page.getByRole('button', { name: 'Weitere Aktionen: Protokoll von Lena' }).click();
	await page.getByRole('button', { name: 'Freigabe zurücknehmen', exact: true }).click();
	const rueckfrage = page.getByRole('dialog', { name: 'Freigabe zurücknehmen?' });
	await rueckfrage.getByRole('button', { name: 'Zurücknehmen' }).click();
	await expect(page.getByText(/Freigegeben für/)).toHaveCount(0);

	// Die Familie sieht keinen Abschnitt mehr.
	await alsElternZuLena(page);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lena Berger');
	await expect(protokollAbschnitt(page)).toHaveCount(0);
});

test('Kind-Protokoll als PDF herunterladen', async ({ page }) => {
	await alsAnsicht(page, /Theresa/);
	await lenasProtokoll(page);
	await expect(
		page.getByText('Testversion: Die Datei wird nur heruntergeladen, es geht keine Mail hinaus.')
	).toBeVisible();

	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Als PDF herunterladen' }).click();
	const datei = await download;
	expect(datei.suggestedFilename()).toMatch(/^protokoll-lena-\d{4}-\d{2}-\d{2}\.pdf$/);
	const inhalt = await readFile(await datei.path());
	expect(inhalt.subarray(0, 5).toString('latin1')).toBe('%PDF-');

	// Das Verschicken steht im Protokoll (heikel).
	await expect(
		verlauf(page).getByText(/Theresa hat das Protokoll von Lena Berger \(Füchse\) verschickt\./)
	).toBeVisible();
	await expect(page.getByRole('button', { name: 'Als PDF herunterladen' })).toBeEnabled();
});

test('Admin: Archiv-Hinweis in „Bitte erledigen“, herunterladen und löschen', async ({ page }) => {
	await alsAnsicht(page, /^Admin/);
	await alleAufgaben(page);
	const aufgabe = erledigen(page).getByRole('link', {
		name: 'Protokoll-Archiv: 3 alte Einträge dürfen gelöscht werden'
	});
	await expect(aufgabe).toBeVisible();
	await aufgabe.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Protokoll');
	await expect(page).toHaveURL(/#archiv$/);

	const archiv = page.locator('#archiv');
	await expect(archiv).toContainText('Archiv: 7 Einträge älter als 1 Jahr');
	await expect(archiv).toContainText(
		'3 Einträge sind älter als 4 Jahre. Sie dürfen gelöscht werden.'
	);

	const download = page.waitForEvent('download');
	await archiv.getByRole('button', { name: 'Archiv herunterladen (JSON)' }).click();
	const datei = await download;
	expect(datei.suggestedFilename()).toMatch(/^protokoll-archiv-\d{4}-\d{2}-\d{2}\.json$/);
	const json = JSON.parse(await readFile(await datei.path(), 'utf8'));
	// Archiv (4) und die löschbaren (3): Die Datei sichert auch, was gleich gelöscht wird.
	expect(json).toHaveLength(7);

	await archiv.getByRole('button', { name: 'Löschen…' }).click();
	const dialog = page.getByRole('dialog', { name: 'Alte Einträge löschen?' });
	await expect(dialog).toContainText(
		'Diese 3 Einträge werden endgültig gelöscht. Vorher das Archiv herunterladen?'
	);
	await dialog.getByRole('button', { name: 'Endgültig löschen' }).click();
	await expect(archiv.getByText(/älter als 4 Jahre/)).toHaveCount(0);
	await expect(archiv.getByRole('button', { name: 'Löschen…' })).toHaveCount(0);
	await expect(archiv).toContainText('Archiv: 4 Einträge älter als 1 Jahr');

	const zeile = verlauf(page)
		.getByRole('listitem')
		.filter({ hasText: 'Johanna hat das Protokoll-Archiv gelöscht.' });
	await expect(zeile).toBeVisible();
	await expect(zeile.getByText('Heikel', { exact: true })).toBeVisible();

	await zumLeitungsraum(page);
	await expect(erledigen(page).getByText(/Protokoll-Archiv/)).toHaveCount(0);
});

test('390 px: Protokoll ohne seitliches Scrollen', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await alsAnsicht(page, /^Admin/);
	await alleAufgaben(page);
	await erledigen(page)
		.getByRole('link', { name: /Protokoll-Archiv/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Protokoll');
	await page.getByRole('button', { name: 'Alle 6 einzeln zeigen' }).click();
	await expect(page.getByText(/Notfallkarte von Anna Bauer/)).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

	// Mit Kind-Filter (Kopf mit Freigabe und PDF).
	if (amHandy(page)) await page.getByRole('button', { name: /^Filter/ }).click();
	await page.getByRole('combobox', { name: 'Kind' }).selectOption({ label: 'Lena Berger' });
	await expect(
		page.getByText('Alle gespeicherten Einträge zu Lena, auch aus dem Archiv.')
	).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
