import {
	alsLeitung,
	amHandy,
	expect,
	hauptnavigation,
	leisteAufklappen,
	profilbild,
	test
} from '../lib/e2e-hilfen';

/*
 * Shell PC (Rework P3, Spez. §7): drei Zustände der Seitenleiste, einklappbare
 * Kategorien, Übersichten und die mitlaufende Kopfleiste. Die Fixture meldet
 * bei jedem Laden als Elternteil an; der Leistenzustand liegt in
 * `localStorage` und bleibt über das Neuladen erhalten.
 */
test.describe('PC-Seitenleiste (Rework P3)', () => {
	test.beforeEach(({ page }) => test.skip(amHandy(page), 'nur PC'));

	test('drei Zustände, nach Neuladen gemerkt', async ({ page }) => {
		await page.goto('/');
		const nav = hauptnavigation(page);
		await nav.getByRole('button', { name: 'Als Icon-Leiste zeigen' }).click();
		await expect(nav.getByRole('link', { name: 'Galerie' })).toBeVisible();
		await expect(nav.getByText('Entdecken', { exact: true })).toHaveCount(0);
		await page.reload();
		await expect(
			hauptnavigation(page).getByRole('button', { name: 'Leiste mit Namen zeigen' })
		).toBeVisible();

		const knopf = page.getByRole('button', { name: 'Navigation ausblenden' });
		await expect(knopf).toHaveAttribute('aria-expanded', 'true');
		await knopf.click();
		await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toHaveCount(0);
		const einblenden = page.getByRole('button', { name: 'Navigation einblenden' });
		await expect(einblenden).toHaveAttribute('aria-expanded', 'false');
		await expect(einblenden).toBeFocused();
		// Ohne Leiste stehen Wortmarke und Testversion in der Kopfleiste, der Inhalt nutzt die Breite.
		await expect(
			page.getByRole('banner').getByRole('link', { name: 'Jungschar-Hub' })
		).toBeVisible();
		// Nach der kurzen Breiten-Transition (160 ms).
		await expect.poll(async () => (await page.getByRole('main').boundingBox())!.x).toBe(0);

		await page.reload();
		await page.getByRole('button', { name: 'Navigation einblenden' }).click();
		await expect(
			hauptnavigation(page).getByRole('button', { name: 'Leiste mit Namen zeigen' })
		).toBeVisible();
		await expect(page.getByRole('banner').getByRole('link', { name: 'Jungschar-Hub' })).toHaveCount(
			0
		);
	});

	test('Kategorie klappen, beim Betreten öffnet sie sich, Name führt zur Übersicht', async ({
		page
	}) => {
		await page.goto('/');
		const nav = hauptnavigation(page);
		// Auf der Startseite ist alles zu, von Hand geht jede Kategorie auf.
		await expect(nav.getByRole('link', { name: 'Kalender' })).toBeVisible();
		await expect(nav.getByRole('button', { name: / zuklappen$/ })).toHaveCount(0);
		await nav.getByRole('button', { name: 'Aktivitäten aufklappen' }).click();
		await expect(nav.getByRole('link', { name: 'Minis', exact: true })).toBeVisible();
		await hauptnavigation(page).getByRole('link', { name: 'Entdecken', exact: true }).click();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Entdecken');
		await expect(
			hauptnavigation(page).getByRole('link', { name: 'Entdecken', exact: true })
		).toHaveAttribute('aria-current', 'page');
		await expect(hauptnavigation(page).getByRole('link', { name: 'Fundbüro' })).toBeVisible();
		await expect(nav.getByRole('button', { name: 'Aktivitäten aufklappen' })).toBeVisible();
		// Danach wieder zuklappbar, kein Knopf bleibt ohne Wirkung.
		await hauptnavigation(page).getByRole('button', { name: 'Entdecken zuklappen' }).click();
		await expect(hauptnavigation(page).getByRole('link', { name: 'Fundbüro' })).toBeHidden();
		// Zurück auf die Startseite: wieder alles zu.
		await nav.getByRole('link', { name: 'Start', exact: true }).click();
		await expect(nav.getByRole('button', { name: / zuklappen$/ })).toHaveCount(0);
	});

	test('direkt geladen: Die Kategorie der Seite ist offen', async ({ page }) => {
		await page.goto('/galerie');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Galerie');
		const galerie = hauptnavigation(page).getByRole('link', { name: 'Galerie' });
		await expect(galerie).toBeVisible();
		await expect(galerie).toHaveAttribute('aria-current', 'page');
	});

	test('Tab-Reihenfolge: Zum Inhalt, Kopfleiste, Seitenleiste (Fix-Runde 1, M5; Rework P4, P5)', async ({
		page
	}) => {
		await page.goto('/kalender');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kalender');
		await page.keyboard.press('Tab');
		await expect(page.getByRole('link', { name: 'Zum Inhalt springen' })).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(page.getByRole('button', { name: 'Navigation ausblenden' })).toBeFocused();
		// Seit P4 steht der Testdaten-Hinweis am PC immer in der Kopfleiste, rechts die
		// Glocke (P5) und das Profilbild.
		await page.keyboard.press('Tab');
		await expect(
			page.getByRole('banner').getByRole('button', { name: 'Was heißt „Testdaten“?' })
		).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(page.getByRole('combobox', { name: 'Suchen', exact: true })).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(
			page.getByRole('banner').getByRole('button', { name: /^Benachrichtigungen/ })
		).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(profilbild(page)).toBeFocused();
		await page.keyboard.press('Tab');
		// Danach die Seitenleiste, beginnend mit der Marke.
		const fokusInLeiste = await page.evaluate(
			() => !!document.activeElement?.closest('#hauptnavigation')
		);
		expect(fokusInLeiste).toBe(true);
		// Die Kopfleiste klebt weiter oben, auch nach dem Scrollen (lange Seite, Maus über dem Inhalt).
		await page.goto('/spiele');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Spielesammlung');
		await page.mouse.move(800, 500);
		await page.mouse.wheel(0, 1500);
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
		expect((await page.getByRole('banner').boundingBox())!.y).toBe(0);
	});

	test('Marke beim Laden ganz sichtbar, auch wenn die Leiste länger als das Fenster ist (Fix-Runde 2)', async ({
		page
	}) => {
		// Seit Rework P4 ohne Kontowechsel kürzer: ein niedriges Fenster, damit sie überläuft.
		await page.setViewportSize({ width: 1440, height: 480 });
		await page.goto('/');
		const nav = hauptnavigation(page);
		const marke = nav.getByRole('link', { name: /^Jungschar-Hub/ });
		await expect(marke).toBeVisible();
		await leisteAufklappen(page);
		// Die ganz offene Leiste der Eltern ist höher als das Fenster und scrollt in sich.
		expect(await nav.evaluate((n) => n.scrollHeight > n.clientHeight)).toBe(true);
		// Das Aufklappen hat nach unten gescrollt; ganz oben darf nichts gestaucht sein.
		await nav.evaluate((n) => n.scrollTo(0, 0));
		const box = (await marke.boundingBox())!;
		expect(box.y).toBeGreaterThanOrEqual(0);
		const logo = (await marke.locator('img').boundingBox())!;
		expect(logo.y).toBeGreaterThanOrEqual(0);
		expect(logo.y + logo.height).toBeLessThanOrEqual(box.y + box.height);
	});

	test('Pfeil per Tastatur', async ({ page }) => {
		await page.goto('/minis');
		const pfeil = hauptnavigation(page).getByRole('button', { name: 'Aktivitäten zuklappen' });
		await pfeil.focus();
		await page.keyboard.press('Enter');
		const auf = hauptnavigation(page).getByRole('button', { name: 'Aktivitäten aufklappen' });
		await expect(auf).toBeFocused();
		await expect(auf).toHaveAttribute('aria-expanded', 'false');
		await page.keyboard.press('Space');
		await expect(
			hauptnavigation(page).getByRole('button', { name: 'Aktivitäten zuklappen' })
		).toBeFocused();
		await expect(
			hauptnavigation(page).getByRole('link', { name: 'Minis', exact: true })
		).toBeVisible();
	});

	test('Icon-Leiste: Namen per aria-label, reine Navigation, Testdaten in der Kopfleiste', async ({
		page
	}) => {
		await page.goto('/');
		await hauptnavigation(page).getByRole('button', { name: 'Als Icon-Leiste zeigen' }).click();
		const nav = hauptnavigation(page);
		for (const name of ['Start', 'Kalender', 'Meine Kinder', 'Ideenkiste'])
			await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
		await expect.poll(async () => (await nav.boundingBox())!.width).toBeLessThanOrEqual(72);
		// Rework P4: kein Konto-Icon, keine Hilfe und keine Einstellungen mehr in der Leiste.
		await expect(nav.getByRole('button', { name: 'Konto und Kontowechsel' })).toHaveCount(0);
		await expect(nav.getByRole('link', { name: /Hilfe|Einstellungen/ })).toHaveCount(0);
		await expect(
			page.getByRole('banner').getByRole('button', { name: 'Was heißt „Testdaten“?' })
		).toBeVisible();
		await expect(page.getByRole('banner').getByRole('link', { name: 'Jungschar-Hub' })).toHaveCount(
			0
		);
		await nav.getByRole('button', { name: 'Leiste mit Namen zeigen' }).click();
		await expect(
			hauptnavigation(page).getByRole('button', { name: 'Als Icon-Leiste zeigen' })
		).toBeFocused();
		// Offen bleibt der Hinweis jetzt in der Kopfleiste, die Leiste hat keinen Kontoblock mehr.
		await expect(
			page.getByRole('banner').getByRole('button', { name: 'Was heißt „Testdaten“?' })
		).toBeVisible();
		await expect(hauptnavigation(page).getByRole('radio')).toHaveCount(0);
	});

	test('Organisation nur für Leitung', async ({ page }) => {
		await page.goto('/');
		await expect(hauptnavigation(page).getByRole('link', { name: 'Organisation' })).toHaveCount(0);
		await page.goto('/organisation');
		await expect(page.getByText('Diese Übersicht ist für die Leitung.')).toBeVisible();
		await alsLeitung(page);
		await hauptnavigation(page).getByRole('link', { name: 'Organisation', exact: true }).click();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Organisation');
		await expect(page.getByRole('main').getByRole('link', { name: /^Gruppe(?!n)/ })).toBeVisible();
		// Leitungsraum leuchtet hier nicht mit, nur die Kategorie-Übersicht.
		await expect(
			hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' })
		).not.toHaveAttribute('aria-current', 'page');
	});
});

test('Handy: Kopfleiste bleibt beim Scrollen sichtbar, Menütitel verlinken Übersichten', async ({
	page
}) => {
	test.skip(!amHandy(page), 'nur Handy');
	await page.goto('/spiele');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Spielesammlung');
	await page.mouse.wheel(0, 2000);
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
	await expect(page.getByRole('banner')).toBeInViewport();
	expect((await page.getByRole('banner').boundingBox())!.y).toBe(0);
	await hauptnavigation(page).getByRole('link', { name: 'Menü' }).click();
	await page.getByRole('heading', { level: 2, name: 'Entdecken' }).getByRole('link').click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Entdecken');
	await expect(hauptnavigation(page).getByRole('link', { name: 'Menü' })).toHaveAttribute(
		'aria-current',
		'page'
	);
});
