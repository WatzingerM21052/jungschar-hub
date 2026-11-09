import { expect, kontoWechseln, test } from '../lib/e2e-hilfen';

test('Startseite: Als Nächstes, Bitte erledigen, Freiwilliges getrennt', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hallo, Familie Berger');
	// Design-Runde B2 (F-07): ein Badge „Testdaten ⓘ“ im Kopf statt des Satzes.
	await expect(page.getByText('alle Inhalte sind erfunden')).toHaveCount(0);
	await expect(
		page.getByRole('button', { name: 'Was heißt „Testdaten“?' }).locator('visible=true')
	).toHaveCount(1);
	const naechstes = page.getByRole('region', { name: /Als Nächstes/ });
	// Welcher Termin das ist, hängt vom Datum ab (Testdaten folgen dem echten Kalender).
	await expect(naechstes.getByRole('heading', { level: 2 })).toBeVisible();
	// Gruppentermine nennen die Kinder, Pfarrtermine (z. B. Martinsfest am 11.11.) nicht.
	const fuer = naechstes.locator('.fuer');
	if (await fuer.count()) await expect(fuer).toContainText(/Lena|Jonas/);
	const erledigen = page.getByRole('region', { name: /Bitte erledigen/ });
	await expect(erledigen).toContainText('Mini-Dienst zusagen');
	await expect(erledigen).toContainText('Neue Info der Füchse lesen');
	// Freiwilliges steht nie unter „Bitte erledigen“.
	await expect(erledigen).not.toContainText('Jungscharlager');
	await expect(page.getByRole('region', { name: /Freiwillig/ })).toContainText(
		'Jungscharlager 2027'
	);
	// Abenteuer-Pass und Terminliste stehen nicht mehr auf der Startseite.
	await expect(page.getByRole('region', { name: /Abenteuer-Pass/ })).toHaveCount(0);
});

test('Info öffnen: gilt danach als gelesen', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: /Neue Info der Füchse lesen/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Infos');
	await expect(page.getByText('marmeladeglas', { exact: false }).first()).toBeVisible();
	await page
		.getByRole('navigation', { name: 'Hauptnavigation' })
		.locator('visible=true')
		.getByRole('link', { name: 'Start', exact: true })
		.first()
		.click();
	await expect(page.getByRole('link', { name: /Neue Info der Füchse lesen/ })).toHaveCount(0);
});

test('Mini-Dienst: Aufgabe führt zu den Minis, „Zusagen“ sofort mit Rückgängig', async ({
	page
}) => {
	await page.goto('/');
	const aufgaben = page.getByRole('link', { name: /Mini-Dienst zusagen/ });
	await expect(aufgaben.first()).toBeVisible();
	await aufgaben.first().click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Minis');
	await page.getByRole('main').getByRole('button', { name: 'Zusagen' }).first().click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('main').getByText('Zugesagt', { exact: true })).toBeVisible();
	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).click();
	await expect(page.getByRole('main').getByText('Zugesagt', { exact: true })).toHaveCount(0);
});

test('Sophie: nächster Dienst und Tauschbörse', async ({ page }) => {
	await page.goto('/');
	await kontoWechseln(page, /Jugendliche\*r/);
	await expect(page.getByRole('region', { name: /Dein nächster Dienst/ })).toBeVisible();
	await expect(page.getByRole('region', { name: 'Tauschbörse' })).toContainText(
		'sucht eine Vertretung'
	);
	await expect(page.getByRole('region', { name: /Freiwillig/ })).toHaveCount(0);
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
		await expect(sichtbareNav.getByRole('link')).toHaveCount(4);
	} else {
		// Seit Rework P4 reine Navigation, Hilfe steht im Profilmenü und im Footer.
		await expect(sichtbareNav.getByRole('link', { name: 'Kalender' })).toBeVisible();
		await expect(sichtbareNav.getByRole('link', { name: /Hilfe/ })).toHaveCount(0);
	}
});

for (const pfad of [
	'/',
	'/kalender',
	'/minis',
	'/galerie',
	'/fundbuero',
	'/leitung',
	'/leitung/gruppe',
	'/leitung/gruppe/k-anna-k',
	'/leitung/planen',
	'/leitung/minis',
	'/leitung/aktionen',
	'/leitung/verwaltung',
	'/mehr/infos',
	'/mehr/pass',
	'/mehr/kinder',
	'/mehr/kinder/anmelden',
	'/mehr/kinder/k-lena',
	'/mehr/kinder/k-jonas',
	'/mehr',
	'/aktivitaeten',
	'/aktionen',
	'/aktionen/lager-2027',
	'/spiele',
	'/hilfe',
	'/einstellungen',
	'/einloggen'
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
