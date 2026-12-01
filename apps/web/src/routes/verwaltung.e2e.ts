import type { Page } from '@playwright/test';
import {
	alsAnsicht,
	alsLeitung,
	expect,
	hauptnavigation,
	kontoWechseln,
	test
} from '../lib/e2e-hilfen';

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

const erledigen = (page: Page) => page.getByRole('region', { name: /^Bitte erledigen/ });

async function zumLeitungsraum(page: Page) {
	await hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
}

async function zumTeil(page: Page, teil: RegExp) {
	await page.getByRole('radio', { name: teil }).check();
}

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
	await alsAnsicht(page, /Theresa/);
	await expect(bereiche(page).getByRole('link', { name: /^Verwaltung/ })).toContainText(
		'1 Anfrage · 0 im Papierkorb'
	);
	await bereiche(page).getByRole('link', { name: 'Anfragen bearbeiten' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verwaltung');
	await expect(page.getByRole('radio', { name: 'Anfragen (1)', exact: true })).toBeChecked();
});

test('Theresa: Gruppe Biber anlegen, Katrin zuweisen, leere Gruppe löschen', async ({ page }) => {
	await alsAnsicht(page, /Theresa/);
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
	await alsAnsicht(page, /Theresa/);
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
	await alsAnsicht(page, /Theresa/);
	await zurVerwaltung(page);
	const breiter = () =>
		page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
	expect(await breiter()).toBe(false);
	await page.getByRole('radio', { name: 'Leitung', exact: true }).check();
	await expect(zeile(page, 'Theresa')).toBeVisible();
	expect(await breiter()).toBe(false);
	// Mit einer Einteilungs-Marke (Paket 5b Task 6) bleibt es schmal.
	await menue(page, 'Sarah', 'Für eine Aktion einteilen…');
	const dialog = page.getByRole('dialog', { name: 'Sarah für eine Aktion einteilen' });
	await dialog.getByRole('radio', { name: /Sternsinger-Probe/ }).check();
	expect(await breiter()).toBe(false);
	await dialog.getByRole('button', { name: 'Einteilen' }).click();
	await expect(zeile(page, 'Sarah')).toContainText('Sternsinger-Probe');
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
	await alsAnsicht(page, /Theresa/);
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

/* Paket 5a Task 5: Anfragen, Papierkorb, „Bitte erledigen“, Löschen im Stammblatt. */

test('Theresa: überfällige Löschanfrage von Max ablehnen, nur mit Begründung', async ({ page }) => {
	await alsAnsicht(page, /Theresa/);
	const aufgabe = erledigen(page).getByRole('link', {
		name: '1 Löschantrag von Eltern seit über 2 Wochen offen'
	});
	await expect(aufgabe).toBeVisible();
	// Max zählt nur einmal: keine zweite Zeile „Löschanfrage zu bearbeiten“.
	await expect(erledigen(page).getByText(/Löschanfrage zu bearbeiten/)).toHaveCount(0);
	await aufgabe.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verwaltung');
	await expect(page.getByRole('radio', { name: /^Anfragen/ })).toBeChecked();

	const max = zeile(page, 'Max Eder');
	await expect(max).toContainText('Eltern beantragen die Löschung');
	await expect(max).toContainText('seit über 2 Wochen offen');
	await expect(max).toContainText('Frist war am 10.10.2026');

	await menue(page, 'Löschanfrage Max Eder', 'Ablehnen…');
	const dialog = page.getByRole('dialog', { name: 'Löschanfrage ablehnen' });
	await dialog.getByRole('button', { name: 'Ablehnen' }).click();
	await expect(dialog).toContainText('Bitte eine Begründung eingeben.');
	await dialog.getByLabel('Begründung für die Familie').fill('Kurz');
	await dialog.getByRole('button', { name: 'Ablehnen' }).click();
	await expect(dialog).toContainText('Mindestens 10 Zeichen.');
	await dialog
		.getByLabel('Begründung für die Familie')
		.fill('Max ist noch für das Herbstlager angemeldet.');
	await expect(dialog).toContainText('44/300 Zeichen');
	await dialog.getByRole('button', { name: 'Ablehnen' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(zeile(page, 'Max Eder')).toHaveCount(0);
	await expect(page.getByText('Keine offenen Anfragen')).toBeVisible();
	await expect(page.getByRole('radio', { name: 'Anfragen (0)', exact: true })).toBeChecked();
});

test('Katrin meldet Clara „nicht mehr dabei“, Theresa löscht, nur der Admin stellt wieder her', async ({
	page
}) => {
	await alsLeitung(page);
	await bereiche(page)
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	await page.getByRole('radio', { name: /^Kinder \(/ }).check();
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Clara/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Clara');
	await menue(page, 'Clara', 'Nicht mehr dabei melden');
	await page
		.getByRole('dialog', { name: 'Clara nicht mehr dabei?' })
		.getByRole('button', { name: 'Nicht mehr dabei melden' })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe Füchse');

	await kontoWechseln(page, /Theresa/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await expect(
		erledigen(page).getByRole('link', { name: '1 Löschanfrage zu bearbeiten' })
	).toBeVisible();
	await zurVerwaltung(page);
	await zumTeil(page, /^Anfragen/);
	const clara = zeile(page, 'Clara Leitner');
	await expect(clara).toContainText('Katrin meldet: nicht mehr dabei');
	await expect(clara).toContainText('ohne Gruppe');
	await clara.getByRole('button', { name: 'Löschen: Clara Leitner' }).click();
	const dialog = page.getByRole('dialog', { name: 'Clara löschen?' });
	await expect(dialog).toContainText(
		'Clara wird gelöscht. Der Admin kann das 30 Tage lang wiederherstellen.'
	);
	await dialog.getByRole('button', { name: 'Löschen' }).click();
	await expect(page.getByText('Clara ist im Papierkorb.')).toBeVisible();
	await expect(zeile(page, 'Clara Leitner')).toHaveCount(0);

	await zumTeil(page, /^Papierkorb/);
	await expect(
		page.getByText('Gelöschtes bleibt 30 Tage hier und ist danach endgültig weg.')
	).toBeVisible();
	const eintrag = zeile(page, 'Kind Clara Leitner');
	await expect(eintrag).toContainText(/gelöscht am \d\d\.\d\d\.\d{4} von Theresa/);
	await expect(eintrag).toContainText('noch 30 Tage');
	// Design-Runde B2 (L-48): der Satz steht im ⓘ.
	await page.getByRole('button', { name: 'Was heißt „Papierkorb“?' }).click();
	await expect(page.getByText(/Wiederherstellen kann nur der Admin\./)).toBeVisible();
	await page.getByRole('dialog').getByRole('button', { name: 'Verstanden' }).click();
	await expect(page.getByRole('button', { name: /^Wiederherstellen/ })).toHaveCount(0);

	await kontoWechseln(page, /^Admin/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await expect(bereiche(page).getByRole('link', { name: /^Verwaltung/ })).toContainText(
		'1 im Papierkorb'
	);
	await zurVerwaltung(page);
	await zumTeil(page, /^Papierkorb/);
	await expect(page.getByRole('button', { name: 'Was heißt „Papierkorb“?' })).toHaveCount(0);
	await page.getByRole('button', { name: 'Wiederherstellen: Kind Clara Leitner' }).click();
	await expect(page.getByText('Kind Clara Leitner ist wiederhergestellt.')).toBeVisible();
	await expect(page.getByText('Der Papierkorb ist leer')).toBeVisible();

	await zumLeitungsraum(page);
	await bereiche(page)
		.getByRole('link', { name: /^Gruppen/ })
		.click();
	// Paul (Paket 5b Task 4, Startdaten) ist schon ohne Gruppe, dazu jetzt Clara.
	await page.getByRole('radio', { name: 'Nicht zugeordnet (2)' }).check();
	await expect(page.getByRole('main').getByRole('link', { name: /^Clara/ })).toBeVisible();
});

test('Theresa löscht ein Kind im Stammblatt, danach zurück zur Gruppe', async ({ page }) => {
	await alsAnsicht(page, /Theresa/);
	await bereiche(page)
		.getByRole('link', { name: /^Gruppen/ })
		.click();
	await page.getByRole('radio', { name: 'Füchse', exact: true }).check();
	await page.getByRole('radio', { name: /^Kinder \(/ }).check();
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Clara/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Clara');
	await menue(page, 'Clara', 'Löschen…');
	const dialog = page.getByRole('dialog', { name: 'Clara löschen?' });
	await expect(dialog).toContainText(
		'Clara wird gelöscht. Der Admin kann das 30 Tage lang wiederherstellen.'
	);
	await dialog.getByRole('button', { name: 'Löschen' }).click();
	await expect(page.getByText('Clara ist im Papierkorb.')).toBeVisible();
	await expect(page).toHaveURL(/\/leitung\/gruppe$/);
	await zumLeitungsraum(page);
	await zurVerwaltung(page);
	await zumTeil(page, /^Papierkorb/);
	await expect(zeile(page, 'Kind Clara Leitner')).toContainText('von Theresa');
});

test('Admin löscht die Füchse samt Kindern, Theresa nimmt den Hinweis zur Kenntnis', async ({
	page
}) => {
	await alsAnsicht(page, /^Admin/);
	await zurVerwaltung(page);
	await menue(page, 'Gruppe Füchse', 'Samt Kindern löschen…');
	const dialog = page.getByRole('dialog', { name: 'Gruppe Füchse samt Kindern löschen' });
	const loeschen = dialog.getByRole('button', { name: 'Löschen', exact: true });
	// Gesperrt, solange Name oder Passwort fehlen: Der Dialog bleibt offen.
	await loeschen.click();
	await expect(dialog).toContainText('Der Name stimmt noch nicht.');
	await dialog.getByLabel('Zum Bestätigen den Gruppennamen eintippen').fill('Füchse');
	await loeschen.click();
	await expect(dialog).toContainText('Bitte gib dein Passwort ein.');
	await dialog.getByLabel('Dein Passwort').fill('geheim');
	await loeschen.click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByText('Gruppe Füchse samt Kindern gelöscht.')).toBeVisible();
	await expect(zeile(page, 'Füchse')).toHaveCount(0);
	// Der Admin selbst bekommt keinen Hinweis.
	await zumTeil(page, /^Anfragen/);
	await expect(page.getByText(/samt \d+ Kindern gelöscht/)).toHaveCount(0);

	await kontoWechseln(page, /Theresa/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await erledigen(page)
		.getByRole('link', { name: '1 Massen-Löschung zur Kenntnis nehmen' })
		.click();
	await expect(page.getByRole('radio', { name: /^Anfragen/ })).toBeChecked();
	const hinweis = zeile(page, 'Johanna hat die Gruppe Füchse');
	await expect(hinweis).toContainText(
		/Johanna hat die Gruppe Füchse samt \d+ Kindern gelöscht \(\d\d\.\d\d\.\d{4}\)\./
	);
	await hinweis.getByRole('button', { name: 'Zur Kenntnis genommen' }).click();
	await expect(zeile(page, 'Johanna hat die Gruppe Füchse')).toHaveCount(0);

	await zumLeitungsraum(page);
	await expect(erledigen(page).getByText(/Massen-Löschung/)).toHaveCount(0);
});

test('Auflösung zu Ende: Johanna bestätigt, Adler bekommt die Wechsel-Anfragen', async ({
	page
}) => {
	await alsAnsicht(page, /Theresa/);
	await zurVerwaltung(page);
	await menue(page, 'Gruppe Füchse', 'Auflösen…');
	const antrag = page.getByRole('dialog');
	await antrag.getByRole('radio', { name: 'In eine andere Gruppe verschieben' }).check();
	await antrag.getByLabel('Zielgruppe').selectOption({ label: '🦅 Adler' });
	await antrag.getByRole('button', { name: 'Anfrage an den Admin' }).click();
	await zumTeil(page, /^Anfragen/);
	const anfrage = zeile(page, 'Theresa möchte Füchse auflösen');
	await expect(anfrage).toContainText('Kinder zu Adler');
	await expect(anfrage).toContainText('Wartet auf den Admin.');
	await expect(anfrage.getByRole('button', { name: /^Bestätigen/ })).toHaveCount(0);

	await kontoWechseln(page, /^Admin/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await erledigen(page).getByRole('link', { name: '1 Gruppe auflösen bestätigen' }).click();
	await page.getByRole('button', { name: 'Bestätigen: Füchse auflösen' }).click();
	const dialog = page.getByRole('dialog', { name: 'Gruppe Füchse auflösen?' });
	await expect(dialog).toContainText('Die Gruppe Füchse wird aufgelöst.');
	await expect(dialog).toContainText('zu Adler. Die Leitung der neuen Gruppe nimmt sie an.');
	await dialog.getByRole('button', { name: 'Auflösen' }).click();
	await expect(page.getByText('Gruppe Füchse aufgelöst.')).toBeVisible();
	await expect(zeile(page, 'Theresa möchte Füchse auflösen')).toHaveCount(0);

	await zumLeitungsraum(page);
	await bereiche(page)
		.getByRole('link', { name: /^Gruppen/ })
		.click();
	await page.getByRole('radio', { name: 'Adler', exact: true }).check();
	await page.getByRole('radio', { name: /^Aufnehmen/ }).check();
	await expect(
		page
			.getByRole('listitem')
			.filter({ hasText: 'von Gruppe Füchse, vorgeschlagen von Johanna' })
			.first()
	).toBeVisible();
});

test('Anfragen und Papierkorb scrollen bei 390 px nicht seitwärts', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await alsAnsicht(page, /^Admin/);
	await zurVerwaltung(page);
	const breiter = () =>
		page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
	await zumTeil(page, /^Anfragen/);
	await expect(zeile(page, 'Max Eder')).toBeVisible();
	expect(await breiter()).toBe(false);
	// Rework P12c: Filterleiste der Anfragen, ein leerer Filter mit Satz.
	await page.getByRole('radio', { name: 'Auflösungen (0)', exact: true }).check();
	await expect(page.getByText('Keine Gruppenauflösungen.')).toBeVisible();
	await expect(zeile(page, 'Max Eder')).toHaveCount(0);
	expect(await breiter()).toBe(false);
	await zumTeil(page, /^Papierkorb/);
	await expect(page.getByText('Der Papierkorb ist leer')).toBeVisible();
	expect(await breiter()).toBe(false);
});

test('Leitung: Suche und Rollenfilter, bei 390 px ohne seitliches Scrollen', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await alsAnsicht(page, /Theresa/);
	await zurVerwaltung(page);
	await page.getByRole('radio', { name: 'Leitung', exact: true }).check();
	const breiter = () =>
		page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
	expect(await breiter()).toBe(false);

	await page.getByRole('searchbox', { name: 'Leitung durchsuchen' }).fill('füchse');
	await expect(zeile(page, 'Katrin')).toBeVisible();
	await expect(zeile(page, 'Johanna')).toHaveCount(0);
	await page.getByRole('searchbox', { name: 'Leitung durchsuchen' }).fill('');
	await page.getByRole('radio', { name: /^Admin \(\d+\)$/ }).check();
	await expect(zeile(page, 'Johanna')).toBeVisible();
	await expect(zeile(page, 'Katrin')).toHaveCount(0);
	expect(await breiter()).toBe(false);
});

test('Theresa nimmt Katrin die Rolle, als Katrin nur „Kein Zugriff“, kein Absturz', async ({
	page
}) => {
	const fehler: string[] = [];
	page.on('pageerror', (e) => fehler.push(e.message));
	await alsAnsicht(page, /Theresa/);
	await zurVerwaltung(page);
	await page.getByRole('radio', { name: 'Leitung', exact: true }).check();
	await menue(page, 'Katrin', 'Rolle nehmen…');
	await page
		.getByRole('dialog', { name: 'Katrin die Rolle nehmen?' })
		.getByRole('button', { name: 'Rolle nehmen' })
		.click();
	await expect(zeile(page, 'Katrin')).toHaveCount(0);

	await kontoWechseln(page, /Katrin/);
	await expect(page.getByText('Kein Zugriff')).toBeVisible();
	await expect(page.getByText('Du hast keine Leitungsrolle mehr.')).toBeVisible();
	await expect(page.getByRole('region', { name: 'Deine Bereiche' })).toHaveCount(0);
	expect(fehler).toEqual([]);
});

test('GL (Katrin) sieht in „Bitte erledigen“ keine Löschanfragen, obwohl Max offen ist', async ({
	page
}) => {
	await alsLeitung(page);
	await expect(erledigen(page)).toBeVisible();
	await expect(erledigen(page).getByText(/Löschantrag|Löschanfrage/)).toHaveCount(0);
});

/*
 * Paket 5b Task 6: Rechte einschränken (nur der Admin) und Einteilung auf
 * Zeit (Verwaltung). Die Sicht der eingeteilten GL prüft der Komponententest
 * der Gruppenseite mit festem Stichtag (`leitung/gruppe/eingeteilt.svelte.spec.ts`).
 */
test('Admin schränkt Katrin bei „Abzeichen“ ein: kein Vergeben, Anwesenheit geht', async ({
	page
}) => {
	await alsAnsicht(page, /^Admin/);
	await zurVerwaltung(page);
	await page.getByRole('radio', { name: 'Leitung', exact: true }).check();
	await menue(page, 'Katrin', 'Rechte einschränken…');
	const dialog = page.getByRole('dialog', { name: 'Rechte von Katrin' });
	await expect(dialog).toContainText(
		'Nimm nur weg, was gerade nicht klappt. Ansehen bleibt immer erlaubt.'
	);
	const abzeichen = dialog.getByRole('switch', { name: /^Abzeichen/ });
	await expect(abzeichen).toBeChecked();
	await abzeichen.click();
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByText('Rechte von Katrin gespeichert.')).toBeVisible();
	await expect(zeile(page, 'Katrin')).toContainText('GL (eingeschränkt)');

	await kontoWechseln(page, /Katrin/);
	await zumLeitungsraum(page);
	await expect(bereiche(page).getByRole('link', { name: 'Abzeichen vergeben' })).toHaveCount(0);
	await bereiche(page)
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe Füchse');

	await page.getByRole('radio', { name: 'Abzeichen', exact: true }).check();
	await expect(
		page.getByText(
			'Diese Aktion ist für dich gerade nicht freigeschaltet. Frag bei der Jungschar-Leitung nach.'
		)
	).toBeVisible();
	await expect(page.getByRole('button', { name: /vergeben|Erst Kinder auswählen/ })).toHaveCount(0);

	// Die Anwesenheit darf Katrin weiter eintragen.
	await page.getByRole('radio', { name: 'Anwesenheit', exact: true }).check();
	await expect(page.getByRole('button', { name: 'Alle da' })).toBeVisible();
	const kachel = page.getByRole('main').locator('button[aria-pressed]').first();
	await kachel.click();
	await expect(kachel).toHaveAttribute('aria-pressed', 'true');
});

test('Theresa teilt Sarah für die Sternsinger-Probe ein: Marke bei Sarah', async ({ page }) => {
	await alsAnsicht(page, /Theresa/);
	await zurVerwaltung(page);
	await page.getByRole('radio', { name: 'Leitung', exact: true }).check();
	// Rechte einschränken darf nur der Admin.
	await page.getByRole('button', { name: 'Weitere Aktionen: Sarah', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Rechte einschränken…' })).toHaveCount(0);
	await page.getByRole('button', { name: 'Für eine Aktion einteilen…', exact: true }).click();

	const dialog = page.getByRole('dialog', { name: 'Sarah für eine Aktion einteilen' });
	const probe = dialog.getByRole('radio', { name: /Sternsinger-Probe/ });
	await expect(dialog.getByText('12.12.2026 · 2 Kinder angemeldet')).toBeVisible();
	await probe.check();
	// Paket 5c: Vorlauf, vorausgewählt 7 Tage; der Satz folgt der Eingabe.
	const vorlauf = dialog.getByLabel('Vorlauf in Tagen');
	await expect(vorlauf).toHaveValue('7');
	await expect(dialog).toContainText(
		'Sarah sieht die Stammblätter dieser Kinder ab 05.12.2026 bis zum Ende der Aktion.'
	);
	await vorlauf.fill('10');
	await expect(dialog).toContainText(
		'Sarah sieht die Stammblätter dieser Kinder ab 02.12.2026 bis zum Ende der Aktion.'
	);
	await dialog.getByRole('button', { name: 'Einteilen' }).click();
	await expect(page.getByText('Sarah ist für Sternsinger-Probe eingeteilt.')).toBeVisible();
	await expect(zeile(page, 'Sarah')).toContainText('Sternsinger-Probe (12.12.2026)');

	// Neu einteilen behält die Marke, entfernen nimmt sie weg.
	await menue(page, 'Sarah', 'Neu einteilen');
	await expect(page.getByText('Sarah ist neu für Sternsinger-Probe eingeteilt.')).toBeVisible();
	await expect(zeile(page, 'Sarah')).toContainText('Sternsinger-Probe (12.12.2026)');
	await menue(page, 'Sarah', 'Einteilung Sternsinger-Probe entfernen');
	await expect(zeile(page, 'Sarah')).not.toContainText('Sternsinger-Probe');
});

/*
 * Paket 5b Task 7: Hinweise in „Bitte erledigen“ und im Teil „Anfragen“.
 * Paul (ohne Gruppe seit 15.06.) und Hannah (18 seit 10.03.) gelten für
 * jeden Stichtag der Testversion. Den Eltern-Hinweis zu Hannah prüft der
 * Komponententest der Startseite (`startseite-volljaehrig.svelte.spec.ts`).
 */
test('Theresa: Hinweise zu Paul und Hannah, zählen nicht als Anfrage', async ({ page }) => {
	await alsAnsicht(page, /Theresa/);
	await expect(
		erledigen(page).getByRole('link', { name: '1 Kind seit 3 Monaten ohne Gruppe' })
	).toBeVisible();
	await erledigen(page).getByRole('link', { name: '1 volljährig ohne eigenes Konto' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verwaltung');
	await expect(page.getByRole('radio', { name: 'Anfragen (1)', exact: true })).toBeChecked();

	const hinweise = page.getByRole('region', { name: 'Hinweise', exact: true });
	await expect(hinweise).toContainText('Nur Hinweise, es wird nichts automatisch gelöscht.');
	await expect(hinweise).toContainText('Paul Wagner ist seit 15.06.2026 ohne Gruppe.');
	await expect(hinweise).toContainText(
		'Hannah Leitner ist seit 10.03.2026 volljährig und hat kein eigenes Konto.'
	);

	// Paul einer Gruppe zuordnen: Der Hinweis ist weg.
	await hinweise.getByRole('button', { name: 'Paul Wagner einer Gruppe zuordnen…' }).click();
	const zuordnen = page.getByRole('dialog', { name: 'Paul einer Gruppe zuordnen' });
	await zuordnen.getByRole('radio', { name: /Füchse/ }).check();
	await zuordnen.getByRole('button', { name: 'Zuordnen' }).click();
	await expect(hinweise).not.toContainText('Paul Wagner');
	await expect(page.getByRole('radio', { name: 'Anfragen (1)', exact: true })).toBeChecked();

	// Hannah trennen: Link erzeugen, danach steht er zum Kopieren da.
	await hinweise.getByRole('button', { name: 'Hannah Leitner trennen…' }).click();
	const trennen = page.getByRole('dialog', { name: 'Hannah trennen' });
	await expect(trennen).toContainText(
		'Hannah bekommt einen Einladungs-Link für ein eigenes Konto mit allen Daten. Erst wenn Hannah ihn einlöst, werden die Eltern-Konten getrennt.'
	);
	await trennen.getByRole('button', { name: 'Link erzeugen' }).click();
	const link = trennen.getByLabel('Einladungs-Link für Hannah');
	await expect(link).toHaveValue(/\/einladung\//);
	await expect(trennen.getByRole('button', { name: 'Link kopieren' })).toBeVisible();
});

test('GL (Katrin) sieht keine Hinweise zu Paul und Hannah', async ({ page }) => {
	await alsLeitung(page);
	await expect(erledigen(page)).toBeVisible();
	await expect(erledigen(page).getByText(/seit 3 Monaten ohne Gruppe|volljährig ohne/)).toHaveCount(
		0
	);
});

test('Hinweise scrollen bei 390 px nicht seitwärts', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await alsAnsicht(page, /^Admin/);
	await zurVerwaltung(page);
	await zumTeil(page, /^Anfragen/);
	await expect(page.getByRole('region', { name: 'Hinweise', exact: true })).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(
		false
	);
});

test('Person-Details bei 390 px: Dialog ohne Seitwärts-Scrollen, Ändern als Liste', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await alsAnsicht(page, /^Admin/);
	await zurVerwaltung(page);
	await zumTeil(page, /^Leitung$/);
	await page.getByRole('button', { name: 'Sarah', exact: true }).click();
	const dialog = page.getByRole('dialog', { name: 'Sarah' });
	await expect(dialog.getByRole('link', { name: /Wichtel/ })).toBeVisible();
	await page.screenshot({ path: 'test-results/person-detail-390.png' });
	await dialog.getByRole('button', { name: 'Ändern' }).click();
	await expect(dialog.getByRole('button', { name: 'Rolle nehmen…' })).toBeVisible();
	await page.screenshot({ path: 'test-results/person-aendern-390.png' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(
		false
	);
});
