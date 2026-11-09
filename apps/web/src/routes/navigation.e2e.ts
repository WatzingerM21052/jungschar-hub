import {
	alsLeitung,
	amHandy,
	expect,
	hauptnavigation,
	profilbild,
	test,
	ueberProfilMenue
} from '../lib/e2e-hilfen';

test('Handy: Aktivitäten führt zu Aktionen und Minis und bleibt dort aktiv', async ({ page }) => {
	test.skip(!amHandy(page), 'nur Handy');
	await page.goto('/');
	await hauptnavigation(page).getByRole('link', { name: 'Aktivitäten' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aktivitäten');
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Minis/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Minis');
	await expect(hauptnavigation(page).getByRole('link', { name: 'Aktivitäten' })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await page.goBack();
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Aktionen/ })
		.click();
	await expect(page).toHaveURL(/\/aktionen$/);
});

test('Handy: Menü zeigt Entdecken, für die Leitung auch Organisation', async ({ page }) => {
	test.skip(!amHandy(page), 'nur Handy');
	await page.goto('/');
	await hauptnavigation(page).getByRole('link', { name: 'Menü' }).click();
	await expect(page.getByRole('heading', { level: 2, name: 'Entdecken' })).toBeVisible();
	await expect(page.getByRole('heading', { level: 2, name: 'Organisation' })).toHaveCount(0);
	await page
		.getByRole('region', { name: 'Entdecken' })
		.getByRole('link', { name: /^Spielesammlung/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Spielesammlung');
	await expect(hauptnavigation(page).getByRole('link', { name: 'Menü' })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await alsLeitung(page);
	await hauptnavigation(page).getByRole('link', { name: 'Menü' }).click();
	await page
		.getByRole('main')
		.getByRole('link', { name: /Anmeldungen & Küche/ })
		.click();
	await expect(page).toHaveURL(/\/leitung\/aktionen$/);
	await expect(hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' })).toHaveAttribute(
		'aria-current',
		'page'
	);
});

// Rework P4: Hilfe & Kinderschutz nur im Profilmenü und im Footer, kein Herz in der Kopfleiste.
test('Handy: Kopfleiste ohne Kontonamen und Hilfe-Knopf, Hilfe über das Profilmenü', async ({
	page
}) => {
	test.skip(!amHandy(page), 'nur Handy');
	await page.goto('/');
	const kopf = page.getByRole('banner');
	await expect(kopf).toContainText('Jungschar-Hub');
	await expect(kopf).not.toContainText('Familie Berger');
	await expect(kopf.getByRole('link', { name: /Hilfe/ })).toHaveCount(0);
	await ueberProfilMenue(page, 'Hilfe & Kinderschutz', 'Hilfe & Schutz');
});

test('PC: /aktivitaeten ist erreichbar', async ({ page }) => {
	test.skip(amHandy(page), 'nur PC');
	// Die Fixture meldet bei jedem Seitenaufruf als Elternteil an.
	await page.goto('/aktivitaeten');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aktivitäten');
});

test('Handy: Wortmarke und Profilbild in der Kopfleiste sind mindestens 44 px hoch', async ({
	page
}) => {
	test.skip(!amHandy(page), 'nur Handy');
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	const kopf = page.getByRole('banner');
	for (const ziel of [kopf.getByRole('link', { name: 'Jungschar-Hub' }), profilbild(page)]) {
		const box = (await ziel.boundingBox())!;
		expect(box.height).toBeGreaterThanOrEqual(44);
	}
	// Über die volle Höhe trifft ein Tipp in der Mitte der Wortmarke die Wortmarke selbst,
	// nicht die Trefferfläche des Testdaten-Badges daneben.
	const treffer = await page.evaluate(() => {
		const r = document.querySelector('.kopfleiste a.wortmarke')!.getBoundingClientRect();
		const x = r.left + r.width / 2;
		let n = 0;
		for (let y = Math.ceil(r.top); y < r.bottom; y++)
			if (document.elementFromPoint(x, y)?.closest('a.wortmarke')) n++;
		return n;
	});
	expect(treffer).toBeGreaterThanOrEqual(44);
});

test('Handy: Kopfleiste scrollt bei 320 px nicht seitwärts', async ({ page }) => {
	test.skip(!amHandy(page), 'nur Handy');
	await page.setViewportSize({ width: 320, height: 640 });
	await page.goto('/');
	await page.getByRole('banner').locator('a.wortmarke').waitFor();
	expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(
		false
	);
	const kopf = (await page.getByRole('banner').boundingBox())!;
	const bild = (await profilbild(page).boundingBox())!;
	expect(bild.x + bild.width).toBeLessThanOrEqual(kopf.x + kopf.width);
});
