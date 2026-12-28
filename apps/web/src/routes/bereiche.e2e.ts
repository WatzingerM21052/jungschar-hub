import { expect, filterAufklappen, test, ueberProfilMenue, waehle } from '../lib/e2e-hilfen';

test('Kalender: Liste filtern und Monatsansicht mit Tagesauswahl', async ({ page }) => {
	await page.goto('/kalender');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kalender');
	// Eltern filtern nach Kind: Lena ist nur bei den Füchsen, also kein Gottesdienst.
	await filterAufklappen(page);
	await waehle(page.getByLabel('Ansicht für'), 'Lena · Füchse');
	await expect(page.getByText('Gruppenstunde Füchse').first()).toBeVisible();
	await expect(page.getByText('Pfarrgottesdienst')).toHaveCount(0);
	await waehle(page.getByLabel('Ansicht für'), 'Alle Kinder');
	await page.getByRole('radio', { name: 'Monat' }).check();
	// Rework P8: Die Monatsansicht beginnt im aktuellen Monat, heute ist gewählt.
	await expect(page.getByRole('gridcell', { selected: true })).toHaveCount(1);
	await expect(page.getByRole('button', { name: 'Zum heutigen Tag' })).toHaveCount(0);
	// Zum Oktober der Testdaten zurückblättern (höchstens zwei Monate, 13.10. bis 12.12.).
	const oktober = page.getByRole('heading', { level: 2, name: 'Oktober 2026' });
	for (let i = 0; i < 2 && !(await oktober.isVisible()); i++)
		await page.getByRole('button', { name: 'Voriger Monat' }).click();
	await expect(oktober).toBeVisible();
	await page.getByRole('gridcell', { name: /Sonntag, 18\. Oktober/ }).click();
	await expect(page.getByRole('heading', { name: 'Sonntag, 18. Oktober' })).toBeVisible();
	await expect(page.getByRole('gridcell', { selected: true })).toHaveAccessibleName(
		/Sonntag, 18\. Oktober/
	);
});

test('Aktionen: Übersicht, Detailseite und echte Anmeldung mit Rückfrage', async ({ page }) => {
	await page.goto('/aktionen');
	await page.getByRole('link', { name: /Jungscharlager 2027/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jungscharlager 2027');
	await page.getByRole('button', { name: 'Lena anmelden' }).click();
	const dialog = page.getByRole('dialog', { name: 'Lena anmelden?' });
	await dialog.getByRole('button', { name: 'Verbindlich anmelden' }).click();
	await expect(dialog).toBeHidden();
	await expect(page.getByRole('button', { name: 'Abmelden' })).toBeVisible();
	await expect(page.getByText('24 von 40 Plätzen vergeben')).toBeVisible();
});

test('Aktionen: direkter Link auf eine Detailseite funktioniert', async ({ page }) => {
	await page.goto('/aktionen/herbstausflug');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Herbstausflug Tierpark');
});

test('Minis: „Ich kann nicht“ mit Rückfrage, Rückgängig in der Meldung (P9a)', async ({ page }) => {
	await page.goto('/minis');
	const main = page.getByRole('main');
	await expect(main.getByRole('region', { name: 'Meine Minis' })).toBeVisible();
	// D3: Je nach Stichtag liegt der nächste offene Gottesdienst in einer Woche unter
	// „Danach“ (z. B. „geschafft“ oder Woche für alle ohne Knöpfe): Wochen aufklappen.
	const kannNicht = main.getByRole('button', { name: /^Jonas kann nicht/ });
	const danach = main.getByRole('region', { name: 'Danach' });
	for (let offen = 1; !(await kannNicht.count()) && offen <= 6; offen++) {
		const zu = danach.locator('button[aria-expanded="false"]');
		if (!(await zu.count())) break;
		await zu.first().click();
		await expect(danach.locator('button[aria-expanded="true"]')).toHaveCount(offen);
	}
	await kannNicht.first().click();
	const frage = page.getByRole('dialog', { name: 'Für diesen Gottesdienst abmelden?' });
	await expect(frage).toContainText('Die Abmeldung steht dann für alle Minis im Reiter');
	await frage.getByRole('button', { name: 'Abmelden' }).click();
	// Der Status am Gottesdienst (nicht der Abschnitt „Vertretung gesucht“ fremder Minis).
	const status = main.getByRole('listitem').getByText('Vertretung gesucht', { exact: true });
	await expect(status).toBeVisible();
	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).click();
	await expect(status).toHaveCount(0);
});

test('Aktionen: Anmelde-Knöpfe passen zum Konto', async ({ page }) => {
	await page.goto('/aktionen/lager-2027');
	// Ein Knopf, das Kind wählt man im Auswahlfeld.
	await expect(page.getByRole('button', { name: /anmelden/ })).toHaveCount(1);
	await expect(page.getByRole('button', { name: 'Lena anmelden' })).toBeVisible();
	await waehle(page.getByLabel('Wen anmelden?'), 'Jonas');
	await expect(page.getByRole('button', { name: 'Jonas anmelden' })).toBeVisible();
});

test('Minis: Vertretung übernehmen mit Rückfrage und Glossar (P9a)', async ({ page }) => {
	await page.goto('/minis');
	await page.getByRole('radio', { name: /^Gesucht/ }).check();
	await page
		.getByRole('button', { name: /^Jonas übernimmt: / })
		.first()
		.click();
	await page
		.getByRole('dialog', { name: 'Vertretung übernehmen?' })
		.getByRole('button', { name: 'Übernehmen' })
		.click();
	const status = page.getByRole('main').getByText('Jonas übernimmt, wartet auf Bestätigung');
	await expect(status).toBeVisible();
	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).click();
	await expect(status).toHaveCount(0);
	// Design-Runde B2: Erklärungen im ⓘ am Titel, P9a ohne liturgische Begriffe.
	await expect(page.getByRole('radio', { name: 'Was ist was?' })).toHaveCount(0);
	await page.getByRole('button', { name: 'Was heißt „Minis“?' }).click();
	await expect(page.getByRole('dialog').getByText('Obermini', { exact: true })).toBeVisible();
});

