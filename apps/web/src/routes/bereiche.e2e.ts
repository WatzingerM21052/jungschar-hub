import { expect, test } from '@playwright/test';

test('Kalender: Liste filtern und Monatsansicht mit Tagesauswahl', async ({ page }) => {
	await page.goto('/kalender');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kalender');
	await page.getByRole('radio', { name: 'Minis' }).check();
	await expect(page.getByText('Pfarrgottesdienst').first()).toBeVisible();
	await expect(page.getByText('Gruppenstunde Füchse')).toHaveCount(0);
	await page.getByRole('radio', { name: 'Monat' }).check();
	await page.getByRole('gridcell', { name: /Sonntag, 18\. Oktober/ }).click();
	await expect(page.getByRole('heading', { name: 'Sonntag, 18. Oktober' })).toBeVisible();
});

test('Aktionen: Übersicht und Detailseite mit Hinweis zur Anmeldung', async ({ page }) => {
	await page.goto('/aktionen');
	await page.getByRole('link', { name: /Jungscharlager 2027/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jungscharlager 2027');
	await page.getByRole('button', { name: 'Lena anmelden' }).click();
	await expect(page.getByText('Noch nicht verfügbar')).toBeVisible();
});

test('Aktionen: direkter Link auf eine Detailseite funktioniert', async ({ page }) => {
	await page.goto('/aktionen/herbstausflug');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Herbstausflug Tierpark');
});

test('Minis: Tauschbörse übernehmen und Glossar', async ({ page }) => {
	await page.goto('/minis');
	await page.getByRole('radio', { name: /Tausch/ }).check();
	await page.getByRole('button', { name: 'Ich kann übernehmen' }).first().click();
	await page.getByRole('dialog').getByRole('button', { name: 'Ja, ich übernehme' }).click();
	await expect(page.getByText('Du hast dich gemeldet')).toBeVisible();
	await page.getByRole('radio', { name: 'Was ist was?' }).check();
	await expect(page.getByText('Thuribel')).toBeVisible();
});

test('Fundbüro: Meldung nur nach Bestätigung', async ({ page }) => {
	await page.goto('/fundbuero');
	await page.getByRole('button', { name: 'Das gehört uns!' }).first().click();
	await page
		.getByRole('dialog', { name: 'Gehört das euch?' })
		.getByRole('button', { name: 'Ja, das gehört uns' })
		.click();
	await expect(page.getByText('Die Leitung meldet sich wegen der Übergabe.').first()).toBeVisible();
});

test('Spielesammlung: Suche und Filter', async ({ page }) => {
	await page.goto('/spiele');
	await page.getByRole('searchbox').fill('staffel');
	await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Laternen-Staffel']);
	await page.getByRole('searchbox').fill('');
	await page.getByRole('radio', { name: 'bis 15 Min' }).check();
	await expect(page.getByText('4 Spiele')).toBeVisible();
});

test('Hilfe ist von jeder Seite erreichbar und nennt Rat auf Draht', async ({ page }, info) => {
	await page.goto('/fundbuero');
	if (info.project.name === 'handy') {
		await page.getByRole('link', { name: 'Hilfe und Kinderschutz' }).click();
	} else {
		await page
			.getByRole('navigation', { name: 'Hauptnavigation' })
			.locator('visible=true')
			.getByRole('link', { name: 'Hilfe & Kinderschutz' })
			.click();
	}
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hilfe & Kinderschutz');
	// Kein direkter Anruf: erst eine Rückfrage, dann der Link zum Wählen.
	await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
	await page.getByRole('button', { name: /112/ }).click();
	await expect(page.getByText('112 jetzt anrufen?')).toBeVisible();
	await expect(page.getByRole('link', { name: 'Anrufen' })).toHaveAttribute('href', 'tel:112');
	await page.getByRole('button', { name: 'Abbrechen' }).click();
	await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
});

test('Einstellungen: Foto-Zustimmungen erst nach Grundzustimmung', async ({ page }) => {
	await page.goto('/einstellungen');
	const galerie = page.getByRole('switch', { name: 'Interne Galerie' });
	await expect(galerie).toBeDisabled();
	await page.getByRole('switch', { name: 'Darf fotografiert werden' }).check();
	await expect(galerie).toBeEnabled();
});

for (const pfad of [
	'/',
	'/kalender',
	'/aktionen',
	'/minis',
	'/spiele',
	'/fundbuero',
	'/galerie',
	'/mehr',
	'/hilfe',
	'/einstellungen'
]) {
	test(`kein seitliches Scrollen auf ${pfad}`, async ({ page }) => {
		await page.goto(pfad);
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
		const breiter = await page.evaluate(
			() => document.documentElement.scrollWidth > window.innerWidth + 1
		);
		expect(breiter).toBe(false);
	});
}
