import type { Page } from '@playwright/test';
import { direktAls, expect, kontoWechseln, test, ueberAktivitaeten } from '../lib/e2e-hilfen';

/**
 * Rework P9f2b (Spez. §1–§4): Gewand, Ferien, Abschied, Verlauf. Der
 * Demo-Zustand lebt nur im Tab: zwischen den Rollen wird gewechselt
 * (`kontoWechseln`) und navigiert, nie neu geladen.
 */

/** Wie in minis-extras.e2e.ts: als Markus über „Deine Bereiche“ in den Minis-Plan. */
async function alsMarkusZumPlan(page: Page) {
	await kontoWechseln(page, /Markus/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /Minis/ })
		.click();
}

test('Gewand wird zu klein → Leitung erledigt (P9f2b)', async ({ page }) => {
	// Elias meldet für sich (eigenes Konto: „Mein Dienst“, Chip „Mein Gewand“).
	await direktAls(page, 'mitglied', '/minis');
	const chip = page.getByRole('region', { name: 'Mein Dienst' }).getByRole('button', {
		name: /^Mein Gewand:/
	});
	await expect(chip).toHaveText('Gewand 140');
	await chip.click();
	const d = page.getByRole('dialog', { name: 'Dein Gewand' });
	await d.getByRole('button', { name: /^Gewand wird zu klein/ }).click();
	await expect(d.getByText('Gewand zu klein gemeldet')).toBeVisible();
	await expect(page.getByRole('status').filter({ hasText: /^Gemeldet\./ })).toBeVisible();
	await d.getByRole('button', { name: 'Fertig' }).click();
	await expect(chip).toHaveText('Gewand · gemeldet');

	// Die Leitung sieht die Meldung unter „Bitte erledigen“ und setzt 145.
	await alsMarkusZumPlan(page);
	const sache = page
		.getByRole('listitem')
		.filter({ hasText: 'Elias: Gewand wird zu klein (jetzt 140)' });
	await expect(sache).toBeVisible();
	await sache.getByRole('combobox', { name: 'Neue Größe für Elias' }).selectOption('145');
	await sache.getByRole('button', { name: /^Erledigt: Gewand von Elias auf 145/ }).click();
	await expect(sache).toHaveCount(0);

	// Reiter „Minis“: Elias zeigt die neue Größe.
	await page.getByRole('radio', { name: 'Minis' }).check();
	await expect(
		page.getByRole('listitem').filter({ hasText: 'Elias' }).first().getByText('Gewand: 145')
	).toBeVisible();

	// Zurück bei Elias: Der Chip zeigt die neue Größe.
	await kontoWechseln(page, /Mitglied ab 18/);
	// Der Wechsel führt zur Startseite; erst danach weiter (sonst läuft der Klick ins Leere).
	await expect(page).toHaveURL(/\/$/);
	await ueberAktivitaeten(page, 'Minis');
	await expect(page.getByRole('button', { name: 'Mein Gewand: 145' })).toHaveText('Gewand 145');
});

test('Ferien-Abfrage: Leitung fragt, Familie antwortet, Vorschlag berücksichtigt (P9f2b)', async ({
	page
}) => {
	// Der neue Plan beginnt an jedem Stichtag am 10.1.2027; darin liegen echte OÖ-Ferienwochen
	// (Semester- und Osterferien 2027).
	await direktAls(page, 'minis', '/leitung/minis');
	await page.getByRole('radio', { name: 'Neuer Plan' }).check();
	const ferien = page.getByRole('region', { name: 'Ferien', exact: true });
	await expect(
		ferien.getByText(/^Im nächsten Plan lieg(t|en) \d+ Wochen? mit Ferien/)
	).toBeVisible();
	await ferien.getByRole('button', { name: 'Familien nach Ferien fragen' }).click();
	await page
		.getByRole('dialog', { name: 'Familien nach Ferien fragen' })
		.getByRole('button', { name: 'Fragen' })
		.click();
	await expect(
		page.getByRole('status').filter({ hasText: /^Die Familien sind gefragt\./ })
	).toBeVisible();

	// Elias antwortet: eine Ferienwoche „weg“.
	await kontoWechseln(page, /Mitglied ab 18/);
	await expect(page).toHaveURL(/\/$/);
	await ueberAktivitaeten(page, 'Minis');
	const zeile = page
		.getByRole('region', { name: /^Bitte antworten/ })
		.getByRole('listitem')
		.filter({ hasText: 'Ferienwochen angeben' });
	await zeile.getByRole('button', { name: 'Antworten' }).click();
	const d = page.getByRole('dialog', { name: 'Bist du in den Ferien weg?' });
	await d.getByRole('checkbox').first().check();
	await d.getByRole('button', { name: 'Speichern', exact: true }).click();
	await expect(page.getByRole('status').filter({ hasText: /^Gespeichert\. Danke!/ })).toBeVisible();
	await d.getByRole('button', { name: 'Fertig' }).click();
	// Review W1: Die Zeile bleibt bis zur Frist, beantwortet und mit „Ändern“.
	await expect(zeile.getByText('beantwortet')).toBeVisible();
	await expect(zeile.getByRole('button', { name: 'Ferienwochen ändern' })).toBeVisible();

	// Die Leitung sieht den Stand, der Vorschlag trägt die Marke „Ferien“.
	await alsMarkusZumPlan(page);
	await page.getByRole('radio', { name: 'Neuer Plan' }).check();
	await expect(ferien.getByText(/^1 von \d+ Familien hat geantwortet$/)).toBeVisible();
	await page.getByRole('button', { name: 'Vorschlag erstellen' }).click();
	await expect(page.locator('.wochen .ferien-marke').first()).toHaveText('Ferien');

	// Reiter „Minis“: Elias hat einen Zeitraum „kann nicht“.
	await page.getByRole('radio', { name: 'Minis', exact: true }).check();
	await expect(
		page
			.getByRole('listitem')
			.filter({ hasText: 'Elias' })
			.first()
			.getByText('1 Zeitraum „kann nicht“')
	).toBeVisible();
});
