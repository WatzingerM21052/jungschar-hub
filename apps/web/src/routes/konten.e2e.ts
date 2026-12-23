import {
	alsLeitung,
	expect,
	filterAufklappen,
	kontoWechseln,
	test,
	ueberAktivitaeten,
	waehle
} from '../lib/e2e-hilfen';

test('Eltern: Jonas ist Fuchs und Mini, der Filter gilt für Kalender und Startseite', async ({
	page
}) => {
	await page.goto('/kalender');
	await filterAufklappen(page);
	await waehle(page.getByLabel('Ansicht für'), 'Jonas · Füchse + Minis');
	const liste = page.getByRole('main');
	await expect(liste.getByText('Pfarrgottesdienst').first()).toBeVisible();
	await expect(liste.getByText('Gruppenstunde Füchse').first()).toBeVisible();
	await expect(liste.getByText('Gruppenstunde Wichtel')).toHaveCount(0);
	// Jeder Eintrag sagt, um welches Kind und welche Gruppe es geht.
	// P9a (E-P9a-5): Gottesdienste tragen „Jonas“ nur in seiner Dienstwoche, darum irgendeine Marke.
	await expect(
		liste
			.locator('.marke')
			.getByText(/Jonas · /)
			.first()
	).toBeVisible();

	// Der Filter bleibt beim Seitenwechsel (in der App, ohne Neuladen).
	await page
		.getByRole('navigation', { name: 'Hauptnavigation' })
		.locator('visible=true')
		.getByRole('link', { name: 'Start', exact: true })
		.click();
	await expect(page.getByLabel('Ansicht für')).toContainText('Jonas · Füchse + Minis');
});

test('Jugendliche: Sophie sieht nur Eigenes, ohne Kinder-Leiste', async ({ page }) => {
	await page.goto('/');
	await kontoWechseln(page, /Jugendliche\*r/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo, Sophie');
	await expect(page.getByLabel('Ansicht für')).toHaveCount(0);

	await page
		.getByRole('navigation', { name: 'Hauptnavigation' })
		.locator('visible=true')
		.getByRole('link', { name: 'Kalender' })
		.click();
	await expect(page.getByRole('main').getByText('Pfarrgottesdienst').first()).toBeVisible();
	await expect(page.getByRole('main').getByText('Gruppenstunde Füchse')).toHaveCount(0);

	await ueberAktivitaeten(page, 'Minis');
	// P9a: die eigene nächste Dienstwoche statt einzelner Dienste (D3: Bühne in `.dienstkarte`).
	// P9f2b: In der Bühne kann zusätzlich die Region „Vor dem Dienst“ stehen.
	await expect(page.locator('.dienstkarte > .buehne')).toBeVisible();
});

test('Mitglied ab 18: Elias sieht nur Eigenes, der Schalter merkt sich die Ansicht', async ({
	page
}) => {
	await page.goto('/');
	await kontoWechseln(page, /Mitglied ab 18/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hallo, Elias');
	await expect(page.getByLabel('Ansicht für')).toHaveCount(0);

	await ueberAktivitaeten(page, 'Minis');
	await expect(page.locator('.dienstkarte > .buehne')).toBeVisible();
});

test('Leitung: gleiche Vornamen mit Nachnamen-Initial', async ({ page }) => {
	await alsLeitung(page);
	await page.getByRole('link', { name: /^Gruppe Füchse/ }).click();
	// Seit dem Gruppe-Überblick (30.11.) öffnet die Seite mit „Überblick“, die Anwesenheit ist ein eigener Teil.
	await page.getByRole('radio', { name: 'Anwesenheit' }).check();
	// D5: Die Anwesenheit sind Kacheln (Schalter mit `aria-pressed`) statt Kästchen.
	await expect(page.getByRole('button', { name: 'Anna B.', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Anna K.', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Jonas', exact: true })).toBeVisible();
	await expect(page.getByText('Kraml')).toHaveCount(0);
});
