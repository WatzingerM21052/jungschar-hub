import { expect, test } from '@playwright/test';

const anmeldeKnopf = (page: import('@playwright/test').Page, name: RegExp) =>
	page.getByRole('button', { name });

test('Ohne Anmeldung geht es zur Anmeldeseite, Hilfe bleibt offen', async ({ page }) => {
	await page.goto('/kalender');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anmelden');
	await expect(anmeldeKnopf(page, /Als Mitglied ab 18 anmelden/)).toBeEnabled();

	await page.goto('/hilfe');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hilfe & Kinderschutz');

	// Ohne Anmeldung kein voller Rahmen mit (veralteter) Identität (K-2, Review Task 2).
	await expect(page.getByRole('button', { name: 'Abmelden' })).toHaveCount(0);
	await expect(page.getByText('Du siehst die App als')).toHaveCount(0);
	const zurAnmeldung = page.getByRole('link', { name: 'Zur Anmeldung' });
	await expect(zurAnmeldung).toBeVisible();
	await zurAnmeldung.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anmelden');
});

test('Als Admin anmelden, Neuladen behält die Anmeldung, Abmelden', async ({ page }) => {
	await page.goto('/');
	await anmeldeKnopf(page, /Als Admin anmelden/).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await expect(page.getByText('3 Gruppen')).toBeVisible();

	await page.reload();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await expect(page.getByText('3 Gruppen')).toBeVisible();

	// Abmelden sitzt am Handy unter „Mehr“, am PC in der Seitenleiste.
	const amHandy = (page.viewportSize()?.width ?? 0) < 960;
	if (amHandy) {
		await page
			.getByRole('navigation', { name: 'Hauptnavigation' })
			.locator('visible=true')
			.getByRole('link', { name: 'Mehr' })
			.click();
		await page.getByRole('main').getByRole('button', { name: 'Abmelden' }).click();
	} else {
		// „visible=true" muss an einen Locator angehängt werden (sonst liefert es 0 Treffer);
		// dieselbe Technik wie `hauptnavigation` in e2e-hilfen.ts.
		await page
			.getByRole('navigation', { name: 'Hauptnavigation' })
			.locator('visible=true')
			.getByRole('button', { name: 'Abmelden' })
			.click();
	}
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anmelden');

	// Regression (K-1, Review Task 2): Browser-Zurück ist eine clientseitige
	// Navigation; der Wächter muss auch dabei greifen, nicht nur bei page.goto.
	// Keine Prüfung auf page.toHaveURL hier (F3, Review): SvelteKit aktualisiert
	// die Adresszeile bei einem redirect() aus load während einer Popstate-
	// Navigation nicht (siehe client.js, `popped` überspringt replaceState/
	// pushState) – die Leiste bliebe bei der alten (geschützten) URL, auch wenn
	// der Wächter korrekt greift und die geschützte Seite nicht mehr zeigt.
	await page.goBack();
	// page.goBack() kehrt zurück, bevor SvelteKit die zurückgesprungene Route
	// fertig geladen hat; direkt danach kann noch kurz die alte /anmelden-Seite
	// sichtbar sein, auch wenn der Wächter (Bug) gar nicht greift und die Seite
	// gleich darauf zur geschützten Ansicht wechselt. Kurze Wartezeit, damit wir
	// den tatsächlich geladenen – nicht den kurz noch sichtbaren alten – Zustand
	// prüfen (sonst wäre dieser Test für den Regressionsfall blind).
	await page.waitForTimeout(300);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anmelden');
	await expect(page.getByRole('button', { name: 'Abmelden' })).toHaveCount(0);

	await page.goto('/leitung');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anmelden');
});

test('Als Sarah anmelden zeigt die Gruppe Wichtel', async ({ page }) => {
	await page.goto('/anmelden');
	await anmeldeKnopf(page, /Sarah/).click();
	await expect(page.getByText('Gruppe Wichtel · 6–7 Jahre')).toBeVisible();
});

test('Als Elternteil anmelden führt zur Startseite der Familie', async ({ page }) => {
	await page.goto('/anmelden');
	await anmeldeKnopf(page, /Als Elternteil anmelden/).click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');
});

test('Als Mitglied ab 18 anmelden führt zur eigenen Startseite von Elias', async ({ page }) => {
	await page.goto('/anmelden');
	await anmeldeKnopf(page, /Als Mitglied ab 18 anmelden/).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hallo, Elias');

	// Neuladen behält die Ansicht: weiter Elias, nicht Sophie (beide „jugend“).
	await page.reload();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hallo, Elias');
});

test('Browser-Zurück im selben Moment wie Abmelden zeigt den Leitungsraum nicht kurz an', async ({
	page
}) => {
	// Regression: RollenSchalter `raus()` navigiert erst (await goto zu
	// /anmelden), meldet danach ab. Browser-Zurück kann dieses `goto`
	// überholen: Es landet wieder auf /leitung, während `sitzung.angemeldet`
	// im Moment der Routenprüfung noch `true` ist (der Wächter in +layout.ts
	// lässt das durch); erst danach wird abgemeldet. +layout.svelte darf dann
	// nicht kurz den Leitungsraum im abgemeldeten Rahmen zeigen.
	await page.goto('/');
	await anmeldeKnopf(page, /Als Admin anmelden/).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');

	const amHandy = (page.viewportSize()?.width ?? 0) < 960;
	if (amHandy) {
		await page
			.getByRole('navigation', { name: 'Hauptnavigation' })
			.locator('visible=true')
			.getByRole('link', { name: 'Mehr' })
			.click();
	}
	const abmeldenKnopf = amHandy
		? page.getByRole('main').getByRole('button', { name: 'Abmelden' })
		: page
				.getByRole('navigation', { name: 'Hauptnavigation' })
				.locator('visible=true')
				.getByRole('button', { name: 'Abmelden' });

	// Klick und Browser-Zurück in einer `evaluate`-Ausführung (also im selben
	// Tick, bevor das `await goto` in `raus()` fertig ist) – nur so entsteht
	// das Zeitfenster des Bugs zuverlässig, nicht nur gelegentlich.
	await abmeldenKnopf.evaluate((knopf) => {
		(knopf as HTMLButtonElement).click();
		history.back();
	});

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anmelden');
	await expect(page.getByRole('heading', { level: 1, name: 'Leitungsraum' })).toBeHidden();
});

test('GL zugleich Elternteil (Kette 2): Neuladen auf Bens Stammblatt bleibt Elternteil, Kopfzeile Katrin', async ({
	page
}) => {
	await page.goto('/');
	await anmeldeKnopf(page, /Katrin · Leitung Füchse/).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await page
		.getByRole('region', { name: /^Meine Kinder/ })
		.getByRole('link', { name: 'Alle Infos zu deinen Kindern' })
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
	// Kopfzeile und Navigation bleiben bei Katrin (Leitung).
	await expect(page.getByText('Leitung Füchse').locator('visible=true').first()).toBeVisible();
	await expect(
		page
			.getByRole('navigation', { name: 'Hauptnavigation' })
			.locator('visible=true')
			.getByRole('link', { name: 'Leitungsraum' })
	).toBeVisible();
});
