import { expect, test } from '../lib/e2e-hilfen';

/*
 * Design-Runde B2 (Spez. §2.3): ⓘ und antippbare Begriffe öffnen eine
 * Erklärung im Dialog. Je Stelle: öffnen, Text sichtbar, schließen, Fokus zurück.
 */

test('Erlaubnis-Kachel „Kleingruppe“: ganzer Satz mit Vornamen, Esc schließt', async ({ page }) => {
	await page.goto('/mehr/kinder/k-lena');
	const erlaubnisse = page.locator('#erlaubnisse');
	// Am Handy ist der Abschnitt zum Aufklappen.
	if (await erlaubnisse.evaluate((el) => el instanceof HTMLDetailsElement && !el.open))
		await erlaubnisse.locator('summary').click();
	const kachel = erlaubnisse.getByRole('button', { name: /^Kleingruppe/ });
	await kachel.click();
	const dialog = page.getByRole('dialog', { name: 'Kleingruppe ohne Leitung' });
	await expect(dialog).toBeVisible();
	await expect(dialog).toContainText(
		/^.*Lena darf( nicht)? bei Aktionen in einer Kleingruppe ohne Leiter\*in unterwegs sein/
	);
	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(kachel).toBeFocused();

	// Das ⓘ am Kartentitel erklärt die Erlaubnisse allgemein.
	await erlaubnisse.getByRole('button', { name: 'Was heißt „Erlaubnisse“?' }).click();
	await expect(page.getByRole('dialog', { name: 'Erlaubnisse' })).toContainText(
		'Das entscheiden die Eltern'
	);
	await page.getByRole('dialog').getByRole('button', { name: 'Verstanden' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	// Der Abschnitt bleibt dabei, wie er war (das ⓘ steht am Handy im Aufklapp-Kopf).
	await expect(kachel).toBeVisible();
});

test('Minis: Glossar im ⓘ am Titel, kein Reiter „Was ist was?“ (P9a)', async ({ page }) => {
	await page.goto('/minis');
	await expect(page.getByRole('radio', { name: 'Was ist was?' })).toHaveCount(0);
	await page.getByRole('button', { name: 'Was heißt „Minis“?' }).click();
	const alle = page.getByRole('dialog', { name: 'Minis' });
	for (const d of ['Dienstwoche', 'Team', 'Obermini', 'Minis in Vorbereitung', 'Vertretung'])
		await expect(alle.getByText(d, { exact: true })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('Kalender: „Farben ⓘ“ zeigt die Gruppenfarben, unter dem Monat steht keine Legende', async ({
	page
}) => {
	await page.goto('/kalender');
	const farben = page.getByRole('button', { name: 'Was heißt „Farben im Kalender“?' });
	await expect(farben).toContainText('Farben');
	await farben.click();
	const dialog = page.getByRole('dialog', { name: 'Farben im Kalender' });
	await expect(dialog.getByRole('list', { name: 'Farben im Kalender' })).toBeVisible();
	await expect(dialog.getByText('Gruppe Füchse', { exact: true })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(farben).toBeFocused();

	// User 30.11.: Legenden nur noch im ⓘ-Dialog.
	await page.getByRole('radio', { name: 'Monat' }).check();
	await expect(page.getByRole('list', { name: 'Farben im Kalender' })).toHaveCount(0);
});

test('Testdaten-Badge im Kopf öffnet den Testhinweis', async ({ page }) => {
	await page.goto('/');
	const badge = page
		.getByRole('button', { name: 'Was heißt „Testdaten“?' })
		.locator('visible=true');
	await expect(badge).toHaveCount(1);
	await badge.click();
	const dialog = page.getByRole('dialog', { name: 'Testdaten' });
	await expect(dialog).toContainText('Alle Namen, Kinder und Termine sind erfunden.');
	await dialog.getByRole('button', { name: 'Verstanden' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(badge).toBeFocused();
});

test('ⓘ hat 44 px Trefferfläche und schließt per Tipp auf den Hintergrund', async ({ page }) => {
	await page.goto('/galerie');
	const info = page.getByRole('button', { name: 'Was heißt „So schützen wir die Fotos“?' });
	const box = (await info.boundingBox())!;
	expect(box.width).toBeGreaterThanOrEqual(44);
	expect(box.height).toBeGreaterThanOrEqual(44);
	await info.click();
	await expect(page.getByRole('dialog')).toContainText('Ein Widerruf blendet es sofort aus.');
	await page.mouse.click(5, 5);
	await expect(page.getByRole('dialog')).toHaveCount(0);
});
