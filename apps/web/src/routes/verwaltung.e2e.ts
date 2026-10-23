import type { Page } from '@playwright/test';
import { alsAnsicht, alsLeitung, expect, kontoWechseln, test } from '../lib/e2e-hilfen';

/*
 * Verwaltung (Paket 5a Task 4): Karte im Leitungsraum, Gruppen anlegen,
 * löschen und auflösen, GL zuweisen, Stufen ändern. „Kein Zugriff“ für die
 * GL prüft der Komponententest der Seite (`page.goto` setzt die Anmeldung
 * auf Elternteil zurück).
 */
const bereiche = (page: Page) => page.getByRole('region', { name: 'Deine Bereiche' });

async function zurVerwaltung(page: Page) {
	await bereiche(page)
		.getByRole('link', { name: /^Verwaltung/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verwaltung');
}

const zeile = (page: Page, name: string) =>
	page.getByRole('main').getByRole('listitem').filter({ hasText: name });

async function menue(page: Page, bezeichnung: string, eintrag: string) {
	await page.getByRole('button', { name: `Weitere Aktionen: ${bezeichnung}`, exact: true }).click();
	await page.getByRole('button', { name: eintrag, exact: true }).click();
}

test('GL (Katrin) sieht keine Karte „Verwaltung“', async ({ page }) => {
	await alsLeitung(page);
	await expect(bereiche(page).getByRole('link', { name: /^Gruppe Füchse/ })).toBeVisible();
	await expect(bereiche(page).getByRole('link', { name: /^Verwaltung/ })).toHaveCount(0);
});

test('Verantwortliche: Karte mit Stand und Schnellweg zu den Anfragen', async ({ page }) => {
	await alsAnsicht(page, /Verantwortliche/);
	await expect(bereiche(page).getByRole('link', { name: /^Verwaltung/ })).toContainText(
		'1 Anfrage · 0 im Papierkorb'
	);
	await bereiche(page).getByRole('link', { name: 'Anfragen bearbeiten' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verwaltung');
	await expect(page.getByRole('radio', { name: 'Anfragen (1)' })).toBeChecked();
});

test('Theresa: Gruppe Biber anlegen, Katrin zuweisen, leere Gruppe löschen', async ({ page }) => {
	await alsAnsicht(page, /Verantwortliche/);
	await zurVerwaltung(page);

	await page.getByRole('button', { name: 'Gruppe anlegen' }).click();
	const dialog = page.getByRole('dialog');
	await dialog.getByLabel('Name', { exact: true }).fill('Biber');
	await dialog.getByLabel(/^Symbol/).fill('🦫');
	await dialog.getByLabel('von', { exact: true }).fill('6');
	await dialog.getByLabel('bis', { exact: true }).fill('8');
	await dialog.getByRole('button', { name: 'Anlegen' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(zeile(page, 'Biber')).toContainText('6–8 Jahre');
	await expect(zeile(page, 'Biber')).toContainText('ohne Leitung');

	await page.getByRole('radio', { name: 'Leitung', exact: true }).check();
	await menue(page, 'Katrin', 'Gruppe zuweisen…');
	await page.getByRole('dialog').getByRole('radio', { name: /Biber/ }).check();
	await page.getByRole('dialog').getByRole('button', { name: 'Zuweisen' }).click();
	await expect(zeile(page, 'Katrin')).toContainText('Biber');

	// Zurück bei den Gruppen: Biber hat jetzt Leitung, ist aber noch leer.
	await page.getByRole('radio', { name: 'Gruppen', exact: true }).check();
	await expect(zeile(page, 'Biber')).toContainText('Leitung Katrin');
	await menue(page, 'Gruppe Biber', 'Löschen…');
	await expect(page.getByRole('dialog')).toContainText(
		'Die Gruppe Biber wird gelöscht. Der Admin kann sie 30 Tage lang wiederherstellen.'
	);
	await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
	await expect(zeile(page, 'Biber')).toHaveCount(0);
	await expect(zeile(page, 'Füchse')).toBeVisible();
});

test('Johanna (Admin): Maria zur Verantwortlichen machen', async ({ page }) => {
	await alsAnsicht(page, /^Admin/);
	await zurVerwaltung(page);
	await page.getByRole('radio', { name: 'Leitung', exact: true }).check();
	await expect(zeile(page, 'Maria')).toContainText('GL');
	await menue(page, 'Maria', 'Zu Verantwortlichen machen');
	await expect(zeile(page, 'Maria')).toContainText('Verantwortliche*r');
	// Für sich selbst gibt es kein Menü.
	await expect(page.getByRole('button', { name: 'Weitere Aktionen: Johanna' })).toHaveCount(0);
});

test('Theresa beantragt die Auflösung der Füchse, Johanna sieht die Marke', async ({ page }) => {
	await alsAnsicht(page, /Verantwortliche/);
	await zurVerwaltung(page);

	await menue(page, 'Gruppe Füchse', 'Auflösen…');
	const dialog = page.getByRole('dialog');
	await expect(dialog).toContainText(
		'Kinder, die auch in einer anderen Gruppe sind, bleiben dort.'
	);
	// Ohne Wahl bleibt der Dialog offen.
	await dialog.getByRole('button', { name: 'Anfrage an den Admin' }).click();
	await expect(dialog).toContainText('Bitte wähle, was mit den Kindern passiert.');
	await dialog.getByRole('radio', { name: 'In eine andere Gruppe verschieben' }).check();
	await dialog.getByLabel('Zielgruppe').selectOption({ label: '🦅 Adler' });
	await dialog.getByRole('button', { name: 'Anfrage an den Admin' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(
		page.getByText('Anfrage gestellt. Der Admin bestätigt die Auflösung.')
	).toBeVisible();
	await expect(zeile(page, 'Füchse')).toContainText('Auflösung beantragt');

	await kontoWechseln(page, /^Admin/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await expect(bereiche(page).getByRole('link', { name: /^Verwaltung/ })).toContainText(
		'2 Anfragen'
	);
	await zurVerwaltung(page);
	await expect(zeile(page, 'Füchse')).toContainText('Auflösung beantragt');
});

test('Verwaltung scrollt bei 390 px nicht seitwärts', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await alsAnsicht(page, /Verantwortliche/);
	await zurVerwaltung(page);
	const breiter = () =>
		page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
	expect(await breiter()).toBe(false);
	await page.getByRole('radio', { name: 'Leitung', exact: true }).check();
	await expect(zeile(page, 'Theresa')).toBeVisible();
	expect(await breiter()).toBe(false);
});

test('GL auf der Gruppenseite: „Gruppe auflösen…“ beantragen und zurückziehen', async ({
	page
}) => {
	await alsLeitung(page);
	await bereiche(page)
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe Füchse');
	await expect(page.getByRole('button', { name: 'Gruppe bearbeiten' })).toBeVisible();

	await menue(page, 'Gruppe Füchse', 'Gruppe auflösen…');
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('radio', { name: 'Nur aus der Gruppe nehmen' }).check();
	await dialog.getByRole('button', { name: 'Anfrage an den Admin' }).click();
	await expect(
		page.getByText('Anfrage gestellt. Der Admin bestätigt die Auflösung.')
	).toBeVisible();
	await expect(page.getByText('Auflösung beantragt')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Weitere Aktionen: Gruppe Füchse' })).toHaveCount(
		0
	);

	await page.getByRole('button', { name: 'Zurückziehen' }).click();
	await expect(page.getByText('Auflösung beantragt')).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Weitere Aktionen: Gruppe Füchse' })).toBeVisible();
});

test('GL ohne Gruppe: Leitungsraum und Gruppenseite zeigen „Noch keine Gruppe“', async ({
	page
}) => {
	await alsAnsicht(page, /Verantwortliche/);
	await zurVerwaltung(page);
	await page.getByRole('radio', { name: 'Leitung', exact: true }).check();
	await menue(page, 'Katrin', 'Aus Füchse nehmen');
	await expect(zeile(page, 'Katrin')).not.toContainText('Füchse');

	await kontoWechseln(page, /Katrin/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	const karte = bereiche(page).getByRole('link', { name: /^Gruppe Noch keine Gruppe/ });
	await expect(karte).toBeVisible();
	await karte.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe');
	await expect(page.getByText('Noch keine Gruppe')).toBeVisible();
	await expect(page.getByText('Du leitest gerade keine Gruppe.', { exact: false })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Gruppe bearbeiten' })).toHaveCount(0);
});
