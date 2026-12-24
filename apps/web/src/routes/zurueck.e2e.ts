import type { Page } from '@playwright/test';
import { direktAls, expect, test } from '../lib/e2e-hilfen';

/* Merken, wo man war (`lib/listeMerken.ts`): Suche und Filter bleiben, wenn man zurückkommt. */
async function suchen(page: Page) {
	await direktAls(page, 'leitung', '/rituale');
	const karten = page.locator('main .karte h2 a');
	await expect(karten.first()).toBeVisible();
	const alle = await karten.count();
	const feld = page.locator('main input').first();
	await feld.fill('kerze');
	await expect.poll(() => karten.count()).toBeLessThan(alle);
	const treffer = await karten.count();
	const titel = (await karten.first().innerText()).trim();
	await karten.first().click();
	await expect(page.getByRole('heading', { level: 1, name: titel })).toBeVisible();
	return { feld, karten, treffer };
}

test('Liste: Suche bleibt mit „Zurück“ im Browser', async ({ page }) => {
	const { feld, karten, treffer } = await suchen(page);
	await page.goBack();
	await expect(feld).toHaveValue('kerze');
	await expect(karten).toHaveCount(treffer);
});

test('Liste: Suche bleibt mit dem Link auf der Seite, neu geöffnet ist sie leer', async ({
	page
}) => {
	const { feld } = await suchen(page);
	await page.locator('main a.zurueck').click();
	await expect(feld).toHaveValue('kerze');
	await page.locator('main a[href="/spiele"]').first().click();
	await expect(page.getByRole('heading', { level: 1, name: /Spiele/ })).toBeVisible();
	await page.locator('main a[href="/rituale"]').first().click();
	await expect(page.getByRole('heading', { level: 1, name: 'Rituale' })).toBeVisible();
	await expect(feld).toHaveValue('');
});

test('Liste: Blättern und Stelle bleiben', async ({ page }) => {
	await direktAls(page, 'leitung', '/rituale');
	const zwei = page.getByRole('button', { name: 'Nächste Seite' });
	await zwei.scrollIntoViewIfNeeded();
	await zwei.click();
	const karte = page.locator('main .karte h2 a').nth(5);
	await karte.scrollIntoViewIfNeeded();
	const ziel = await karte.getAttribute('href');
	const vorher = await page.evaluate(() => window.scrollY);
	await karte.click();
	await expect(page).toHaveURL(new RegExp(`${ziel}$`));
	await page.locator('main a.zurueck').click();
	await expect(page.locator(`main a[href="${ziel}"]`).first()).toBeInViewport();
	expect(Math.abs((await page.evaluate(() => window.scrollY)) - vorher)).toBeLessThan(120);
});
