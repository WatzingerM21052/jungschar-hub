import { expect, test, type Page } from '@playwright/test';

/** Rollenwechsel wie in der Testversion: über „Mehr“ (Handy) bzw. die Seitenleiste (PC). */
async function alsLeitung(page: Page, handy: boolean) {
	if (handy) {
		await page.goto('/mehr');
		await page.getByRole('radio', { name: 'Leitung' }).check();
		await page.getByRole('link', { name: /Leitungsbereich/ }).click();
	} else {
		await page.goto('/');
		await page
			.getByRole('navigation', { name: 'Hauptnavigation' })
			.locator('visible=true')
			.getByRole('radio', { name: 'Leitung' })
			.check();
		await page
			.getByRole('navigation', { name: 'Hauptnavigation' })
			.locator('visible=true')
			.getByRole('link', { name: 'Übersicht' })
			.last()
			.click();
	}
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Übersicht');
}

/** Auf „Mehr“ zur Leitung wechseln und dann in der App weiter (Neuladen setzt die Rolle zurück). */
async function ueberMehrAlsLeitung(page: Page, ziel: string) {
	await page.goto('/mehr');
	await page.getByRole('main').getByRole('radio', { name: 'Leitung' }).check();
	await page
		.getByRole('main')
		.getByRole('link', { name: new RegExp(ziel) })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(ziel);
}

test('Leitung: Rollenwechsel öffnet den Bereich mit Kennzahlen und Aufgaben', async ({
	page
}, info) => {
	await alsLeitung(page, info.project.name === 'handy');
	await expect(page.getByRole('list', { name: 'Kennzahlen' })).toContainText(
		'Tausche zu bestätigen'
	);
	await expect(page.getByRole('link', { name: /1 Tausch wartet auf Bestätigung/ })).toBeVisible();
});

