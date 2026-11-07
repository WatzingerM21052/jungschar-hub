import type { Page } from '@playwright/test';
import {
	alsLeitung,
	amHandy,
	expect,
	hauptnavigation,
	kontoWechseln,
	test
} from '../lib/e2e-hilfen';

/** Beschriftungen der Punkte in der unteren Leiste (Handy), mit Warten bis zum Laden. */
async function hauptpunkte(page: Page, erwartet: string[]) {
	await expect(hauptnavigation(page).getByRole('link')).toHaveText(erwartet);
}

/** Am Handy steht der Kontoname nicht mehr in der Kopfleiste, sondern im Menü (Rework P2). */
async function angemeldetAls(page: Page, name: string) {
	if (amHandy(page)) {
		await expect(page.locator('.kopfleiste')).not.toContainText(name);
		await hauptnavigation(page).getByRole('link', { name: 'Menü' }).click();
		const konto = page.getByRole('region', { name: 'Konto & Hilfe' });
		// Die Anzeige „Eingeloggt als“, nicht das gleichnamige Radio im Kontowechsel.
		await expect(
			konto.getByRole('paragraph').filter({ hasText: 'Eingeloggt als' }).filter({ hasText: name })
		).toBeVisible();
	} else {
		// Die Anzeige „Eingeloggt als“, nicht das gleichnamige Radio im Kontowechsel.
		const angemeldet = page.locator('.seitenleiste .angemeldet');
		await expect(angemeldet).toBeVisible();
		await expect(angemeldet).toContainText(name);
	}
}

test('Eltern: vier Punkte, Familie Berger ist angemeldet', async ({ page }) => {
	await page.goto('/');
	if (amHandy(page)) {
		await hauptpunkte(page, ['Start', 'Kalender', 'Aktivitäten', 'Menü']);
	} else {
		await expect(hauptnavigation(page).getByRole('link', { name: 'Kalender' })).toBeVisible();
	}
	await angemeldetAls(page, 'Familie Berger');
});

test('Jugendliche: eigenes Konto, gleiche vier Punkte wie Eltern', async ({ page }) => {
	await page.goto('/');
	await kontoWechseln(page, /Jugendliche\*r/);
	await expect(page).toHaveURL(/\/$/);
	if (amHandy(page)) await hauptpunkte(page, ['Start', 'Kalender', 'Aktivitäten', 'Menü']);
	else await expect(hauptnavigation(page).getByRole('link', { name: 'Minis' })).toBeVisible();
	await expect(hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' })).toHaveCount(0);
	await angemeldetAls(page, 'Sophie');
});

test('Leitung: ein Punkt „Leitungsraum“ statt eigener Leiste, Katrin ist angemeldet', async ({
	page
}) => {
	await alsLeitung(page);
	if (amHandy(page)) {
		await hauptpunkte(page, ['Leitungsraum', 'Kalender', 'Aktivitäten', 'Menü']);
		await expect(page.locator('.kopfleiste')).not.toContainText('Katrin');
		await angemeldetAls(page, 'Leitung Füchse');
	} else {
		await angemeldetAls(page, 'Leitung Füchse');
		await expect(hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' })).toHaveAttribute(
			'aria-current',
			'page'
		);
		await expect(hauptnavigation(page).getByRole('link', { name: 'Start' })).toHaveCount(0);
	}
});

test('Leisten sitzen bündig am Rand', async ({ page }) => {
	await page.goto('/');
	await page.locator('h1').first().waitFor();
	const { innerWidth, innerHeight, randBreite } = await page.evaluate(() => ({
		innerWidth: window.innerWidth,
		innerHeight: window.innerHeight,
		randBreite: document.documentElement.clientWidth
	}));
	if (amHandy(page)) {
		const kopf = (await page.locator('.kopfleiste').boundingBox())!;
		const unten = (await hauptnavigation(page).boundingBox())!;
		expect(kopf.y).toBe(0);
		expect(kopf.x).toBe(0);
		expect(kopf.width).toBe(randBreite);
		expect(unten.x).toBe(0);
		expect(Math.round(unten.y + unten.height)).toBe(innerHeight);
		expect(unten.width).toBe(randBreite);
	} else {
		const seite = (await hauptnavigation(page).boundingBox())!;
		expect(seite.x).toBe(0);
		expect(seite.y).toBe(0);
		expect(Math.round(seite.height)).toBe(innerHeight);
		expect(innerWidth).toBeGreaterThan(seite.width);
	}
});

test('Meldungen stehen am Handy über der unteren Leiste', async ({ page }) => {
	test.skip(!amHandy(page), 'untere Leiste gibt es nur am Handy');
	await page.goto('/fundbuero');
	const knoepfe = page.getByRole('button', { name: 'Das gehört uns!' });
	await expect(knoepfe).toHaveCount(5);
	await knoepfe.first().click();
	const meldung = page.getByRole('status').getByRole('group').first();
	await expect(meldung).toBeVisible();
	const m = (await meldung.boundingBox())!;
	const leiste = (await hauptnavigation(page).boundingBox())!;
	expect(m.y + m.height).toBeLessThanOrEqual(leiste.y);
});
