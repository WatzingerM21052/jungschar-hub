import type { Page } from '@playwright/test';
import { alsLeitung, amHandy, expect, kontoWechseln, test, ueberMehr } from '../lib/e2e-hilfen';

/*
 * D5 (Spez. 2026-11-17 §4): Die Eltern laden für Lena ein Foto zum Erkennen
 * hoch (Testbild, hier im Browser mit einem Canvas erzeugt), Katrin (GL
 * Füchse) sieht es beim Abhaken, die Eltern ziehen die Einwilligung zurück,
 * Katrin sieht wieder den Anfangsbuchstaben. Konten nur über den Schalter
 * wechseln: Neuladen setzt den Demo-Zustand zurück. Hängt nicht am Datum.
 */

async function aufklappen(page: Page, titel: string) {
	const abschnitt = page
		.locator('.abschnitt')
		.filter({ has: page.getByText(titel, { exact: true }) });
	await expect(abschnitt).toBeVisible();
	const zu = await abschnitt.evaluate((el) => el instanceof HTMLDetailsElement && !el.open);
	if (zu) await abschnitt.locator('summary').click();
}

async function lenasEinwilligungen(page: Page) {
	await ueberMehr(page, 'Meine Kinder');
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Lena Berger/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lena Berger');
	await aufklappen(page, 'Einwilligungen und Rechte');
}

async function zurAnwesenheit(page: Page) {
	await kontoWechseln(page, /Katrin/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	// Seit dem Gruppe-Überblick (30.11.) öffnet die Seite mit „Überblick“.
	await page.getByRole('radio', { name: 'Anwesenheit', exact: true }).check();
	await expect(page.getByRole('radio', { name: 'Anwesenheit', exact: true })).toBeChecked();
}

/** Ein kleines PNG, im Browser gezeichnet (keine Bilddatei im Repo). */
async function testbild(page: Page) {
	const daten = await page.evaluate(() => {
		const canvas = document.createElement('canvas');
		canvas.width = 480;
		canvas.height = 360;
		const ctx = canvas.getContext('2d')!;
		ctx.fillStyle = 'teal';
		ctx.fillRect(0, 0, 480, 360);
		ctx.fillStyle = 'gold';
		ctx.beginPath();
		ctx.arc(240, 180, 100, 0, Math.PI * 2);
		ctx.fill();
		return canvas.toDataURL('image/png').split(',')[1];
	});
	return { name: 'testbild.png', mimeType: 'image/png', buffer: Buffer.from(daten, 'base64') };
}

const schalter = (page: Page) => page.getByRole('switch', { name: /^Foto zum Erkennen erlauben/ });

test('Foto zum Erkennen: Eltern laden hoch, Leitung sieht es, Widerruf löscht es', async ({
	page
}) => {
	test.slow();
	await page.goto('/');
	await lenasEinwilligungen(page);
	await expect(schalter(page)).not.toBeChecked();
	await expect(page.getByLabel('Foto wählen')).toHaveCount(0);
	await schalter(page).click();
	await expect(schalter(page)).toBeChecked();
	await page.getByLabel('Foto wählen').setInputFiles(await testbild(page));
	await expect(page.getByRole('img', { name: 'Foto von Lena' })).toBeVisible();

	// Katrin sieht Lenas Foto in der Kachel, bei Ben den Anfangsbuchstaben.
	await zurAnwesenheit(page);
	const lena = page.getByRole('button', { name: 'Lena', exact: true });
	await expect(lena.locator('img')).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
	await expect(page.getByRole('button', { name: 'Ben', exact: true }).locator('img')).toHaveCount(
		0
	);

	// Die Eltern ziehen die Einwilligung zurück: nur nach Rückfrage, das Foto ist weg.
	await kontoWechseln(page, /Elternteil.*Berger/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');
	await lenasEinwilligungen(page);
	await schalter(page).click();
	const dialog = page.getByRole('dialog', { name: 'Einwilligung zurückziehen?' });
	await expect(dialog.getByText('Das Foto wird gelöscht.')).toBeVisible();
	await dialog.getByRole('button', { name: 'Zurückziehen' }).click();
	await expect(schalter(page)).not.toBeChecked();
	await expect(page.getByRole('img', { name: 'Foto von Lena' })).toHaveCount(0);

	await zurAnwesenheit(page);
	await expect(lena).toBeVisible();
	await expect(lena.locator('img')).toHaveCount(0);
	await expect(lena).toContainText('L');
});

test('Reiter der Gruppe: am Handy ein Verlauf am Rand, am PC keiner', async ({ page }) => {
	await alsLeitung(page);
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	const reiter = page.getByRole('radiogroup', { name: 'Teil der Gruppe' });
	await expect(reiter).toBeVisible();
	if (amHandy(page)) {
		await expect(reiter).toHaveClass(/mehr-rechts/);
		// Ans Ende gewischt: „Aufnehmen“ ist zu sehen, der Verlauf wechselt nach links.
		await reiter.evaluate((el) => {
			el.scrollLeft = el.scrollWidth;
		});
		await expect(reiter).toHaveClass(/mehr-links/);
		await expect(reiter).not.toHaveClass(/mehr-rechts/);
		await expect(page.getByRole('radio', { name: /^Aufnehmen/ })).toBeInViewport();
	} else {
		await expect(reiter).not.toHaveClass(/mehr-rechts|mehr-links/);
	}
});