test('Leitung: Tausch bestätigen ändert den Dienstplan', async ({ page }) => {
	await page.goto('/leitung/minis');
	await expect(page.getByRole('heading', { name: 'Hanna übernimmt für Elias' })).toBeVisible();

	// Abbrechen ändert nichts.
	await page.getByRole('button', { name: 'Tausch bestätigen' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
	await expect(page.getByRole('heading', { name: 'Hanna übernimmt für Elias' })).toBeVisible();

	await page.getByRole('button', { name: 'Tausch bestätigen' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Tausch bestätigen' }).click();
	await expect(page.getByText('Nichts zu bestätigen')).toBeVisible();

	await page.getByRole('radio', { name: 'Dienstplan bearbeiten' }).check();
	const plan = page.getByRole('region', { name: '30. Sonntag im Jahreskreis' });
	await expect(plan.getByRole('listitem').filter({ hasText: 'Weihrauchfass' })).toContainText(
		'Hanna'
	);
});

test('Leitung: freien Dienst einteilen, doppelt Eingeteilte sind gesperrt', async ({ page }) => {
	await page.goto('/leitung/minis');
	await page.getByRole('radio', { name: 'Dienstplan bearbeiten' }).check();
	await page.getByRole('button', { name: /Schiffchen am .* einteilen/ }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByRole('option', { name: 'Mia (schon eingeteilt)' })).toHaveAttribute(
		'disabled'
	);
	await dialog.getByRole('combobox').selectOption('Paul');
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	const plan = page.getByRole('region', { name: '29. Sonntag im Jahreskreis' });
	await expect(plan.getByRole('listitem').filter({ hasText: 'Schiffchen' })).toContainText('Paul');
});

test('Leitung: zurück auf „Familie“ verlässt den Bereich', async ({ page }, info) => {
	await alsLeitung(page, info.project.name === 'handy');
	const schalter =
		info.project.name === 'handy'
			? page.getByRole('link', { name: 'Mehr' })
			: page.getByRole('navigation', { name: 'Hauptnavigation' }).locator('visible=true');
	if (info.project.name === 'handy') {
		await schalter.click();
		await page.getByRole('radio', { name: 'Familie' }).check();
		await expect(page.getByRole('link', { name: /Leitungsbereich/ })).toHaveCount(0);
	} else {
		await schalter.getByRole('radio', { name: 'Familie' }).check();
		await expect(page).toHaveURL(/\/$/);
		await expect(schalter.getByRole('link', { name: 'Dienstplan' })).toHaveCount(0);
	}
});

test('Galerie: Leitung stellt die Sichtbarkeit pro Album ein', async ({ page }) => {
	await ueberMehrAlsLeitung(page, 'Galerie');
	await page.getByRole('button', { name: 'Sichtbarkeit von Lager 2026 ändern' }).click();
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('radio', { name: /Öffentlich/ }).check();
	await expect(dialog.getByText('Öffentlich heißt: für alle im Internet')).toBeVisible();
	// Abbrechen ändert nichts.
	await dialog.getByRole('button', { name: 'Abbrechen' }).click();
	const lager = page.getByRole('listitem').filter({ hasText: 'Lager 2026' });
	await expect(lager).toContainText('Familien, die dabei waren');

	await page.getByRole('button', { name: 'Sichtbarkeit von Lager 2026 ändern' }).click();
	await dialog.getByRole('radio', { name: /Alle Familien der Pfarre/ }).check();
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(lager).toContainText('Sichtbar für: Familien der Pfarre');
});

test('Fundbüro: Familien sehen kein Austragen, die Leitung trägt Abgeholtes aus', async ({
	page
}) => {
	await page.goto('/fundbuero');
	await expect(page.getByText('nach 8 Wochen')).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Abgeholt, austragen' })).toHaveCount(0);
	await ueberMehrAlsLeitung(page, 'Fundbüro');
	await page.getByRole('button', { name: 'Abgeholt, austragen' }).first().click();
	await page.getByRole('dialog').getByRole('button', { name: 'Ja, austragen' }).click();
	await expect(page.getByRole('heading', { name: 'Trinkflasche' })).toHaveCount(0);
});

test('Gruppen: Anwesenheit speichern, Abbrechen ändert nichts', async ({ page }) => {
	await page.goto('/leitung/gruppen');
	await expect(page.getByText('Deine Gruppe')).toBeVisible();
	await page.getByRole('checkbox', { name: 'Lena' }).check();
	await page.getByRole('checkbox', { name: 'Ben' }).check();
	await expect(page.getByText('2 von 7', { exact: true })).toBeVisible();

	await page.getByRole('button', { name: 'Anwesenheit speichern' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
	await expect(page.getByText('Noch nicht eingetragen.')).toBeVisible();

	await page.getByRole('button', { name: 'Anwesenheit speichern' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByText('Für diese Stunde ist die Anwesenheit eingetragen.')).toBeVisible();
});

test('Gruppen: Notfallkarte nur aufgeklappt und nur für die eigene Gruppe', async ({ page }) => {
	await page.goto('/leitung/gruppen');
	await expect(page.getByText('Zöliakie')).toHaveCount(0);
	const ben = page.getByRole('button', { name: /^Ben/ });
	await ben.click();
	await expect(ben).toHaveAttribute('aria-expanded', 'true');
	await expect(page.getByText('Zöliakie, nur glutenfreie Jause')).toBeVisible();

	await page.getByRole('radio', { name: 'Gruppe Wichtel' }).check();
	await expect(page.getByText('Nur für die Leitung dieser Gruppe')).toBeVisible();
	await expect(page.getByRole('button', { name: /Notfallkarte/ })).toHaveCount(0);
	await expect(page.getByRole('checkbox')).toHaveCount(0);
});

test('Abzeichen: an mehrere Kinder vergeben, erscheint im Abenteuer-Pass', async ({
	page
}, info) => {
	await page.goto('/leitung/abzeichen');
	await page.getByRole('radio', { name: /Rallye/ }).check();
	await expect(page.getByRole('checkbox', { name: /Lena/ })).toBeDisabled();
	await page.getByRole('button', { name: 'Ganze Gruppe' }).click();
	await expect(page.getByRole('button', { name: 'An 4 Kinder vergeben' })).toBeVisible();

	await page.getByRole('radio', { name: /Laternen gebastelt/ }).check();
	await page.getByRole('checkbox', { name: 'Lena' }).check();
	await page.getByRole('button', { name: 'An 1 Kind vergeben' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Ja, vergeben' }).click();
	await expect(page.getByRole('checkbox', { name: /Lena/ })).toBeDisabled();

	if (info.project.name === 'handy') {
		await page.getByRole('link', { name: 'Start' }).click();
	} else {
		await page
			.getByRole('navigation', { name: 'Hauptnavigation' })
			.locator('visible=true')
			.getByRole('link', { name: 'Übersicht' })
			.first()
			.click();
	}
	await expect(page.getByRole('region', { name: 'Lenas Abenteuer-Pass' })).toContainText('Herbst');
});
