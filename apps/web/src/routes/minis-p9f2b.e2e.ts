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
	await sache.getByRole('combobox', { name: 'Neue Größe für Elias' }).fill('145');
	await sache.getByRole('button', { name: /^Erledigt: Gewand von Elias auf 145/ }).click();
	await expect(sache).toHaveCount(0);

	// Reiter „Minis“: Elias zeigt die neue Größe.
	await page.getByRole('radio', { name: 'Minis' }).check();
	await expect(
		page
			.getByRole('region', { name: 'Alle Minis' })
			.getByRole('listitem')
			.filter({ hasText: 'Elias' })
			.first()
			.getByText('Gewand: 145')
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
	// P9f2c: davor steht ggf. „auch Sonntag davor“; hier eine Ferienwoche.
	await d.getByRole('checkbox', { name: /Woche/ }).first().check();
	await expect(
		d.getByRole('checkbox', { name: /^auch Sonntag (davor|danach)/ }).first()
	).toBeVisible();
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

	// Reiter „Minis“: Elias hat eine Abwesenheit.
	await page.getByRole('radio', { name: 'Minis', exact: true }).check();
	// User 30.11.: Karten sind kompakt, die Abwesenheit steht im Detail-Dialog.
	await page
		.getByRole('region', { name: 'Alle Minis' })
		.getByRole('button', { name: 'Elias', exact: true })
		.first()
		.click();
	await expect(
		page.getByRole('dialog', { name: 'Elias' }).getByText('1 Abwesenheit')
	).toBeVisible();
});

