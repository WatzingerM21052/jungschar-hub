import { expect, test } from '@playwright/test';

test('Startseite zeigt Begrüßung, Testhinweis und alle Karten', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hallo, Familie Berger');
	await expect(page.getByText('alle Inhalte sind erfunden')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Gruppenstunde Füchse' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Jungscharlager 2027' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Lenas Abenteuer-Pass' })).toBeVisible();
});

test('Mini-Dienst: Zusage nur nach Bestätigung, Abbrechen ändert nichts', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Bin da' }).click();
	const dialog = page.getByRole('dialog', { name: 'Dienst zusagen?' });
	await expect(dialog).toBeVisible();
	await dialog.getByRole('button', { name: 'Abbrechen' }).click();
	await expect(dialog).toBeHidden();
	await expect(page.getByRole('button', { name: 'Bin da' })).toBeVisible();

	await page.getByRole('button', { name: 'Bin da' }).click();
	await dialog.getByRole('button', { name: 'Ja, Jonas ist da' }).click();
	await expect(page.getByText('Der Dienst ist bestätigt.')).toBeVisible();
	await expect(page.getByText('Jonas ist für')).toBeVisible();
	await page.getByRole('button', { name: 'Rückgängig' }).click();
	await expect(page.getByRole('button', { name: 'Tausch anfragen' })).toBeVisible();
});

test('Hauptnavigation führt zum Kalender und markiert ihn aktiv', async ({ page }) => {
	await page.goto('/');
	const nav = page.getByRole('navigation', { name: 'Hauptnavigation' }).locator('visible=true');
	await nav.getByRole('link', { name: 'Kalender' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kalender');
	await expect(nav.getByRole('link', { name: 'Kalender' })).toHaveAttribute('aria-current', 'page');
});

test('Handy zeigt die untere Leiste, PC die Seitenleiste', async ({ page }, info) => {
	await page.goto('/');
	const sichtbareNav = page
		.getByRole('navigation', { name: 'Hauptnavigation' })
		.locator('visible=true');
	await expect(sichtbareNav).toHaveCount(1);
	if (info.project.name === 'handy') {
		await expect(sichtbareNav.getByRole('link')).toHaveCount(5);
	} else {
		await expect(sichtbareNav.getByRole('link', { name: 'Hilfe & Kinderschutz' })).toBeVisible();
	}
});

for (const pfad of [
	'/',
	'/kalender',
	'/minis',
	'/galerie',
	'/fundbuero',
	'/leitung',
	'/leitung/gruppen',
	'/leitung/minis',
	'/leitung/abzeichen',
	'/leitung/termine',
	'/leitung/info',
	'/leitung/aktionen'
]) {
	test(`${pfad} scrollt nicht seitwärts`, async ({ page }) => {
		await page.goto(pfad);
		await page.locator('h1').first().waitFor();
		const breiter = await page.evaluate(
			() => document.documentElement.scrollWidth > window.innerWidth
		);
		expect(breiter).toBe(false);
	});
}
