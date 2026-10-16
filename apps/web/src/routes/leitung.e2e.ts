import { expect, test } from '@playwright/test';
import {
	alsLeitung,
	hauptnavigation,
	ueberMehr,
	ueberMehrAlsLeitung,
	zurStartseite
} from '../lib/e2e-hilfen';

test('Leitungsraum: Bitte erledigen, Bereiche mit Stand, keine zweite Leiste', async ({ page }) => {
	await alsLeitung(page);
	await expect(page.getByRole('link', { name: /1 Tausch wartet auf Bestätigung/ })).toBeVisible();
	const bereiche = page.getByRole('region', { name: 'Deine Bereiche' });
	await expect(bereiche.getByRole('link', { name: /Minis.*1 Tausch zu bestätigen/ })).toBeVisible();
	await expect(page.getByRole('navigation', { name: 'Leitungsbereich' })).toHaveCount(0);

	// Schnellweg auf der Karte „Gruppe“, zurück über den Rücklink.
	await bereiche.getByRole('link', { name: 'Abzeichen vergeben' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Abzeichen vergeben');
	await expect(hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await page.getByRole('link', { name: 'Zurück zum Leitungsraum' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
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

test('Leitung: Wechsel zum Elternkonto verlässt den Bereich', async ({ page }) => {
	await alsLeitung(page);
	await zurStartseite(page);
	await expect(page).toHaveURL(/\/$/);
	await expect(hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' })).toHaveCount(0);
	await expect(hauptnavigation(page).getByRole('link', { name: 'Kalender' })).toBeVisible();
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

test('Fundbüro: nur die Leitung trägt aus, sofort und mit Rückgängig', async ({ page }) => {
	await page.goto('/fundbuero');
	await expect(page.getByText('nach 8 Wochen')).toHaveCount(0);
	await expect(page.getByRole('button', { name: /Weitere Aktionen/ })).toHaveCount(0);
	await ueberMehrAlsLeitung(page, 'Fundbüro');
	await page.getByRole('button', { name: 'Weitere Aktionen: Trinkflasche' }).click();
	await page.getByRole('button', { name: 'Abgeholt, austragen' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Trinkflasche' })).toHaveCount(0);
	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).click();
	await expect(page.getByRole('heading', { name: 'Trinkflasche' })).toBeVisible();
});

test('MehrMenue: Escape schließt und gibt den Fokus zurück', async ({ page }) => {
	await ueberMehrAlsLeitung(page, 'Fundbüro');
	const ausloeser = page.getByRole('button', { name: 'Weitere Aktionen: Trinkflasche' });
	await ausloeser.click();
	await expect(ausloeser).toHaveAttribute('aria-expanded', 'true');
	await page.keyboard.press('Escape');
	await expect(ausloeser).toHaveAttribute('aria-expanded', 'false');
	await expect(ausloeser).toBeFocused();
});

test('Gruppen: Anwesenheit speichern, Abbrechen ändert nichts', async ({ page }) => {
	await page.goto('/leitung/gruppen');
	await expect(page.getByText('Deine Gruppe')).toBeVisible();
	await page.getByRole('checkbox', { name: 'Lena' }).check();
	await page.getByRole('checkbox', { name: 'Ben' }).check();
	await expect(page.getByText('2 von 9', { exact: true })).toBeVisible();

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

test('Abzeichen: an mehrere Kinder vergeben, erscheint im Abenteuer-Pass', async ({ page }) => {
	await page.goto('/leitung/abzeichen');
	await page.getByRole('radio', { name: /Rallye/ }).check();
	await expect(page.getByRole('checkbox', { name: /Lena/ })).toBeDisabled();
	await page.getByRole('button', { name: 'Ganze Gruppe' }).click();
	await expect(page.getByRole('button', { name: 'An 6 Kinder vergeben' })).toBeVisible();

	await page.getByRole('radio', { name: /Laternen gebastelt/ }).check();
	await page.getByRole('checkbox', { name: 'Lena' }).check();
	await page.getByRole('button', { name: 'An 1 Kind vergeben' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Ja, vergeben' }).click();
	await expect(page.getByRole('checkbox', { name: /Lena/ })).toBeDisabled();

	await zurStartseite(page);
	await ueberMehr(page, 'Abenteuer-Pass');
	await expect(page.getByRole('region', { name: 'Lenas Abenteuer-Pass' })).toContainText('Herbst');
});

test('Termine planen: Prüfung, Abbrechen, Speichern, erscheint im Kalender', async ({ page }) => {
	await page.goto('/leitung/termine');
	await page.getByRole('button', { name: 'Termin speichern' }).click();
	await expect(page.getByText('Bitte prüfe die markierten Felder.')).toBeVisible();
	await expect(page.getByLabel('Titel')).toBeFocused();
	await expect(page.getByLabel('Titel')).toHaveAttribute('aria-invalid', 'true');

	await page.getByLabel('Titel').fill('Kekse backen');
	await page.getByLabel('Datum').fill('2026-12-04');
	await page.getByLabel('Beginn').fill('16:00');
	await page.getByLabel('Ort').fill('Pfarrheim');
	await expect(page.getByText('Bitte prüfe die markierten Felder.')).toHaveCount(0);

	await page.getByRole('button', { name: 'Termin speichern' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
	await expect(
		page.getByRole('region', { name: 'Kommende Termine deiner Gruppe' })
	).not.toContainText('Kekse backen');

	await page.getByRole('button', { name: 'Termin speichern' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByRole('region', { name: 'Kommende Termine deiner Gruppe' })).toContainText(
		'Kekse backen'
	);
	await page.getByRole('link', { name: 'Im Kalender ansehen' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kalender');
	await expect(page.getByRole('main').getByText('Kekse backen')).toBeVisible();
});

test('Termine planen: Absagen markiert den Termin im Kalender', async ({ page }) => {
	await page.goto('/leitung/termine');
	await page.getByRole('button', { name: /Herbstwerkstatt am .* absagen/ }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Ja, absagen' }).click();
	await expect(
		page.getByRole('listitem').filter({ hasText: 'Herbstwerkstatt' }).getByText('Abgesagt')
	).toBeVisible();
});

test('Info an die Gruppe: nur an alle Eltern, erscheint bei der Familie', async ({ page }) => {
	await page.goto('/leitung/info');
	await expect(page.getByLabel('An', { exact: true })).toHaveValue('fuechse');
	await expect(page.getByRole('checkbox')).toHaveCount(0);
	await page.getByLabel('Betreff').fill('Ausflug am Samstag');
	await page.getByLabel('Nachricht').fill('Bitte Regenjacke mitnehmen.');
	await page.getByRole('button', { name: 'Info schicken' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Jetzt schicken' }).click();
	await expect(page.getByRole('heading', { name: 'Ausflug am Samstag' })).toBeVisible();

	// Bei der Familie steht die neue Info unter „Bitte erledigen“, Antippen öffnet sie.
	await zurStartseite(page);
	await page.getByRole('link', { name: /Neue Info der Füchse lesen.*Ausflug am Samstag/ }).click();
	await expect(page.getByText('Bitte Regenjacke mitnehmen.')).toBeVisible();
});

test('PC: Hilfe ist auch in der Leitungsansicht ohne Seitenscrollen erreichbar', async ({
	page
}, info) => {
	test.skip(info.project.name === 'handy', 'Seitenleiste gibt es nur am PC');
	await page.setViewportSize({ width: 1280, height: 640 });
	await page.goto('/leitung');
	const hilfe = page
		.getByRole('navigation', { name: 'Hauptnavigation' })
		.locator('visible=true')
		.getByRole('link', { name: 'Hilfe & Kinderschutz' });
	await hilfe.scrollIntoViewIfNeeded();
	await expect(hilfe).toBeInViewport();
	// Die Seitenleiste scrollt in sich, die Seite selbst bleibt oben.
	expect(await page.evaluate(() => window.scrollY)).toBe(0);
	await hilfe.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hilfe & Kinderschutz');
});

test('Anmeldungen: Liste passt zur Aktion, Küche zeigt Namen erst auf Nachfrage', async ({
	page
}) => {
	await page.goto('/leitung/aktionen');
	await expect(page.getByRole('heading', { name: 'Anmeldeliste (18)' })).toBeVisible();
	const tabelle = page.getByRole('table');
	await expect(tabelle).toContainText('Gluten');
	await expect(tabelle.getByRole('columnheader', { name: 'Namen' })).toHaveCount(0);

	await page.getByRole('button', { name: 'Namen für die Küche zeigen' }).click();
	await expect(tabelle.getByRole('row').filter({ hasText: 'Gluten' })).toContainText('Ben');

	await page.getByLabel('Aktion').selectOption('lager-2027');
	await expect(page.getByRole('heading', { name: 'Anmeldeliste (23)' })).toBeVisible();
	await expect(tabelle.getByRole('columnheader', { name: 'Namen' })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Als PDF exportieren' })).toBeDisabled();
});