test('Abschied: Familie meldet, Leitung bestätigt, fehlt im Plan, Dankesblatt (P9f2b)', async ({
	page
}) => {
	// 1–2. Elias meldet für sich (eigenes Konto): „Ich höre auf“, ab heute, Grund „Schule“.
	await direktAls(page, 'mitglied', '/minis');
	const main = page.getByRole('main');
	await main.getByRole('button', { name: 'Weitere Aktionen: Elias' }).click();
	await page.getByRole('button', { name: 'Ich höre auf', exact: true }).click();
	const melden = page.getByRole('dialog', { name: 'Ich höre auf' });
	await melden.getByLabel(/^Grund/).fill('Schule');
	await melden.getByRole('button', { name: 'Melden' }).click();
	await expect(main.getByText('Abschied gemeldet · wartet auf Bestätigung')).toBeVisible();

	// 3. Die Leitung sieht ihn unter „Bitte erledigen“, mit Grund.
	await alsMarkusZumPlan(page);
	const weitere = main.getByRole('button', { name: /^\+ \d+ weitere$/ });
	if (await weitere.isVisible()) await weitere.click();
	const sache = main.getByRole('listitem').filter({ hasText: /Elias hört auf \(ab / });
	await expect(sache.getByText('Grund: Schule')).toBeVisible();

	// 4. „Bestätigen“ zeigt die Folgen.
	await sache.getByRole('button', { name: 'Abschied von Elias bestätigen' }).click();
	const frage = page.getByRole('dialog', { name: 'Abschied bestätigen?' });
	await expect(
		frage.getByText(/Elias ist (noch in \d+ Dienstwoche|in keiner Dienstwoche)/)
	).toBeVisible();
	await frage.getByRole('button', { name: 'Abschied bestätigen' }).click();
	await expect(page.getByRole('status').filter({ hasText: /^Abschied bestätigt\./ })).toBeVisible();

	// 5. Reiter „Plan“: Wochen, die nach heute beginnen, nennen Elias nicht mehr.
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	await expect(page.locator('.heft .woche').first()).toBeVisible();
	const spaeter = await page.locator('.heft .woche').evaluateAll((zeilen) => {
		const d = new Date();
		const zwei = (n: number) => String(n).padStart(2, '0');
		const heute = `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
		return zeilen
			.map((z) => ({ beginn: z.id.slice(-10), text: z.textContent ?? '' }))
			.filter((z) => z.beginn > heute);
	});
	expect(spaeter.length).toBeGreaterThan(0);
	for (const z of spaeter) expect(z.text, z.beginn).not.toContain('Elias');

	// 6. Reiter „Minis“: „Ehemalige (1)“, Elias ⋯ „Dankesblatt drucken“.
	await page.getByRole('radio', { name: 'Minis', exact: true }).check();
	await main.getByRole('button', { name: 'Ehemalige (1)' }).click();
	await main.getByRole('button', { name: 'Weitere Aktionen: Elias' }).click();
	await page.getByRole('button', { name: 'Dankesblatt drucken' }).click();
	await expect(page).toHaveURL(/\/minis\/danke\/k-elias$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Danke, Elias!');
	await expect(page.locator('.urkunde').getByText(/^\d+ Dienste?$/)).toBeVisible();

	// 7. Druckansicht: nur das Blatt, die Leiste nicht.
	const drucken = page.getByRole('button', { name: 'Drucken / als PDF speichern' });
	await expect(drucken).toBeVisible();
	await page.emulateMedia({ media: 'print' });
	await expect(drucken).toBeHidden();
	await expect(page.locator('.urkunde')).toBeVisible();
});

test('Verlauf: Leitung filtert und sucht, Zurück auf „Minis“ (P9f2b)', async ({ page }) => {
	await direktAls(page, 'minis', '/leitung/minis');
	await page.getByRole('radio', { name: 'Minis' }).check();
	// Wunschliste 30.11.: Der Verlauf steht im Detail-Dialog der Mini-Karte.
	await page
		.getByRole('region', { name: 'Alle Minis' })
		.getByRole('button', { name: 'Elias', exact: true })
		.click();
	await page.getByRole('link', { name: 'Verlauf von Elias' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verlauf von Elias');
	await expect(page.getByText(/Mini seit|Dienste?/).first()).toBeVisible();
	const zeilen = page.locator('li[data-art]');
	expect(await zeilen.count()).toBeGreaterThan(0);

	// Nur Dienste: alle sichtbaren Zeilen sind Dienstwochen.
	await page.getByRole('radio', { name: 'Dienste', exact: true }).check();
	const n = await zeilen.count();
	expect(n).toBeGreaterThan(0);
	expect(await page.locator('li[data-art]:not([data-art="dienstwoche"])').count()).toBe(0);

	// Suche nach dem Titel der ersten Zeile.
	await page.getByRole('radio', { name: 'Alle', exact: true }).check();
	const titel = (await zeilen.first().locator('.titel .text').textContent())!.trim();
	const suche = page.getByRole('searchbox', { name: 'Suchen (Titel oder Ort)' });
	await suche.fill(titel);
	expect(await zeilen.count()).toBeGreaterThanOrEqual(1);
	for (const t of await zeilen.allTextContents()) expect(t).toContain(titel);

	await suche.fill('zzz');
	await expect(page.getByText('Keine Einträge für diese Auswahl.')).toBeVisible();
	await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
	await expect(suche).toHaveValue('');

	// Zurück auf den Reiter „Minis“.
	await page.getByRole('link', { name: 'Zurück zu Minis verwalten' }).click();
	await expect(page.getByRole('radio', { name: 'Minis' })).toBeChecked();
});

test('Verlauf: fremdes Kind ist nicht sichtbar und nennt keinen Namen (P9f2b)', async ({
	page
}) => {
	await direktAls(page, 'mitglied', '/minis/verlauf/k-jonas');
	await expect(page.getByText('Diesen Verlauf kannst du nicht sehen.')).toBeVisible();
	await expect(page.locator('main')).not.toContainText('Jonas');
	await expect(page).not.toHaveTitle(/Jonas/);
});

test('Verlauf: Familie über den Chip „Verlauf“ (P9f2b)', async ({ page }) => {
	await direktAls(page, 'eltern', '/minis');
	await page
		.getByRole('region', { name: 'Meine Minis' })
		.getByRole('link', { name: 'Verlauf von Jonas' })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verlauf von Jonas');
	if ((page.viewportSize()?.width ?? 0) < 960) {
		await page.setViewportSize({ width: 390, height: 844 });
		const breit = await page.evaluate(() => document.documentElement.scrollWidth);
		expect(breit).toBeLessThanOrEqual(390);
	}
	await page.getByRole('link', { name: 'Zurück zu den Minis' }).click();
	await expect(page).toHaveURL(/\/minis$/);
});
