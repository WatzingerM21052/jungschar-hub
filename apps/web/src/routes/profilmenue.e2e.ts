import { expect as basisExpect, test as basisTest, type Page } from '@playwright/test';
import {
	amHandy,
	expect,
	kontoWechseln,
	profilbild,
	profilMenue,
	profilMenueOeffnen,
	profilPunkt,
	test
} from '../lib/e2e-hilfen';

/*
 * Rework P4 (Spez. §7): Profilmenü am PC als Dropdown, am Handy als Bottom
 * Sheet, Footer unter jeder Seite und die neuen Zielseiten. Die Fixture
 * meldet bei jedem `page.goto` als Elternteil an.
 */
const footer = (page: Page) => page.getByRole('navigation', { name: 'Rechtliches und Hilfe' });
const punkte = [
	'Profil',
	'Einstellungen',
	'Anleitung',
	'Hilfe & Kinderschutz',
	'Feedback & Kontakt',
	'Konto & Sicherheit'
];

test('Profilmenü: Inhalt, kein Kontoname und kein Herz in der Kopfleiste', async ({ page }) => {
	await page.goto('/');
	const kopf = page.getByRole('banner');
	await expect(kopf).not.toContainText('Familie Berger');
	await expect(kopf.getByRole('link', { name: /Hilfe/ })).toHaveCount(0);
	await expect(profilbild(page)).toHaveAttribute('aria-expanded', 'false');
	await kopf.getByRole('button', { name: 'Profilmenü öffnen' }).click();
	await expect(profilbild(page)).toHaveAttribute('aria-expanded', 'true');
	const menue = profilMenue(page);
	await expect(menue).toBeVisible();
	// Der Kopf steht am PC neben dem `menu`, am Handy im Sheet.
	const kopfText = page.locator('.profil-kopf').locator('visible=true');
	await expect(kopfText).toContainText('Familie Berger');
	await expect(kopfText).toContainText('@example.org');
	for (const p of punkte) await expect(profilPunkt(page, p)).toBeVisible();
	await expect(profilPunkt(page, /^Ansicht wechseln/, 'button')).toBeVisible();
	await expect(profilPunkt(page, 'Ausloggen', 'button')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(menue).toBeHidden();
	await expect(kopf.getByRole('button', { name: 'Profilmenü öffnen' })).toBeFocused();
});

test('Ansicht wechseln und Ausloggen über das Profilmenü', async ({ page }) => {
	await page.goto('/');
	await kontoWechseln(page, /Katrin/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await expect(page.getByRole('dialog', { name: 'Ansicht wechseln (Testversion)' })).toBeHidden();
	await profilMenueOeffnen(page);
	await profilPunkt(page, 'Ausloggen', 'button').click();
	await expect(page).toHaveURL(/\/einloggen$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Einloggen');
});

test('Profilmenü: Ein Punkt führt zur Seite, das Menü ist danach zu', async ({ page }) => {
	await page.goto('/kalender');
	await profilMenueOeffnen(page);
	await profilPunkt(page, 'Profil').click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Profil');
	await expect(profilMenue(page)).toBeHidden();
	await expect(profilbild(page)).toHaveAttribute('aria-expanded', 'false');
});

test('Profilmenü: Punkt zur aktuellen Seite schließt das Menü (Review W3)', async ({ page }) => {
	await page.goto('/einstellungen');
	await profilMenueOeffnen(page);
	await profilPunkt(page, 'Einstellungen').click();
	await expect(profilMenue(page)).toBeHidden();
	await expect(profilbild(page).locator('visible=true')).toHaveAttribute('aria-expanded', 'false');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Einstellungen');
});

test('PC: zweiter Klick aufs Profilbild schließt das Dropdown (Review W1)', async ({ page }) => {
	test.skip(amHandy(page), 'Am Handy liegt das modale Sheet über dem Profilbild.');
	await page.goto('/kalender');
	await profilMenueOeffnen(page);
	await profilbild(page).locator('visible=true').click();
	await expect(profilMenue(page)).toBeHidden();
	await expect(profilbild(page).locator('visible=true')).toBeFocused();
});

test('Zurück im Browser schließt den Wechsel-Dialog (Review K4)', async ({ page }) => {
	await page.goto('/kalender');
	await profilMenueOeffnen(page);
	await profilPunkt(page, 'Profil').click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Profil');
	await profilMenueOeffnen(page);
	await profilPunkt(page, /^Ansicht wechseln/, 'button').click();
	const dialog = page.getByRole('dialog', { name: 'Ansicht wechseln (Testversion)' });
	await expect(dialog).toBeVisible();
	await page.goBack();
	await expect(page).toHaveURL(/\/kalender$/);
	await expect(dialog).toBeHidden();
	expect(
		await page.evaluate(() => [...document.querySelectorAll('dialog')].some((d) => d.open))
	).toBe(false);
});

test('Footer: fünf Links, führt zu den Seiten, gut antippbar', async ({ page }) => {
	await page.goto('/kalender');
	await expect(footer(page).getByRole('link')).toHaveText([
		'Anleitung',
		'Hilfe',
		'Impressum',
		'Datenschutz',
		'Nutzungsbedingungen'
	]);
	await expect(footer(page)).not.toContainText('Kontakt');
	for (const link of await footer(page).getByRole('link').all())
		expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(amHandy(page) ? 34 : 44);
	await footer(page).getByRole('link', { name: 'Impressum' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Impressum');
	await expect(page.getByText(/Mustertext: So sieht die Seite im Echtbetrieb aus/)).toBeVisible();
	await expect(footer(page).getByRole('link', { name: 'Impressum' })).toHaveAttribute(
		'aria-current',
		'page'
	);
});

test('Footer sitzt auf einer kurzen Seite am unteren Rand', async ({ page }) => {
	// Seit dem Mustertext (13.12.) ist das Impressum lang; die Fehlerseite ist kurz.
	await page.goto('/gibt-es-nicht');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await expect(footer(page)).toBeVisible();
	const f = (await footer(page).boundingBox())!;
	const hoehe = page.viewportSize()!.height;
	if (amHandy(page)) {
		const leiste = (await page
			.getByRole('navigation', { name: 'Hauptnavigation' })
			.locator('visible=true')
			.boundingBox())!;
		expect(f.y + f.height).toBeLessThanOrEqual(leiste.y + 1);
		expect(leiste.y - (f.y + f.height)).toBeLessThan(40);
	} else {
		expect(hoehe - (f.y + f.height)).toBeLessThan(40);
	}
});

test('Handy: Sheet schließt per Tippen auf den Hintergrund, Footer über der unteren Leiste', async ({
	page
}) => {
	test.skip(!amHandy(page), 'nur Handy');
	await page.goto('/');
	await page.getByRole('banner').getByRole('button', { name: 'Profilmenü öffnen' }).click();
	const sheet = page.getByRole('dialog', { name: 'Profilmenü' });
	await expect(sheet).toBeVisible();
	// Das Sheet ist höchstens 85 dvh hoch: Oben liegt nur der Hintergrund.
	await page.mouse.click(195, 40);
	await expect(sheet).toBeHidden();
	await expect(profilbild(page)).toBeFocused();
	await page.mouse.wheel(0, 5000);
	await expect
		.poll(() => page.evaluate(() => window.scrollY + window.innerHeight))
		.toBeGreaterThanOrEqual(await page.evaluate(() => document.documentElement.scrollHeight - 1));
	const f = await footer(page).boundingBox();
	const leiste = await page
		.getByRole('navigation', { name: 'Hauptnavigation' })
		.locator('visible=true')
		.boundingBox();
	expect(f!.y + f!.height).toBeLessThanOrEqual(leiste!.y + 1);
});

test('Konto & Sicherheit: nichts änderbar in der Testversion', async ({ page }) => {
	await page.goto('/');
	await profilMenueOeffnen(page);
	await profilPunkt(page, 'Konto & Sicherheit').click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Konto & Sicherheit');
	await expect(page.getByRole('button', { name: 'Passwort ändern' })).toBeDisabled();
	// Rework P13: Nur die Attrappe „E-Mail ändern“ ist bedienbar, alles andere deaktiviert.
	const email = page.getByRole('button', { name: 'E-Mail ändern' });
	for (const knopf of await page.locator('main section button').all())
		if ((await knopf.textContent())?.trim() !== 'E-Mail ändern') await expect(knopf).toBeDisabled();
	await email.click();
	const dialog = page.getByRole('dialog', { name: 'E-Mail ändern' });
	await dialog.getByLabel('Neue E-Mail-Adresse').fill('neu@example.org');
	await dialog.getByRole('button', { name: 'Weiter' }).click();
	await expect(page.getByRole('heading', { name: 'Stimmt diese Adresse?' })).toBeVisible();
	await page.getByRole('button', { name: 'Ja, stimmt' }).click();
	await expect(page.getByText('Testversion: Deine Adresse bleibt, wie sie ist.')).toBeVisible();
});

test('Fehler melden: Vom Kalender über das Profilmenü, der Kasten nennt /kalender', async ({
	page
}) => {
	await page.goto('/kalender');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kalender');
	await profilMenueOeffnen(page);
	await profilPunkt(page, 'Feedback & Kontakt').click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Feedback & Kontakt');
	await expect(page).toHaveURL(/\/feedback$/);
	await page.getByRole('button', { name: /^Fehler melden/ }).click();
	const dialog = page.getByRole('dialog', { name: 'Fehler melden' });
	await expect(
		dialog.getByRole('group', { name: 'Wird mitgeschickt' }).getByRole('checkbox', {
			name: 'Seite: /kalender'
		})
	).toBeChecked();
	await dialog.getByLabel('Nachricht').fill('Der Kalender zeigt nichts.');
	await dialog.getByRole('button', { name: 'Senden' }).click();
	await expect(dialog).toBeHidden();
	await expect(page.getByText('In der Testversion wird nichts verschickt.')).toBeVisible();
});

// Ohne die Fixture: Die Login-Seite und die Ziele des Footers gehen ohne Login.
basisTest(
	'Ohne Login: Footer auf /einloggen, Rechtstexte und Anleitung offen',
	async ({ page }) => {
		await page.goto('/einloggen');
		await basisExpect(page.getByRole('heading', { level: 1 })).toHaveText('Einloggen');
		await footer(page).getByRole('link', { name: 'Impressum' }).click();
		await basisExpect(page.getByRole('heading', { level: 1 })).toHaveText('Impressum');
		await basisExpect(page).toHaveURL(/\/impressum$/);
		await basisExpect(page.getByRole('button', { name: 'Profilmenü öffnen' })).toHaveCount(0);
		await footer(page).getByRole('link', { name: 'Datenschutz' }).click();
		await basisExpect(page.getByRole('heading', { level: 1 })).toHaveText('Datenschutz');
		// Ohne Login neutral: kein Abschnitt vorab geöffnet.
		await page.goto('/anleitung');
		await basisExpect(page.getByRole('heading', { level: 1 })).toHaveText('Anleitung');
		await basisExpect(page.locator('details[open]')).toHaveCount(0);
		// Geschützte Seiten bleiben zu.
		await page.goto('/profil');
		await basisExpect(page.getByRole('heading', { level: 1 })).toHaveText('Einloggen');
	}
);