test('Fundbüro: „Das gehört uns“ sofort, mit Rückgängig', async ({ page }) => {
	await page.goto('/fundbuero');
	// Fundbüro v3: Antippen öffnet die Detailansicht, dort „Das gehört uns!“.
	const karten = page.getByRole('main').getByRole('list').getByRole('button');
	await expect(karten).toHaveCount(5);
	await page.getByRole('button', { name: /^Trinkflasche/ }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Das gehört uns!' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('status')).toContainText(
		'Die Leitung meldet sich wegen der Übergabe.'
	);
	await expect(page.getByRole('button', { name: /^Trinkflasche.*Gemeldet/ })).toBeVisible();
	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).click();
	await expect(page.getByRole('status')).toContainText('Rückgängig gemacht.');
	await expect(page.getByRole('button', { name: /^Trinkflasche.*Gemeldet/ })).toHaveCount(0);
});

test('Spielesammlung: Suche und Filter', async ({ page }) => {
	await page.goto('/spiele');
	await page.getByRole('searchbox').fill('laternen');
	await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Laternen-Staffel']);
	await page.getByRole('searchbox').fill('');
	await expect(page.getByRole('status').filter({ hasText: /Spiele?$/ })).not.toHaveText('1 Spiel');
	const alle = Number(
		(
			await page
				.getByRole('status')
				.filter({ hasText: /Spiele$/ })
				.textContent()
		)?.match(/\d+/)?.[0]
	);
	await filterAufklappen(page);
	await page.getByRole('spinbutton', { name: 'Dauer bis' }).fill('15');
	// Seit der großen Sammlung (User 30.11.): weniger als alle, aber mehr als eines.
	await expect(async () => {
		const n = Number(
			(
				await page
					.getByRole('status')
					.filter({ hasText: /Spiele$/ })
					.textContent()
			)?.match(/\d+/)?.[0]
		);
		expect(n).toBeGreaterThan(1);
		expect(n).toBeLessThan(alle);
	}).toPass();
});

test('Hilfe ist von jeder Seite erreichbar und nennt Rat auf Draht', async ({ page }) => {
	await page.goto('/fundbuero');
	// Seit Rework P4 über das Profilmenü (am PC wie am Handy) und den Footer.
	await ueberProfilMenue(page, 'Hilfe & Kinderschutz');
	// Nummern nur zum Lesen: kein tel:-Link und kein Knopf, damit Kinder nicht aus Versehen anrufen.
	await expect(page.getByText('147', { exact: true }).first()).toBeVisible();
	await expect(page.getByText('112', { exact: true })).toBeVisible();
	await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
	await expect(page.getByRole('main').getByRole('button')).toHaveCount(0);
});

// Design-Runde D2: Fotos sind nur im Stammblatt geregelt. Seit dem Struktur-Audit
// (1.12., Nr. 3) haben die Einstellungen dazu gar nichts mehr, der Weg führt über Meine Kinder.
test('Einstellungen ohne Fotos, die Foto-Zeile steht im Stammblatt', async ({ page }) => {
	await page.goto('/einstellungen');
	await expect(page.getByRole('switch', { name: /fotografiert|Galerie/ })).toHaveCount(0);
	await expect(page.getByRole('link', { name: /Fotos von/ })).toHaveCount(0);
	await page.goto('/mehr/kinder/k-jonas#fotos');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jonas Berger');
	const zeile = page.locator('#fotos');
	await expect(zeile).toBeVisible();
	await expect(zeile).toContainText('Noch nicht gewählt');
	await expect(zeile.getByRole('button', { name: 'Fotos ändern' })).toBeVisible();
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
	'/einstellungen',
	// Rework P4
	'/profil',
	'/konto',
	'/konto/einladen',
	'/einladung',
	'/neues-passwort',
	'/einrichten',
	'/anleitung',
	'/impressum',
	'/datenschutz',
	'/nutzungsbedingungen',
	'/alben',
	'/feedback'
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
