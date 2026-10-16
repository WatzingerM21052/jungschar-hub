import { expect, test } from '@playwright/test';
import { alsLeitung, kontoWechseln } from '../lib/e2e-hilfen';

test('Eltern: Jonas ist Fuchs und Mini, der Filter gilt für Kalender und Startseite', async ({
	page
}) => {
	await page.goto('/kalender');
	const jonas = page.getByRole('radio', { name: /Jonas · Füchse \+ Minis/ });
	await jonas.check();
	const liste = page.getByRole('main');
	await expect(liste.getByText('Pfarrgottesdienst').first()).toBeVisible();
	await expect(liste.getByText('Gruppenstunde Füchse').first()).toBeVisible();
	await expect(liste.getByText('Gruppenstunde Wichtel')).toHaveCount(0);
	// Jeder Eintrag sagt, um welches Kind und welche Gruppe es geht.
	await expect(liste.getByText(/Jonas · Minis/).first()).toBeVisible();

	// Der Filter bleibt beim Seitenwechsel (in der App, ohne Neuladen).
	await page
		.getByRole('navigation', { name: 'Hauptnavigation' })
		.locator('visible=true')
		.getByRole('link', { name: /Start|Übersicht/ })
		.first()
		.click();
	await expect(page.getByRole('radio', { name: /Jonas/ })).toBeChecked();
});

test('Jugendliche: Sophie sieht nur Eigenes, ohne Kinder-Leiste', async ({ page }) => {
	await page.goto('/');
	await kontoWechseln(page, /Jugendliche\*r/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo, Sophie');
	await expect(page.getByRole('radiogroup', { name: 'Kinder der Familie' })).toHaveCount(0);

	await page
		.getByRole('navigation', { name: 'Hauptnavigation' })
		.locator('visible=true')
		.getByRole('link', { name: 'Kalender' })
		.click();
	await expect(page.getByRole('main').getByText('Pfarrgottesdienst').first()).toBeVisible();
	await expect(page.getByRole('main').getByText('Gruppenstunde Füchse')).toHaveCount(0);

	await page
		.getByRole('navigation', { name: 'Hauptnavigation' })
		.locator('visible=true')
		.getByRole('link', { name: 'Minis' })
		.click();
	await expect(page.getByRole('main').getByText('Schiffchen').first()).toBeVisible();
});

test('Leitung: gleiche Vornamen mit Nachnamen-Initial', async ({ page }) => {
	await alsLeitung(page);
	await page.getByRole('link', { name: /Gruppe Füchse/ }).click();
	await expect(page.getByRole('checkbox', { name: 'Anna B.' })).toBeVisible();
	await expect(page.getByRole('checkbox', { name: 'Anna K.' })).toBeVisible();
	await expect(page.getByRole('checkbox', { name: 'Jonas' })).toBeVisible();
	await expect(page.getByText('Kraml')).toHaveCount(0);
});
