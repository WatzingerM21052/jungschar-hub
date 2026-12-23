import { amHandy, direktAls, expect, test } from '../lib/e2e-hilfen';

/* Leitungsraum (H9, 23.12.) in der Standard-Ansicht „Übersicht“. */
test.use({ raumAnsicht: 'uebersicht' });

test('Aufgaben: vom Leitungsraum in die Liste, filtern, zurück', async ({ page }) => {
	await direktAls(page, 'admin', '/leitung');
	const karte = page.getByRole('region', { name: 'Zuerst erledigen' });
	await karte.getByRole('link', { name: /^Alle \d+ Aufgaben$/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aufgaben');
	await page
		.getByRole('group', { name: 'Bereich' })
		.getByRole('button', { name: /^Minis/ })
		.click();
	await expect(page).toHaveURL(/bereich=minis/);
	await page.reload();
	await expect(page.getByRole('button', { name: /^Minis/, pressed: true })).toBeVisible();
	await page.getByRole('main').getByRole('link', { name: 'Leitungsraum' }).click();
	await expect(karte).toBeVisible();
});

test('Suche: tippen und Enter führt zum Werkzeug', async ({ page }) => {
	await direktAls(page, 'admin', '/leitung');
	const feld = page.getByRole('combobox', { name: 'Was möchtest du tun?' });
	await feld.click();
	await feld.pressSequentially('protokoll');
	await expect(page.getByRole('option', { name: /Protokoll/ }).first()).toBeVisible();
	await feld.press('Enter');
	await expect(page).toHaveURL(/\/leitung\/verwaltung/);
});

test('Termin aus „Als Nächstes“ öffnet die Details', async ({ page }) => {
	await direktAls(page, 'leitung', '/leitung');
	await page
		.getByRole('region', { name: 'Als Nächstes' })
		.getByRole('listitem')
		.first()
		.getByRole('button')
		.click();
	await expect(page.getByRole('dialog')).toBeVisible();
});

test('Alle Werkzeuge: Seite öffnet und führt weiter', async ({ page }) => {
	await direktAls(page, 'leitung', '/leitung');
	await page.getByRole('link', { name: 'Alle Werkzeuge' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Alle Werkzeuge');
	await page.getByRole('main').getByRole('link', { name: 'Elternbriefe' }).click();
	await expect(page).toHaveURL(/\/leitung\/elternbriefe/);
});

test('Design-Wahl bleibt nach dem Neuladen', async ({ page }) => {
	await direktAls(page, 'leitung', '/leitung');
	await page.evaluate(() => localStorage.setItem('jh.design.leitungsraum', 'tafel'));
	await page.reload();
	await expect(page.getByRole('region', { name: 'So stehen die Gruppen' })).toBeVisible();
	const breite = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(breite, amHandy(page) ? 'Handy' : 'PC').toBeLessThanOrEqual(0);
});
