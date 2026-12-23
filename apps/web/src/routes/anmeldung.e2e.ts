import { expect, test } from '@playwright/test';
import { angemeldetAls, ausloggen, profilMenueOeffnen, profilPunkt } from '../lib/e2e-hilfen';

const loginKnopf = (page: import('@playwright/test').Page, name: RegExp) =>
	page.getByRole('button', { name });

test('Ohne Login geht es zur Login-Seite, Hilfe bleibt offen', async ({ page }) => {
	await page.goto('/kalender');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Einloggen');
	await expect(loginKnopf(page, /Als Mitglied ab 18 einloggen/)).toBeEnabled();

	await page.goto('/hilfe');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hilfe & Kinderschutz');

	// Ohne Login kein voller Rahmen mit (veralteter) Identität (K-2, Review Task 2).
	await expect(page.getByRole('button', { name: 'Ausloggen' })).toHaveCount(0);
	await expect(page.getByText('Du siehst die App als')).toHaveCount(0);
	const zumLogin = page.getByRole('link', { name: 'Zum Einloggen' });
	await expect(zumLogin).toBeVisible();
	await zumLogin.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Einloggen');
});

test('Als Admin einloggen, Neuladen behält den Login, Ausloggen', async ({ page }) => {
	await page.goto('/');
	await loginKnopf(page, /Als Admin einloggen/).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await expect(page.getByText('3 Gruppen')).toBeVisible();

	await page.reload();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await expect(page.getByText('3 Gruppen')).toBeVisible();

	// Ausloggen sitzt seit Rework P4 im Profilmenü, am PC wie am Handy.
	await ausloggen(page);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Einloggen');
	await expect(page).toHaveURL(/\/einloggen$/);

	// Regression (K-1, Review Task 2): Browser-Zurück ist eine clientseitige
	// Navigation; der Wächter muss auch dabei greifen, nicht nur bei page.goto.
	// Keine Prüfung auf page.toHaveURL hier (F3, Review): SvelteKit aktualisiert
	// die Adresszeile bei einem redirect() aus load während einer Popstate-
	// Navigation nicht (siehe client.js, `popped` überspringt replaceState/
	// pushState) – die Leiste bliebe bei der alten (geschützten) URL, auch wenn
	// der Wächter korrekt greift und die geschützte Seite nicht mehr zeigt.
	await page.goBack();
	// page.goBack() kehrt zurück, bevor SvelteKit die zurückgesprungene Route
	// fertig geladen hat; direkt danach kann noch kurz die alte /einloggen-Seite
	// sichtbar sein, auch wenn der Wächter (Bug) gar nicht greift und die Seite
	// gleich darauf zur geschützten Ansicht wechselt. Kurze Wartezeit, damit wir
	// den tatsächlich geladenen – nicht den kurz noch sichtbaren alten – Zustand
	// prüfen (sonst wäre dieser Test für den Regressionsfall blind).
	await page.waitForTimeout(300);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Einloggen');
	await expect(page.getByRole('button', { name: 'Ausloggen' })).toHaveCount(0);

	await page.goto('/leitung');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Einloggen');
});

test('Als Sarah einloggen zeigt die Gruppe Wichtel', async ({ page }) => {
	await page.goto('/einloggen');
	await loginKnopf(page, /Sarah/).click();
	await expect(
		page.getByRole('region', { name: 'Auf einen Blick' }).getByText('Gruppe Wichtel')
	).toBeVisible();
});

test('Als Elternteil einloggen führt zur Startseite der Familie', async ({ page }) => {
	await page.goto('/einloggen');
	await loginKnopf(page, /Als Elternteil einloggen.*Berger/).click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');
});

test('Als Mitglied ab 18 einloggen führt zur eigenen Startseite von Elias', async ({ page }) => {
	await page.goto('/einloggen');
	await loginKnopf(page, /Als Mitglied ab 18 einloggen/).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hallo, Elias');

	// Neuladen behält die Ansicht: weiter Elias, nicht Sophie (beide „jugend“).
	await page.reload();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hallo, Elias');
});

test('Browser-Zurück im selben Moment wie Ausloggen zeigt den Leitungsraum nicht kurz an', async ({
	page
}) => {
	// Regression: `ausloggen()` im Profilmenü (früher RollenSchalter `raus()`) navigiert erst (await goto zu
	// /einloggen), loggt danach aus. Browser-Zurück kann dieses `goto`
	// überholen: Es landet wieder auf /leitung, während `sitzung.angemeldet`
	// im Moment der Routenprüfung noch `true` ist (der Wächter in +layout.ts
	// lässt das durch); erst danach wird ausgeloggt. +layout.svelte darf dann
	// nicht kurz den Leitungsraum im ausgeloggten Rahmen zeigen.
	await page.goto('/');
	await loginKnopf(page, /Als Admin einloggen/).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');

	await profilMenueOeffnen(page);
	const ausloggenKnopf = profilPunkt(page, 'Ausloggen', 'button');

	// Klick und Browser-Zurück in einer `evaluate`-Ausführung (also im selben
	// Tick, bevor das `await goto` in `ausloggen()` fertig ist) – nur so entsteht
	// das Zeitfenster des Bugs zuverlässig, nicht nur gelegentlich.
	await ausloggenKnopf.evaluate((knopf) => {
		(knopf as HTMLButtonElement).click();
		history.back();
	});

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Einloggen');
	await expect(page.getByRole('heading', { level: 1, name: 'Leitungsraum' })).toBeHidden();
});

test('GL zugleich Elternteil (Kette 2): Neuladen auf Bens Stammblatt bleibt Elternteil, Konto Katrin', async ({
	page
}) => {
	await page.goto('/');
	await loginKnopf(page, /Katrin · Leitung Füchse/).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Meine Kinder/ })
		.click();
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Ben Huber/ })
		.click();
	await expect(page).toHaveURL(/\/mehr\/kinder\/k-ben$/);

	await page.reload();
	await expect(page).toHaveURL(/\/mehr\/kinder\/k-ben$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ben Huber');
	// Als Elternteil bearbeitbar (am Handy erst den Abschnitt aufklappen).
	const erlaubnisse = page
		.locator('.abschnitt')
		.filter({ has: page.getByText('Erlaubnisse', { exact: true }) });
	if (await erlaubnisse.evaluate((el) => el instanceof HTMLDetailsElement && !el.open))
		await erlaubnisse.locator('summary').click();
	await expect(page.getByRole('button', { name: 'Erlaubnisse bearbeiten' })).toBeVisible();
	// Kontoanzeige und Navigation bleiben bei Katrin (Leitung). Der Name steht nicht
	// in der Kopfleiste, sondern seit Rework P4 im Kopf des Profilmenüs.
	const nav = page.getByRole('navigation', { name: 'Hauptnavigation' }).locator('visible=true');
	await expect(nav.getByRole('link', { name: 'Leitungsraum' })).toBeVisible();
	await expect(page.getByRole('banner').locator('visible=true')).not.toContainText('Katrin');
	await angemeldetAls(page, 'Leitung Füchse');
});

test('Alte Adresse /anmelden leitet auf /einloggen um, Einloggen als Elternteil klappt', async ({
	page
}) => {
	await page.goto('/anmelden');
	await expect(page).toHaveURL(/\/einloggen$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Einloggen');
	await loginKnopf(page, /Als Elternteil einloggen.*Berger/).click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');

	// Eingeloggt führt die alte Adresse ebenfalls zur Login-Seite (Lesezeichen).
	await page.goto('/anmelden');
	await expect(page).toHaveURL(/\/einloggen$/);
});
