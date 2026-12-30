import type { Page } from '@playwright/test';
import {
	spielAusfuellen,
	zumTeil,
	alleSachenZeigen,
	baldIso,
	alsAnsicht,
	alsLeitung,
	amHandy,
	aufgabenOeffnen,
	direktAls,
	expect,
	hauptnavigation,
	kindZeile,
	kontoWechseln,
	profilMenueOeffnen,
	profilPunkt,
	test,
	ueberMehr,
	ueberMehrAlsLeitung,
	zumStammblatt,
	zurStartseite,
	waehle
} from '../lib/e2e-hilfen';
test('Leitungsraum: Bitte erledigen, Bereiche mit Stand, keine zweite Leiste', async ({ page }) => {
	await alsLeitung(page);
	const bereiche = page.getByRole('region', { name: 'Deine Bereiche' });
	await expect(bereiche.getByRole('link', { name: /^Termine/ })).toBeVisible();
	// P0b: Katrin ist GL ohne Minis-Verantwortung, der Minis-Plan fehlt ganz.
	await expect(page.getByRole('link', { name: /Vertretung wartet auf Bestätigung/ })).toHaveCount(
		0
	);
	await expect(bereiche.getByRole('link', { name: /Vertretungen? gesucht/ })).toHaveCount(0);
	await expect(page.getByRole('navigation', { name: 'Leitungsbereich' })).toHaveCount(0);

	// Schnellweg auf der Karte „Gruppe“, zurück über den Rücklink.
	await bereiche.getByRole('link', { name: 'Abzeichen vergeben' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe Füchse');
	await expect(page.getByRole('radio', { name: 'Abzeichen' })).toBeChecked();
	// Am Handy bleibt der Leitungsraum aktiv (P2), am PC markiert das Werkzeug seine Seite (P3).
	const aktiv = amHandy(page)
		? hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' })
		: hauptnavigation(page).getByRole('link', { name: 'Gruppe', exact: true });
	await expect(aktiv).toHaveAttribute('aria-current', 'page');
	if (!amHandy(page))
		await expect(
			hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' })
		).not.toHaveAttribute('aria-current', 'page');
	await page.getByRole('link', { name: 'Zurück zum Leitungsraum' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
});

test('Paket 4: Anschlagbrett im Leitungsraum führt zu Neuigkeiten, Infos und Archiv', async ({
	page
}) => {
	await alsLeitung(page);
	const brett = page.getByRole('region', { name: 'Am Anschlagbrett' });
	await expect(brett.getByRole('link', { name: /Laternen für das Martinsfest/ })).toBeVisible();
	const breit = await page.evaluate(
		() => document.documentElement.scrollWidth > document.documentElement.clientWidth
	);
	expect(breit).toBe(false);
	if (amHandy(page)) await brett.screenshot({ path: 'test-results/anschlagbrett-390.png' });

	await brett.getByRole('link', { name: /Laternen für das Martinsfest/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Neuigkeiten');
	await expect(page.getByRole('radio', { name: 'Infos der Leitung' })).toBeChecked();
	await expect(page.getByText(/leeres Marmeladeglas/)).toBeVisible();
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Archiv/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Archiv');
	// Zeitstrahl (Standard seit 13.12.): vom Link kommend nur „Infos“ eingeblendet.
	const filter = page.getByRole('group', { name: 'Bereiche zeigen' });
	await expect(filter.getByRole('button', { name: /^Infos/ })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(filter.getByRole('button', { name: /^Termine/ })).toHaveAttribute(
		'aria-pressed',
		'false'
	);
	// Vergangene Gottesdienste stehen unter „Termine“ (Suche, weil die Liste je Seite 60 zeigt).
	// Der Pfarrgottesdienst am 11.10. liegt an jedem Stichtag der Demo in der Vergangenheit.
	await filter.getByRole('button', { name: /^Termine/ }).click();
	await page.getByRole('searchbox', { name: 'Archiv durchsuchen' }).fill('Pfarrgottesdienst');
	await expect(page.getByText('Pfarrgottesdienst').first()).toBeVisible();
});

test('Minis-Verantwortliche: Aufgabe und Bereich im Leitungsraum (P0b)', async ({ page }) => {
	await alsAnsicht(page, /Sarah/);
	await expect(
		page.getByRole('link', { name: /1 Vertretung wartet auf Bestätigung/ })
	).toBeVisible();
	const bereiche = page.getByRole('region', { name: 'Deine Bereiche' });
	// Entscheidung 28.11.: Gesamtzahl wie „Bitte erledigen“, dahinter die gesuchten Vertretungen.
	await expect(
		bereiche.getByRole('link', { name: /Minis.*\d+ zu erledigen · 1 Vertretung gesucht/ })
	).toBeVisible();
});

test('GL ohne Minis-Verantwortung: Minis-Plan nur „Kein Zugriff“ (P0b)', async ({ page }) => {
	await alsLeitung(page);
	await page.goto('/leitung/minis');
	await expect(page.getByText('Kein Zugriff')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Bestätigen' })).toHaveCount(0);
});

test('Nur Minis-Verantwortlicher: nur der Minis-Plan, keine Gruppen (P0b)', async ({ page }) => {
	await alsAnsicht(page, /Markus/);
	const bereiche = page.getByRole('region', { name: 'Deine Bereiche' });
	await expect(bereiche.getByRole('listitem')).toHaveCount(1);
	await expect(bereiche.getByRole('link', { name: /Minis/ })).toBeVisible();
	await direktAls(page, 'minis', '/leitung/gruppe');
	await expect(page.getByText('Kein Zugriff')).toBeVisible();
	await page.goto('/leitung/aktionen');
	await expect(page.getByText('Kein Zugriff')).toBeVisible();
});

test('Leitung: Vertretung bestätigen mit Rückfrage, Abbrechen ändert nichts (P9a)', async ({
	page
}) => {
	await direktAls(page, 'leitungWichtel', '/leitung/minis');
	await alleSachenZeigen(page);
	const karte = page.getByRole('listitem').filter({ hasText: /übernimmt für/ });
	await expect(karte).toHaveCount(1);
	// P9f1: Dazu zählen offene „Wer war da?“; die Zahl sinkt um eins.
	const kopf = page.getByRole('heading', { name: /^Bitte erledigen · \d+$/ });
	const vorher = Number((await kopf.textContent())!.match(/\d+$/)![0]);

	// Abbrechen ändert nichts.
	await karte.getByRole('button', { name: 'Bestätigen' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
	await expect(karte).toHaveCount(1);

	await karte.getByRole('button', { name: 'Bestätigen' }).click();
	await page
		.getByRole('dialog', { name: 'Vertretung bestätigen?' })
		.getByRole('button', { name: 'Bestätigen' })
		.click();
	// D4: Die Sache verschwindet aus „Bitte erledigen“, die offene bleibt.
	await expect(karte).toHaveCount(0);
	await expect(
		page.getByRole('heading', { name: `Bitte erledigen · ${vorher - 1}` })
	).toBeVisible();
});

test('Leitung: Plan als Katalog mit der aktuellen Ausgabe, ändern nur über ⋯ (P9a/P9c/#145)', async ({
	page
}) => {
	await direktAls(page, 'leitungWichtel', '/leitung/minis');
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	await expect(
		page.getByRole('heading', { level: 2, name: 'Advent & Weihnachten', exact: true })
	).toBeVisible();
	const wochen = page.locator('.heft .wochen');
	await expect(wochen.locator('.woche')).toHaveCount(13);
	await expect(wochen).toContainText('Wir bitten ALLE Minis zu ministrieren.');
	// Sonst lesend: „Wer war da?“ bei vergangenen Gottesdiensten (P9f1) und, weil
	// Sarah den Plan führen darf, ⋯ an Wochen, die noch nicht begonnen haben (#145).
	const namen = await wochen
		.locator('button:not(.anwesend)')
		.evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label') ?? b.textContent ?? ''));
	expect(namen.length).toBeGreaterThan(0);
	for (const n of namen) expect(n).toMatch(/^Weitere Aktionen: Woche ab /);
});

test('Leitung: Wechsel zum Elternkonto verlässt den Bereich', async ({ page }) => {
	await alsLeitung(page);
	await zurStartseite(page);
	await expect(page).toHaveURL(/\/$/);
	await expect(hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' })).toHaveCount(0);
	await expect(hauptnavigation(page).getByRole('link', { name: 'Kalender' })).toBeVisible();
});

test('Galerie: Sichtbarkeit im Drei-Punkte-Menü sofort ändern, nur „Öffentlich“ fragt nach', async ({
	page
}) => {
	await ueberMehrAlsLeitung(page, 'Galerie');
	const lager = page.getByRole('listitem').filter({ hasText: 'Lager 2026' });
	const menue = page.getByRole('button', { name: 'Weitere Aktionen: Lager 2026' });

	// Design-Runde D2: „Familien der Pfarre“ ist in „Alle Familien der Jungschar“ aufgegangen.
	await menue.click();
	await page.getByRole('menuitemradio', { name: 'Alle Familien der Jungschar' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(lager).toContainText('Sichtbar für: Familien der Jungschar');
	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).last().click();
	await expect(lager).toContainText('Familien, die dabei waren');
});

test('Galerie: „Öffentlich“ nur nach Rückfrage, Abbrechen ändert nichts', async ({ page }) => {
	await ueberMehrAlsLeitung(page, 'Galerie');
	const lager = page.getByRole('listitem').filter({ hasText: 'Lager 2026' });
	const menue = page.getByRole('button', { name: 'Weitere Aktionen: Lager 2026' });
	await menue.click();
	await page.getByRole('menuitemradio', { name: 'Öffentlich' }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByText('Öffentlich heißt: für alle im Internet')).toBeVisible();
	await dialog.getByRole('button', { name: 'Abbrechen' }).click();
	await expect(lager).toContainText('Familien, die dabei waren');
	await menue.click();
	await page.getByRole('menuitemradio', { name: 'Öffentlich' }).click();
	await dialog.getByRole('button', { name: 'Ja, öffentlich' }).click();
	await expect(lager).toContainText('Sichtbar für: Öffentlich');
});

test('Spielesammlung: Leitung legt an, bearbeitet und löscht (User 30.11.)', async ({ page }) => {
	await ueberMehrAlsLeitung(page, 'Ideenkiste', 'Spielesammlung');
	await page.getByRole('button', { name: 'Spiel anlegen' }).click();
	await spielAusfuellen(
		page,
		'Zublinzeln',
		'Paare stehen hinter Sesseln. Wer zublinzelt, holt sich jemanden.'
	);
	await expect(page.getByRole('link', { name: 'Zublinzeln' })).toBeVisible();

	await page.getByRole('button', { name: 'Weitere Aktionen: Zublinzeln' }).click();
	await page.getByRole('button', { name: 'Bearbeiten', exact: true }).click();
	await page.getByRole('dialog').getByLabel('Name').fill('Zwinkern');
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByRole('link', { name: 'Zwinkern' })).toBeVisible();

	await page.getByRole('button', { name: 'Weitere Aktionen: Zwinkern' }).click();
	await page.getByRole('button', { name: 'Spiel löschen' }).click();
	await page.getByRole('button', { name: 'Ja, löschen' }).click();
	await expect(page.getByRole('link', { name: 'Zwinkern' })).toHaveCount(0);
	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).last().click();
	await expect(page.getByRole('link', { name: 'Zwinkern' })).toBeVisible();
});

test('Gruppenstunden: Leitung legt an, verknüpft Spiele, bearbeitet und löscht (13.12.)', async ({
	page
}) => {
	// Seit 13.12. ein Punkt „Ideenkiste“, die Gruppenstunden sind ein Reiter darin.
	await ueberMehrAlsLeitung(page, 'Ideenkiste', 'Spielesammlung');
	const reiter = page.getByRole('navigation', { name: 'Ideenkiste' });
	await expect(reiter.getByRole('link', { name: /^Spiele/ })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await reiter.getByRole('link', { name: /^Gruppenstunden/ }).click();
	await expect(reiter.getByRole('link', { name: /^Gruppenstunden/ })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await page.getByRole('button', { name: 'Idee anlegen' }).click();
	const dialog = page.getByRole('dialog', { name: 'Neue Idee' });
	await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Kastanienmännchen');
	const weiter = dialog.getByRole('button', { name: 'Weiter' });
	await weiter.click();
	await weiter.click();
	await dialog
		.getByRole('textbox', { name: 'Phase 1: Was passiert' })
		.fill('Kastanien sammeln und Figuren stecken.');
	// Spiel in Phase 2 verknüpfen: sein Material kommt von selbst dazu.
	await dialog.getByRole('button', { name: 'Spiel hinzufügen' }).nth(1).click();
	await page.getByRole('combobox', { name: 'Spiel suchen (Phase 2)' }).fill('Namensball');
	await page.getByRole('option', { name: 'Namensball', exact: true }).click();
	await dialog.getByRole('button', { name: 'Phase hinzufügen' }).click();
	await expect(dialog.getByRole('textbox', { name: 'Phase 4: Titel' })).toBeFocused();
	await dialog.getByRole('button', { name: 'Phase 4 entfernen' }).click();
	await weiter.click();
	await expect(
		dialog
			.getByRole('list', { name: 'Aus den Spielen' })
			.first()
			.getByText(/^Ein weicher Ball/)
	).toBeVisible();
	await weiter.click();
	// Nach dem Anlegen öffnet sich gleich die neue Idee.
	await dialog.getByRole('button', { name: 'Anlegen' }).click();
	await expect(page).toHaveURL(/\/gruppenstunden\/[^/]+$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kastanienmännchen');
	await expect(page.getByText('Kastanien sammeln und Figuren stecken.')).toBeVisible();
	await expect(page.getByRole('link', { name: /Namensball/ })).toBeVisible();
	await expect(page.getByRole('checkbox', { name: /^Ein weicher Ball/ })).toBeVisible();

	// Sichtbarer Knopf „Bearbeiten“; Spiel entfernen nimmt sein Material mit.
	await page.getByRole('button', { name: 'Bearbeiten', exact: true }).click();
	const bearbeiten = page.getByRole('dialog', { name: 'Idee bearbeiten' });
	await bearbeiten.getByRole('textbox', { name: 'Name', exact: true }).fill('Kastanienfiguren');
	await zumTeil(page, 'Ablauf');
	await bearbeiten.getByRole('button', { name: 'Namensball aus Phase 2 entfernen' }).click();
	await bearbeiten.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kastanienfiguren');
	await expect(page.getByRole('link', { name: /Namensball/ })).toHaveCount(0);
	await expect(page.getByRole('checkbox', { name: /^Ein weicher Ball/ })).toHaveCount(0);

	await page.getByRole('button', { name: 'Weitere Aktionen: Kastanienfiguren' }).click();
	await page.getByRole('button', { name: 'Idee löschen' }).click();
	await page.getByRole('button', { name: 'Ja, löschen' }).click();
	await expect(page).toHaveURL(/\/gruppenstunden$/);
	await page.getByRole('searchbox').fill('Kastanienfiguren');
	await expect(page.getByRole('link', { name: 'Kastanienfiguren' })).toHaveCount(0);
	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).last().click();
	await expect(page.getByRole('link', { name: 'Kastanienfiguren' })).toBeVisible();
});

test('Galerie: Album anlegen, bearbeiten und löschen mit Rückgängig (User 30.11.)', async ({
	page
}) => {
	await ueberMehrAlsLeitung(page, 'Galerie');
	await page.getByRole('button', { name: 'Weitere Aktionen: Lager 2026' }).click();
	await page.getByRole('menuitem', { name: 'Bearbeiten' }).click();
	await page.getByRole('dialog').getByLabel('Name').fill('Sommerlager 2026');
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByRole('link', { name: 'Sommerlager 2026' })).toBeVisible();
	await page.getByRole('button', { name: 'Weitere Aktionen: Sommerlager 2026' }).click();
	await page.getByRole('menuitem', { name: 'Album löschen' }).click();
	await page.getByRole('button', { name: 'Ja, löschen' }).click();
	await expect(page.getByRole('link', { name: 'Sommerlager 2026' })).toHaveCount(0);
	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).last().click();
	await expect(page.getByRole('link', { name: 'Sommerlager 2026' })).toBeVisible();

	await page.getByRole('button', { name: 'Album anlegen' }).click();
	const dialog = page.getByRole('dialog', { name: 'Neues Album' });
	await dialog.getByLabel('Name').fill('Badetag');
	await dialog.getByRole('button', { name: 'Anlegen' }).click();
	await page.getByRole('link', { name: 'Badetag' }).click();
	await expect(page.getByText('Noch keine Fotos', { exact: true })).toBeVisible();
});

test('Fundbüro: nur die Leitung trägt aus, sofort und mit Rückgängig', async ({ page }) => {
	await page.goto('/fundbuero');
	await expect(page.getByText('nach 8 Wochen')).toHaveCount(0);
	// Familien sehen in der Detailansicht kein Austragen.
	await page.getByRole('button', { name: /^Trinkflasche/ }).click();
	await expect(page.getByRole('button', { name: 'Abgeholt, austragen' })).toHaveCount(0);
	await page.getByRole('dialog').getByRole('button', { name: 'Schließen' }).first().click();
	await ueberMehrAlsLeitung(page, 'Fundbüro');
	await page.getByRole('button', { name: /^Trinkflasche/ }).click();
	await page.getByRole('button', { name: 'Abgeholt, austragen' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('button', { name: /^Trinkflasche/ })).toHaveCount(0);
	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).last().click();
	await expect(page.getByRole('button', { name: /^Trinkflasche/ })).toBeVisible();
});

test('Fundbüro: Leitung trägt ein, bearbeitet und löscht (User 30.11.)', async ({ page }) => {
	await ueberMehrAlsLeitung(page, 'Fundbüro');
	await page.getByRole('button', { name: 'Fundstück eintragen' }).click();
	const dialog = page.getByRole('dialog', { name: 'Fundstück eintragen' });
	await dialog.getByLabel('Was wurde gefunden?').fill('Turnbeutel');
	await dialog.getByLabel('Beschreibung').fill('Blau mit Sternen');
	await dialog.getByRole('button', { name: 'Eintragen' }).click();
	await expect(page.getByRole('button', { name: /^Turnbeutel/ })).toBeVisible();
	await page.getByRole('button', { name: /^Turnbeutel/ }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Bearbeiten' }).click();
	await page
		.getByRole('dialog', { name: 'Fundstück bearbeiten' })
		.getByLabel('Was wurde gefunden?')
		.fill('Sackerl');
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByRole('button', { name: /^Sackerl/ })).toBeVisible();
	await page.getByRole('button', { name: /^Sackerl/ }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
	await page.getByRole('button', { name: 'Ja, löschen' }).click();
	await expect(page.getByRole('button', { name: /^Sackerl/ })).toHaveCount(0);
});

test('MehrMenue: Escape schließt und gibt den Fokus zurück', async ({ page }) => {
	// Seit Fundbüro v3 (keine ⋯ mehr dort) am Menü der Gruppe.
	await alsLeitung(page);
	await page.goto('/leitung/gruppe');
	const ausloeser = page.getByRole('button', { name: 'Weitere Aktionen: Gruppe Füchse' });
	await ausloeser.click();
	await expect(ausloeser).toHaveAttribute('aria-expanded', 'true');
	await page.keyboard.press('Escape');
	await expect(ausloeser).toHaveAttribute('aria-expanded', 'false');
	await expect(ausloeser).toBeFocused();
});

test('Gruppe: Anwesenheit speichert sofort, „Alle da“ und „Zurücksetzen“ mit Rückgängig', async ({
	page
}) => {
	// Seit 30.11. ist „Überblick“ der Standardteil; der Anker wählt die Anwesenheit.
	await page.goto('/leitung/gruppe#anwesenheit');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe Füchse');
	await expect(page.getByText('Antippen speichert sofort')).toBeVisible();
	// D5: Kacheln als Schalter (`aria-pressed`) statt Kästchen.
	const kachel = (name: string) => page.getByRole('button', { name, exact: true });
	await kachel('Lena').click();
	await kachel('Ben').click();
	await expect(kachel('Lena')).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByText('2 von 9 da', { exact: true })).toBeVisible();
	// Kein Speichern-Knopf, keine Rückfrage: es ist schon gespeichert.
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('button', { name: /speichern/i })).toHaveCount(0);
	await expect(page.getByText('Gespeichert', { exact: true })).toBeVisible();
	await expect(page.getByText('2 da · 7 nicht da')).toBeVisible();
	// Wieder antippen nimmt es zurück.
	await kachel('Ben').click();
	await expect(kachel('Ben')).toHaveAttribute('aria-pressed', 'false');
	await expect(page.getByText('1 von 9 da', { exact: true })).toBeVisible();

	await page.getByRole('button', { name: 'Alle da' }).click();
	await expect(page.getByText('9 von 9 da', { exact: true })).toBeVisible();
	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).last().click();
	await expect(page.getByText('1 von 9 da', { exact: true })).toBeVisible();

	// Rework P12a: „Zurücksetzen“ nimmt alle Haken heraus, ebenfalls mit Rückgängig.
	await expect(page.getByRole('button', { name: 'Alle da' })).toBeEnabled();
	await page.getByRole('button', { name: 'Zurücksetzen' }).click();
	await expect(page.getByText('0 von 9 da', { exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Zurücksetzen' })).toBeDisabled();
});

/** Abschnitt des Stammblatts aufklappen. Am PC sind die meisten fest offen (ohne summary). */
async function aufklappen(page: Page, titel: string) {
	const abschnitt = page
		.locator('.abschnitt')
		.filter({ has: page.getByText(titel, { exact: true }) });
	await expect(abschnitt).toBeVisible();
	const zu = await abschnitt.evaluate((el) => el instanceof HTMLDetailsElement && !el.open);
	if (zu) await abschnitt.locator('summary').click();
}

async function zuBen(page: Page) {
	await alsLeitung(page);
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	await page.getByRole('radio', { name: /Kinder \(/ }).check();
	await zumStammblatt(page, 'Ben');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ben Huber');
}

test('Stammblatt: Kopf, Marken, Abschnitte, Raster, Ausweis', async ({ page }) => {
	await alsLeitung(page);
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	await page.getByRole('radio', { name: /Kinder \(/ }).check();
	await zumStammblatt(page, 'Anna K');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anna Kraml');
	await expect(page.getByText('Geburtstag 14. März')).toBeVisible();
	await expect(page.getByText('1 Vorschlag offen')).toBeVisible();

	await aufklappen(page, 'Erlaubnisse');
	await expect(page.getByText('Rad: nein')).toBeVisible();

	await aufklappen(page, 'Notfallkarte');
	await expect(page.getByText('Martin Kraml (Papa)').first()).toBeVisible();
	await expect(page.getByText(/Vorschlag von Katrin/).first()).toBeVisible();

	await aufklappen(page, 'Abenteuer-Pass');
	await expect(page.getByText('Noch keine Abzeichen.')).toBeVisible();
});

test('Stammblatt: Abzeichen mit Datum und Anlass, entfernen mit Rückfrage', async ({ page }) => {
	await alsLeitung(page);
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	await page.getByRole('radio', { name: /Kinder \(/ }).check();
	await zumStammblatt(page, 'Lena');
	await aufklappen(page, 'Abenteuer-Pass');
	await expect(page.getByText('26.09.2026')).toBeVisible();
	await expect(page.getByText('Bei einer Rätselrallye dabei')).toBeVisible();
	await page.getByRole('button', { name: 'Weitere Aktionen: Rallye' }).click();
	await page.getByRole('button', { name: 'Abzeichen entfernen' }).click();
	await page
		.getByRole('dialog', { name: 'Abzeichen entfernen?' })
		.getByRole('button', { name: 'Ja, entfernen' })
		.click();
	await expect(page.getByText('Bei einer Rätselrallye dabei')).toHaveCount(0);
});

test('Stammblatt: Hinweis bearbeiten und Vorschlag machen', async ({ page }) => {
	// An Lena statt Ben: Ben ist Katrins eigenes Kind (GL zugleich Elternteil),
	// dort gibt es keine GL-Vorschläge (siehe doppelrolle.e2e.ts).
	await alsLeitung(page);
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	await page.getByRole('radio', { name: /Kinder \(/ }).check();
	await zumStammblatt(page, 'Lena');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lena Berger');

	await aufklappen(page, 'Hinweis für die Leitung');
	await page.getByRole('button', { name: 'Hinweis bearbeiten' }).click();
	const dialog = page.getByRole('dialog');
	// Mehr als 200 Zeichen: Fehler am Feld, der Dialog bleibt offen.
	await dialog.getByRole('textbox').fill('x'.repeat(201));
	await expect(dialog.getByText('201 / 200')).toBeVisible();
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(dialog.getByText(/Höchstens 200 Zeichen/)).toBeVisible();
	await dialog.getByRole('textbox').fill('mag nicht vorne sitzen');
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByRole('status').getByText('Hinweis gespeichert.')).toBeVisible();
	await expect(page.locator('#hinweis .hinweis')).toHaveText('mag nicht vorne sitzen');

	await aufklappen(page, 'Notfallkarte');
	const notfall = page.locator('#notfall');
	await notfall.getByRole('button', { name: 'Vorschlag machen' }).click();
	const vorschlag = page.getByRole('dialog', { name: 'Allergie ändern' });
	await expect(
		vorschlag.getByText('Gilt sofort. Die Eltern bekommen den Vorschlag zum Bestätigen.')
	).toBeVisible();
	await waehle(vorschlag.getByLabel('Allergen', { exact: true }), 'Eier');
	await vorschlag.getByRole('button', { name: 'Vorschlag eintragen' }).click();
	await expect(page.getByText(/Allergie ergänzt: Eier/)).toBeVisible();
	// Gilt sofort: steht in der Notfallkarte, gelb markiert.
	await expect(notfall.getByRole('listitem').filter({ hasText: 'Eier' })).toContainText(
		'Vorschlag von Katrin'
	);

	await aufklappen(page, 'Erlaubnisse');
	await page.locator('#erlaubnisse').getByRole('button', { name: 'Vorschlag machen' }).click();
	const erlaubnis = page.getByRole('dialog', { name: 'Erlaubnis ändern' });
	await waehle(erlaubnis.getByLabel('Erlaubnis', { exact: true }), /^Mit dem Rad/);
	await erlaubnis.getByRole('radio', { name: 'Nein' }).check();
	await erlaubnis.getByRole('button', { name: 'Vorschlag eintragen' }).click();
	await expect(page.getByText('Mit dem Rad: nein')).toBeVisible();
});

test('Stammblatt am PC: Kinderliste und Sprungmarken', async ({ page }) => {
	test.skip(amHandy(page));
	await zuBen(page);
	const liste = page.getByRole('navigation', { name: 'Kinder der Gruppe Füchse' });
	await expect(liste).toBeVisible();
	await expect(liste.getByRole('link', { name: /^Ben/ })).toHaveAttribute('aria-current', 'page');
	await liste.getByRole('link', { name: 'Clara' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Clara Leitner');

	const marken = page.getByRole('navigation', { name: 'Sprungmarken' });
	await expect(marken.getByRole('link', { name: 'Abenteuer-Pass', exact: true })).toHaveAttribute(
		'href',
		'#pass'
	);
	// Abschnitte sind am PC offen, die Notfallkarte bleibt zu, bis man sie öffnet.
	await expect(page.getByText('Rad: nein')).toBeVisible();
	await expect(page.locator('#notfall')).not.toHaveAttribute('open');
	await marken.getByRole('link', { name: 'Notfallkarte', exact: true }).click();
	await expect(page.locator('#notfall')).toHaveAttribute('open');
	await expect(page.locator('#notfall').getByText('Gerlinde Leitner (Oma)')).toBeVisible();
});

test('Kind-Detail gibt es nur für Kinder der eigenen Gruppe', async ({ page }) => {
	await page.goto('/leitung/gruppe/k-ida');
	await expect(page.getByText('Dieses Kind gehört nicht zu deiner Gruppe.')).toBeVisible();
});

test('Abzeichen: an mehrere Kinder vergeben, erscheint im Abenteuer-Pass', async ({ page }) => {
	// Langer Ablauf über drei Seiten: unter Last mehr Zeit geben.
	test.slow();
	await page.goto('/leitung/gruppe#abzeichen');
	// Paket 7c: Kachel antippen, am Handy kommt das Abzeichen als Blatt von unten.
	await page.getByRole('button', { name: 'Rallye', exact: true }).click();
	await expect(page.getByRole('heading', { level: 2, name: 'Rallye' })).toBeVisible();
	// Lena hat es schon von früher, darf es aber noch einmal bekommen (User 23.12.).
	await expect(page.getByRole('checkbox', { name: /^Lena.*zuletzt 26\.09\.2026/ })).toBeEnabled();
	await page.getByRole('button', { name: 'Alle, die es noch nicht haben' }).click();
	await expect(page.getByRole('button', { name: 'An 6 Kinder vergeben' })).toBeVisible();

	if (amHandy(page)) await page.keyboard.press('Escape');
	await page.getByRole('button', { name: /^Herbst/ }).click();
	await expect(page.getByText('Laternen gebastelt', { exact: false }).first()).toBeVisible();
	await page.getByRole('checkbox', { name: /^Lena/ }).check();
	await page.getByRole('button', { name: 'An 1 Kind vergeben' }).click();
	await page
		.getByRole('dialog', { name: 'Abzeichen vergeben?' })
		.getByRole('button', { name: 'Ja, vergeben' })
		.click();
	await expect(page.getByRole('checkbox', { name: /^Lena/ })).toBeDisabled();
	if (amHandy(page)) await page.keyboard.press('Escape');

	await zurStartseite(page);
	await ueberMehr(page, 'Abenteuer-Pass');
	await expect(page.getByRole('region', { name: 'Lenas Abenteuer-Pass' })).toContainText('Herbst');
});

/** User 30.11.: Termine entstehen im Kalender über „Neuer Termin“. */
async function terminAnlegen(page: Page, titel: string, datum: string) {
	await page.goto('/kalender?neu');
	const dialog = page.getByRole('dialog', { name: 'Neuer Termin' });
	await dialog.getByText('Eigener Termin').click();
	await dialog.getByLabel('Titel').fill(titel);
	await dialog.getByLabel('Datum').fill(datum);
	await dialog.getByLabel('Beginn').fill('16:00');
	await dialog.getByLabel('Ort', { exact: true }).fill('Pfarrheim');
	await dialog.getByRole('button', { name: 'Termin speichern' }).click();
	await expect(dialog).toBeHidden();
}

/** Öffnet den Detail-Dialog eines Termins in der Kalenderliste. */
async function terminOeffnen(page: Page, titel: string) {
	await page.getByRole('main').getByRole('button', { name: titel, exact: true }).first().click();
	return page.getByRole('dialog', { name: titel });
}

test('Neuer Termin im Kalender: Vorlage, Prüfung, Abbrechen, Speichern', async ({ page }) => {
	// Der Kalender schaltet nicht selbst in die Leitung um wie die /leitung-Pfade.
	await direktAls(page, 'leitung', '/kalender');
	await page.getByRole('button', { name: 'Neuer Termin' }).click();
	const dialog = page.getByRole('dialog', { name: 'Neuer Termin' });
	// Die Vorlage „Gruppenstunde“ ist vorgewählt und füllt Zeit und Ort vor.
	await expect(dialog.getByRole('radio', { name: /Gruppenstunde/ })).toBeChecked();
	await expect(dialog.getByLabel('Titel')).toHaveValue('Gruppenstunde Füchse');
	await expect(dialog.getByLabel('Beginn')).toHaveValue('16:00');

	await dialog.getByText('Eigener Termin').click();
	await expect(dialog.getByLabel('Titel')).toHaveValue('');
	await dialog.getByRole('button', { name: 'Termin speichern' }).click();
	await expect(dialog.getByText('Bitte prüfe die markierten Felder.')).toBeVisible();
	await expect(dialog.getByLabel('Titel')).toBeFocused();

	await dialog.getByLabel('Titel').fill('Kekse backen');
	await dialog.getByRole('button', { name: 'Abbrechen' }).click();
	await expect(page.getByRole('main').getByText('Kekse backen')).toHaveCount(0);

	await terminAnlegen(page, 'Kekse backen', baldIso());
	await expect(page.getByRole('main').getByText('Kekse backen').first()).toBeVisible();
});

test('Termin-Details: nur selbst angelegte Termine lassen sich löschen, mit Rückfrage', async ({
	page
}) => {
	await direktAls(page, 'leitung', '/kalender');
	// Vorhandene Termine: Bearbeiten ja, Löschen nein (Rework P12b).
	const vorhanden = await terminOeffnen(page, 'Gruppenstunde Füchse');
	await expect(vorhanden.getByRole('button', { name: 'Bearbeiten' })).toBeVisible();
	await expect(vorhanden.getByRole('button', { name: 'Löschen' })).toHaveCount(0);
	await page.keyboard.press('Escape');

	await terminAnlegen(page, 'Kekse backen', baldIso());
	const detail = await terminOeffnen(page, 'Kekse backen');
	await detail.getByRole('button', { name: 'Löschen' }).click();
	await page
		.getByRole('dialog', { name: 'Termin löschen?' })
		.getByRole('button', { name: 'Ja, löschen' })
		.click();
	await expect(page.getByRole('main').getByText('Kekse backen')).toHaveCount(0);
});

test('Termin-Details: Absagen markiert den Termin im Kalender', async ({ page }) => {
	// Fix L5: selbst angelegter Termin in ein paar Tagen, bleibt damit „kommend“.
	await direktAls(page, 'leitung', '/kalender');
	await terminAnlegen(page, 'Laternenbasteln', baldIso());
	let detail = await terminOeffnen(page, 'Laternenbasteln');
	await detail.getByRole('button', { name: 'Absagen' }).click();
	await page
		.getByRole('dialog', { name: 'Termin absagen?' })
		.getByRole('button', { name: 'Ja, absagen' })
		.click();
	const eintrag = page.getByRole('listitem').filter({ hasText: 'Laternenbasteln' }).first();
	await expect(eintrag.getByText('Abgesagt')).toBeVisible();

	// Absage zurücknehmen, ebenfalls mit Rückfrage (die Familien bekommen eine Nachricht).
	detail = await terminOeffnen(page, 'Laternenbasteln');
	await detail.getByRole('button', { name: 'Absage zurücknehmen' }).click();
	await page
		.getByRole('dialog', { name: 'Absage zurücknehmen?' })
		.getByRole('button', { name: 'Ja, findet statt' })
		.click();
	await expect(eintrag.getByText('Abgesagt')).toHaveCount(0);
});

test('Termin-Details: Bearbeiten ändert den Termin, ohne seitliches Scrollen', async ({ page }) => {
	await direktAls(page, 'leitung', '/kalender');
	await terminAnlegen(page, 'Bastelstunde', baldIso());
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
		true
	);
	const detail = await terminOeffnen(page, 'Bastelstunde');
	await detail.getByRole('button', { name: 'Bearbeiten' }).click();
	const dialog = page.getByRole('dialog', { name: 'Termin bearbeiten' });
	await expect(dialog.getByLabel('Titel')).toHaveValue('Bastelstunde');
	await dialog.getByLabel('Beginn').fill('16:30');
	await dialog.getByLabel('Ort', { exact: true }).fill('Pfarrsaal');
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(dialog).toBeHidden();
	await expect(
		page.getByText('„Bastelstunde“ ist geändert. Die Familien werden benachrichtigt.')
	).toBeVisible();
	const eintrag = page.getByRole('listitem').filter({ hasText: 'Bastelstunde' }).first();
	await expect(eintrag).toContainText('16:30');
	await expect(eintrag).toContainText('Pfarrsaal');
});

test('Info an die Gruppe: nur an alle Eltern, erscheint bei der Familie', async ({ page }) => {
	// User 30.11.: Dialog im Leitungsraum, über den Schnellweg der Karte „Termine“.
	await page.goto('/leitung');
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('button', { name: 'Info an die Gruppe' })
		.click();
	const info = page.getByRole('dialog', { name: 'Info an die Gruppe' });
	await expect(info.getByLabel('An', { exact: true })).toContainText('Füchse');
	await expect(info.getByRole('checkbox')).toHaveCount(0);
	await info.getByLabel('Betreff').fill('Ausflug am Samstag');
	await info.getByLabel('Nachricht', { exact: true }).fill('Bitte Regenjacke mitnehmen.');
	await info.getByRole('button', { name: 'Info schicken' }).click();
	await page
		.getByRole('dialog', { name: 'Info schicken?' })
		.getByRole('button', { name: 'Jetzt schicken' })
		.click();
	await expect(info.getByRole('heading', { name: 'Ausflug am Samstag' })).toBeVisible();
	await info.getByRole('button', { name: 'Fertig' }).click();

	// Bei der Familie steht die neue Info unter „Bitte erledigen“, Antippen öffnet sie.
	await zurStartseite(page);
	// Seit Rework P6 ist sie zugleich die neueste Neuigkeit.
	await expect(page.getByRole('region', { name: 'Neuigkeiten' })).toContainText(
		'Ausflug am Samstag'
	);
	const aufgaben = await aufgabenOeffnen(page);
	await aufgaben
		.getByRole('link', { name: /Neue Info der Füchse lesen.*Ausflug am Samstag/ })
		.click();
	await expect(page.getByText('Bitte Regenjacke mitnehmen.')).toBeVisible();
});

test('Info zurückziehen: verschwindet bei der Familie', async ({ page }) => {
	await page.goto('/leitung?info');
	const info = page.getByRole('dialog', { name: 'Info an die Gruppe' });
	await info
		.getByRole('button', { name: 'Weitere Aktionen: Laternen für das Martinsfest' })
		.click();
	await page.getByRole('button', { name: 'Info zurückziehen' }).click();
	await page
		.getByRole('dialog', { name: 'Info zurückziehen?' })
		.getByRole('button', { name: 'Ja, zurückziehen' })
		.click();
	await expect(info.getByRole('heading', { name: 'Laternen für das Martinsfest' })).toHaveCount(0);
	await info.getByRole('button', { name: 'Fertig' }).click();

	await zurStartseite(page);
	await expect(page.getByRole('region', { name: 'Neuigkeiten' })).not.toContainText('Laternen');
	const aufgaben = await aufgabenOeffnen(page);
	await expect(aufgaben.getByRole('link', { name: /Neue Info der Füchse lesen/ })).toHaveCount(0);
});

test('PC: Hilfe ist auch in der Leitungsansicht ohne Seitenscrollen erreichbar', async ({
	page
}, info) => {
	test.skip(info.project.name === 'handy', 'Seitenleiste gibt es nur am PC');
	await page.setViewportSize({ width: 1280, height: 640 });
	await page.goto('/leitung');
	// Seit Rework P4 im Profilmenü rechts oben, das Dropdown passt ins Fenster.
	await profilMenueOeffnen(page);
	const hilfe = profilPunkt(page, 'Hilfe & Kinderschutz');
	await expect(hilfe).toBeInViewport();
	expect(await page.evaluate(() => window.scrollY)).toBe(0);
	await hilfe.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hilfe & Kinderschutz');
});

test('Anmeldungen: Liste passt zur Aktion, Küche zeigt Namen erst auf Nachfrage', async ({
	page
}) => {
	await page.goto('/leitung/aktionen');
	// Leitstand (5.12.): Der Herbstausflug steht im Archiv, die Küche ist ein eigener Reiter.
	// Am Handy klappt die Liste der Aktionen erst über ihren Knopf auf.
	const aktionenAuf = async () => {
		const knopf = page.getByRole('button', { name: /^Aktion / });
		if ((page.viewportSize()?.width ?? 1280) >= 960) return;
		// Bis die Seite fertig geladen ist, kann der erste Klick verpuffen.
		await expect(async () => {
			if ((await knopf.getAttribute('aria-expanded')) !== 'true') await knopf.click();
			await expect(knopf).toHaveAttribute('aria-expanded', 'true', { timeout: 1000 });
		}).toPass();
	};
	await aktionenAuf();
	await page.getByRole('radio', { name: /^Archiv · / }).check();
	await page.getByRole('button', { name: /Herbstausflug Tierpark/ }).click();
	await expect(page.getByRole('heading', { name: 'Anmeldeliste (18)' })).toBeVisible();
	await page.getByRole('radio', { name: 'Küche', exact: true }).check();
	const tabelle = page.getByRole('table');
	await expect(tabelle).toContainText('Gluten');
	await expect(tabelle.getByRole('columnheader', { name: 'Namen' })).toHaveCount(0);

	// Namen im Dialog mit Suche und Allergen-Filter (User 5.12.), nie in der Tabelle.
	await page.getByRole('button', { name: 'Namen für die Küche zeigen' }).click();
	const namen = page.getByRole('dialog', { name: 'Namen für die Küche' });
	await expect(namen.getByRole('listitem').filter({ hasText: 'Gluten' })).toContainText('Ben');
	await namen.getByRole('button', { name: 'Fertig' }).click();
	await expect(namen).toHaveCount(0);
	await expect(tabelle.getByRole('columnheader', { name: 'Namen' })).toHaveCount(0);

	// Rework P10: Klick auf eine Zeile öffnet die Personendetails, nie mit den
	// Allergien selbst (höchstens die Marke „Allergie hinterlegt“, Nachtrag 13.11.).
	await page.getByRole('radio', { name: /^Anmeldeliste · / }).check();
	await page.getByRole('button', { name: /^Lena/ }).click();
	const details = page.getByRole('dialog');
	await expect(details.getByRole('heading', { name: /^Lena \S+/ })).toBeVisible();
	await expect(details).toContainText('Ernährung');
	await expect(details).not.toContainText('Gluten');
	await details.getByRole('button', { name: 'Schließen' }).click();
	await expect(details).toHaveCount(0);

	await aktionenAuf();
	await page.getByRole('radio', { name: /^Kommend · / }).check();
	await page.getByRole('button', { name: /Jungscharlager 2027/ }).click();
	await expect(page.getByRole('heading', { name: 'Anmeldeliste (23)' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Als PDF exportieren' })).toBeDisabled();
	// Beim Wechsel der Aktion sind die Namen der Küche wieder verborgen.
	await page.getByRole('radio', { name: 'Küche', exact: true }).check();
	await expect(tabelle.getByRole('columnheader', { name: 'Namen' })).toHaveCount(0);
});

const bereichsKarte = (page: Page, name: RegExp) =>
	page.getByRole('region', { name: 'Deine Bereiche' }).getByRole('link', { name }).first();

test('Admin sieht alle Gruppen und Kinder fremder Gruppen', async ({ page }) => {
	await alsAnsicht(page, /^Admin/);
	await bereichsKarte(page, /^Gruppen/).click();
	await page.getByRole('radio', { name: 'Wichtel', exact: true }).check();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe Wichtel');

	// Abzeichen folgt der oberen Gruppen-Auswahl statt einem eigenen Schalter (F1).
	await page.getByRole('radio', { name: 'Abzeichen', exact: true }).check();
	// Am Handy erst ein Abzeichen antippen, dann stehen die Kinder im Blatt.
	if (amHandy(page)) await page.getByRole('button', { name: 'Rallye', exact: true }).click();
	await expect(page.getByRole('checkbox', { name: /^Ida/ })).toBeVisible();
	await expect(page.getByRole('checkbox', { name: /^Lena/ })).toHaveCount(0);
	if (amHandy(page)) await page.keyboard.press('Escape');

	// Paket 5b Task 1: Noah (ohne Eltern-Konto) ist jetzt auch Wichtel, 5 → 6 Kinder.
	await page.getByRole('radio', { name: /Kinder \(6\)/ }).check();
	await zumStammblatt(page, 'Ida');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ida Gruber');
});

test('Jungschar-Verantwortliche sehen alle Gruppen, Leiter*in nur die eigene', async ({ page }) => {
	await alsAnsicht(page, /Theresa/);
	await bereichsKarte(page, /^Gruppen/).click();
	await expect(page.getByRole('radiogroup', { name: 'Gruppe', exact: true })).toBeVisible();

	await alsLeitung(page);
	await bereichsKarte(page, /^Gruppe Füchse/).click();
	await expect(page.getByRole('radiogroup', { name: 'Gruppe', exact: true })).toHaveCount(0);
});

/* Paket 3: Gruppe verwalten (Aufnehmen, Wechsel, Stammblatt-Menü, Nicht zugeordnet). */

async function zuFuechsen(page: Page, teil?: RegExp) {
	await alsLeitung(page);
	await bereichsKarte(page, /^Gruppe Füchse/).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe Füchse');
	if (teil) await page.getByRole('radio', { name: teil }).check();
}

async function stammblattMenue(page: Page, vorname: string, eintrag: string) {
	await page.getByRole('radio', { name: /^Kinder \(/ }).check();
	await zumStammblatt(page, vorname);
	await page.getByRole('button', { name: `Weitere Aktionen: ${vorname}` }).click();
	await page.getByRole('button', { name: eintrag }).click();
}

test('Aufnehmen: wartende Anmeldung bestätigen, überfälligen Wechsel annehmen', async ({
	page
}) => {
	await zuFuechsen(page, /^Aufnehmen \(2\)/);

	const mia = page.getByRole('listitem').filter({ hasText: 'Mia Hofer' });
	await expect(mia).toContainText('angemeldet von Karin Hofer am 10.10.2026');
	// Follow-up D: der Name steckt im zugänglichen Namen des Knopfs.
	await mia.getByRole('button', { name: 'Aufnehmen Mia Hofer', exact: true }).click();
	await expect(page.getByText('Mia ist jetzt in der Gruppe.')).toBeVisible();
	// Paket 7d: ein Stapel „Wartet auf euch“; Ida wartet noch, der Fokus bleibt dort.
	await expect(page.getByRole('heading', { name: 'Wartet auf euch' })).toBeFocused();

	// Eingehend nur Vorname, Initial und Alter, nie der volle Name.
	const ida = page.getByRole('listitem').filter({ hasText: 'Ida G.' });
	await expect(ida.getByText('seit über 2 Wochen offen')).toBeVisible();
	await expect(page.getByText('Ida Gruber')).toHaveCount(0);
	await ida.getByRole('button', { name: 'Annehmen Ida G.', exact: true }).click();
	await expect(page.getByText('Ida ist jetzt in der Gruppe.')).toBeVisible();
	// Jetzt wartet niemand mehr: Fokus fällt auf „Neue Kinder holen“.
	await expect(page.getByText('Alles erledigt – gerade wartet niemand auf euch.')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Neue Kinder holen' })).toBeFocused();
	await expect(page.getByRole('radio', { name: 'Aufnehmen', exact: true })).toBeChecked();

	await page.getByRole('radio', { name: /^Kinder \(/ }).check();
	await expect(kindZeile(page, 'Mia')).toBeVisible();
	await expect(kindZeile(page, 'Ida')).toBeVisible();
});

test('Aufnehmen: Anmeldung ablehnen (Dialog) setzt den Fokus nach dem Schließen', async ({
	page
}) => {
	await zuFuechsen(page, /^Aufnehmen \(2\)/);
	const mia = page.getByRole('listitem').filter({ hasText: 'Mia Hofer' });
	await mia.getByRole('button', { name: 'Ablehnen Mia Hofer', exact: true }).click();
	await page
		.getByRole('dialog', { name: 'Anmeldung von Mia ablehnen?' })
		.getByRole('button', { name: 'Ablehnen' })
		.click();
	await expect(page.getByText('Anmeldung abgelehnt.')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Wartet auf euch' })).toBeFocused();
});

test('Aufnehmen: Kind anlegen zeigt den Einladungs-Link', async ({ page }) => {
	await zuFuechsen(page, /^Kinder \(/);
	await page.getByRole('button', { name: 'Kind anlegen' }).click();
	const dialog = page.getByRole('dialog', { name: 'Kind anlegen' });
	// Ohne Namen bleibt der Dialog offen.
	await dialog.getByRole('button', { name: 'Anlegen' }).click();
	await expect(dialog.getByText('Bitte gib den Vornamen ein.')).toBeVisible();
	await dialog.getByLabel('Vorname').fill('Tom');
	await dialog.getByLabel('Nachname').fill('Test');
	await dialog.getByRole('button', { name: 'Anlegen' }).click();

	// Follow-up E: im Teil „Kinder“ (direkt unter der Seiten-h1) ist das ein h2, kein h3.
	await expect(page.getByRole('heading', { level: 2, name: 'Tom ist angelegt' })).toBeVisible();
	await expect(page.getByRole('textbox', { name: 'Einladungs-Link für die Eltern' })).toHaveValue(
		/\/einladung\/FUE-[A-Z0-9]{4}$/
	);
	await expect(page.getByText(/Gültig bis \d{2}\.\d{2}\.\d{4}/)).toBeVisible();
	await expect(kindZeile(page, 'Tom')).toBeVisible();
});

test('Aufnehmen: Gruppen-Code erstellen, neuer Code nur nach Rückfrage', async ({ page }) => {
	await zuFuechsen(page, /^Aufnehmen/);
	await page.getByRole('button', { name: 'Code erstellen' }).click();
	const code = page.getByText(/^FUE-[A-Z0-9]{4}$/);
	await expect(code).toBeVisible();
	const alt = (await code.textContent()) ?? '';

	await page.getByRole('button', { name: 'Neuen Code erstellen' }).click();
	const rueckfrage = page.getByRole('dialog', { name: 'Neuen Code erstellen?' });
	await expect(rueckfrage.getByText('Der alte Code gilt dann nicht mehr.')).toBeVisible();
	await rueckfrage.getByRole('button', { name: 'Neuen Code erstellen' }).click();
	await expect(code).not.toHaveText(alt);
	await expect(code).toBeVisible();
});

test('Kinder-Liste: „Allergie hinterlegt“ nur mit gültiger Einwilligung (Paket 4, Follow-up A)', async ({
	page
}) => {
	await zuFuechsen(page, /^Kinder \(/);
	// Jonas hat keine Einwilligung in Gesundheitsdaten: keine Marke, auch ohne Allergene auf der Karte.
	await expect(kindZeile(page, 'Jonas')).not.toContainText('Allergie');
	// Ben hat gültige Einwilligung und echte Allergene: die Marke bleibt (nur „Allergie“, Prüfliste K8).
	await expect(kindZeile(page, 'Ben')).toContainText('Allergie');
});

test('Stammblatt: Wechsel vorschlagen, die neue Gruppe sieht ihn eingehend', async ({ page }) => {
	await zuFuechsen(page);
	await stammblattMenue(page, 'Felix', 'In andere Gruppe wechseln…');
	const dialog = page.getByRole('dialog', { name: 'Felix in andere Gruppe wechseln' });
	// Follow-up C: Wortlaut nennt auch das Nachnamen-Initial.
	await expect(dialog).toContainText(
		'Bis dahin sieht sie nur Vorname, Nachnamen-Initial und Alter.'
	);
	await dialog.getByRole('radio', { name: /Adler/ }).check();
	await dialog.getByRole('button', { name: 'Wechsel vorschlagen' }).click();
	await expect(
		page.getByText('Wechsel vorgeschlagen. Die Leitung der Gruppe Adler nimmt an.')
	).toBeVisible();
	await expect(page.getByText('Wechsel zu Adler vorgeschlagen')).toBeVisible();

	// Ohne Neuladen zum Admin, damit der Vorschlag im Demo-Zustand bleibt.
	await kontoWechseln(page, /^Admin/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await bereichsKarte(page, /^Gruppen/).click();
	await page.getByRole('radio', { name: 'Adler', exact: true }).check();
	await page.getByRole('radio', { name: /^Aufnehmen/ }).check();
	const felix = page.getByRole('listitem').filter({ hasText: 'Felix M.' });
	await expect(felix).toContainText('von Gruppe Füchse, vorgeschlagen von Katrin');
	await expect(page.getByText('Felix Moser')).toHaveCount(0);
});

test('Stammblatt: „Nicht mehr dabei“ sperrt das Kind für die Gruppe', async ({ page }) => {
	await zuFuechsen(page);
	await stammblattMenue(page, 'Clara', 'Nicht mehr dabei melden');
	const dialog = page.getByRole('dialog', { name: 'Clara nicht mehr dabei?' });
	await expect(dialog).toContainText('Gelöscht wird erst nach ihrer Bestätigung.');
	await dialog.getByRole('button', { name: 'Nicht mehr dabei melden' }).click();

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe Füchse');
	await expect(page.getByRole('radio', { name: /^Kinder \(/ })).toBeChecked();
	await expect(kindZeile(page, 'Clara')).toHaveCount(0);
});

test('Stammblatt: „Nicht mehr dabei“ bei mehreren Gruppen nimmt nur diese Gruppe (Extra A)', async ({
	page
}) => {
	// Jonas ist bei den Füchsen und bei den Minis (Sondergruppe).
	await zuFuechsen(page);
	await stammblattMenue(page, 'Jonas', 'Nicht mehr dabei melden');
	const dialog = page.getByRole('dialog', { name: 'Jonas nicht mehr dabei?' });
	await expect(dialog).toContainText('Jonas ist auch bei Minis. Nur aus der Gruppe Füchse nehmen?');
	await expect(dialog).not.toContainText('Gelöscht wird erst nach ihrer Bestätigung.');
	await dialog.getByRole('button', { name: 'Nicht mehr dabei melden' }).click();

	// Jonas ist weiterhin aktiv (nur aus der Gruppe Füchse genommen), nicht gesperrt.
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe Füchse');
	await expect(page.getByRole('radio', { name: /^Kinder \(/ })).toBeChecked();
	await expect(kindZeile(page, 'Jonas')).toHaveCount(0);
});

test('Admin: aus der Gruppe nehmen, danach unter „Nicht zugeordnet“', async ({ page }) => {
	await alsAnsicht(page, /^Admin/);
	await bereichsKarte(page, /^Gruppen/).click();
	// Paul (Paket 5b Task 4, Startdaten) ist schon ohne Gruppe.
	await expect(page.getByRole('radio', { name: 'Nicht zugeordnet (1)' })).toHaveCount(1);
	await page.getByRole('radio', { name: 'Wichtel', exact: true }).check();
	await stammblattMenue(page, 'Jakob', 'Aus der Gruppe nehmen');
	const dialog = page.getByRole('dialog', { name: /Jakob aus der Gruppe Wichtel nehmen/ });
	await expect(dialog).toContainText('Jakob ist dann in keiner Gruppe mehr');
	await dialog.getByRole('button', { name: 'Aus der Gruppe nehmen' }).click();

	await page.getByRole('radio', { name: 'Nicht zugeordnet (2)' }).check();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nicht zugeordnet');
	await expect(
		page.getByText('Diese Kinder sind in keiner Gruppe. Gelöscht wird nichts automatisch.')
	).toBeVisible();
	await expect(page.getByRole('main').getByRole('link', { name: /^Jakob/ })).toBeVisible();
	// Seit wann ohne Gruppe (Paket 5b Task 7); Jakobs Datum hängt vom Stichtag ab.
	await expect(page.getByRole('main').getByRole('link', { name: /^Paul/ })).toContainText(
		'ohne Gruppe seit 15.06.2026'
	);
	await expect(page.getByRole('main').getByRole('link', { name: /^Jakob/ })).toContainText(
		'ohne Gruppe seit'
	);
	// Keine Gruppe: kein Teil-Umschalter, keine Anwesenheit, kein Bearbeiten.
	await expect(page.getByRole('radiogroup', { name: 'Teil der Gruppe' })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Gruppe bearbeiten' })).toHaveCount(0);
});

test('Admin: Kind aus „Nicht zugeordnet“ einer Gruppe zuordnen, Liste danach leer (Follow-up A)', async ({
	page
}) => {
	await alsAnsicht(page, /^Admin/);
	await bereichsKarte(page, /^Gruppen/).click();
	await page.getByRole('radio', { name: 'Wichtel', exact: true }).check();
	await stammblattMenue(page, 'Jakob', 'Aus der Gruppe nehmen');
	await page
		.getByRole('dialog', { name: /Jakob aus der Gruppe Wichtel nehmen/ })
		.getByRole('button', { name: 'Aus der Gruppe nehmen' })
		.click();

	// Paul (Paket 5b Task 4, Startdaten) ist schon ohne Gruppe, dazu jetzt Jakob:
	// „Einer Gruppe zuordnen…“ gibt es jetzt zweimal, auf Jakobs Zeile eingrenzen.
	await page.getByRole('radio', { name: 'Nicht zugeordnet (2)' }).check();
	await page
		.getByRole('listitem')
		.filter({ hasText: 'Jakob' })
		.getByRole('button', { name: 'Einer Gruppe zuordnen…' })
		.click();
	const dialog = page.getByRole('dialog', { name: 'Jakob einer Gruppe zuordnen' });
	await dialog.getByRole('radio', { name: /Wichtel/ }).check();
	await dialog.getByRole('button', { name: 'Zuordnen' }).click();
	await expect(page.getByText('Jakob ist jetzt in der Gruppe Wichtel.')).toBeVisible();

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe Wichtel');
	await expect(page.getByRole('radio', { name: /^Kinder \(/ })).toBeChecked();
	await expect(kindZeile(page, 'Jakob')).toBeVisible();
	// Paul bleibt übrig: genau ein „Nicht zugeordnet“-Radio, jetzt (1).
	await expect(page.getByRole('radio', { name: 'Nicht zugeordnet (1)' })).toHaveCount(1);
});

test('Gruppe bearbeiten: neuer Name in Kopf und Kalender', async ({ page }) => {
	await zuFuechsen(page);
	await page.getByRole('button', { name: 'Gruppe bearbeiten' }).click();
	const dialog = page.getByRole('dialog', { name: 'Gruppe bearbeiten' });
	await dialog.getByLabel('Name').fill('');
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(dialog.getByText('Bitte gib einen Namen ein.')).toBeVisible();
	await dialog.getByLabel('Name').fill('Rote Füchse');
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe Rote Füchse');

	await hauptnavigation(page).getByRole('link', { name: 'Kalender' }).click();
	// Die Marke an einem Termin, nicht nur Filter-Chip oder Legende.
	await expect(
		page.locator('li.zeile .marke').filter({ hasText: 'Gruppe Rote Füchse' }).first()
	).toBeVisible();
});

test('Bitte erledigen: Anmeldung und Wechsel-Anfrage, Klick führt zu Aufnehmen', async ({
	page
}) => {
	await alsLeitung(page);
	const erledigen = page.getByRole('region', { name: /Bitte erledigen/ });
	await expect(
		erledigen.getByRole('link', { name: '1 Anmeldung wartet auf Bestätigung' })
	).toBeVisible();
	const wechselLink = erledigen.getByRole('link', { name: '1 Wechsel-Anfrage zu beantworten' });
	await expect(wechselLink).toBeVisible();
	await wechselLink.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe Füchse');
	await expect(page.getByRole('radio', { name: /^Aufnehmen/ })).toBeChecked();
});

test('Jahreswechsel: Reiter erscheint, weil Felix zu alt ist; er passt zu Gruppe Adler', async ({
	page
}) => {
	// User 5.12. (Weg 2): Reiter auch außerhalb Sep/Okt, sobald ein Kind zu alt ist.
	await zuFuechsen(page, /^Jahreswechsel \(1\)/);
	await expect(page.getByRole('heading', { name: 'Neues Jungscharjahr' })).toBeVisible();

	const felix = page.getByRole('listitem').filter({ hasText: 'Felix Moser' });
	await expect(felix).toContainText('passt zu Gruppe Adler');
	await expect(felix.getByRole('link', { name: /^Macht nicht weiter\?/ })).toBeVisible();

	await felix.getByRole('button', { name: /^Wechsel vorschlagen/ }).click();
	await expect(
		page.getByText('Wechsel vorgeschlagen. Die Leitung der Gruppe Adler nimmt an.')
	).toBeVisible();
	await expect(felix).toContainText('Wechsel zu Adler vorgeschlagen');
});

test('Stammblatt: Rücklink „← Gruppe Wichtel“ führt zur Gruppe des Kindes (B1 §6)', async ({
	page
}) => {
	await alsAnsicht(page, /^Admin/);
	await bereichsKarte(page, /^Gruppen/).click();
	await page.getByRole('radio', { name: 'Wichtel', exact: true }).check();
	await page.getByRole('radio', { name: /Kinder \(/ }).check();
	await zumStammblatt(page, 'Ida');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Ida /);
	// Keine Überzeile mehr, kein zweiter Rücklink zum Leitungsraum.
	await expect(page.getByRole('link', { name: 'Zurück zum Leitungsraum' })).toHaveCount(0);
	await page.getByRole('link', { name: 'Zurück zur Gruppe Wichtel' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe Wichtel');
	await expect(page.getByRole('radio', { name: /Kinder \(/ })).toBeChecked();
});

test('F1 (#146): Leitungsraum zählt im Minis-Plan so viel wie „Bitte erledigen“', async ({
	page
}) => {
	// Fester Stichtag wie minis-dialoge: Vertretungen und „Wer war da?“ sind offen.
	await page.clock.setFixedTime(new Date(2026, 10, 22, 7, 0));
	await direktAls(page, 'minis', '/leitung/minis');
	const kopf = await page.getByRole('heading', { name: /Bitte erledigen/ }).innerText();
	const seite = Number(/\d+/.exec(kopf)?.[0]);
	await page.goto('/leitung');
	await expect(page.getByRole('link', { name: /Wer war da\? 2 Gottesdienste/ })).toBeVisible();
	// Die Zeilen von „Bitte erledigen“ zum Minis-Plan (ohne die Bereichskarte).
	const zeilen = page
		.getByRole('main')
		.locator('a[href="/leitung/minis"]')
		.filter({ hasNotText: 'Minis-Dienstplan' });
	let summe = 0;
	for (const z of await zeilen.allInnerTexts()) summe += Number(/: \D*(\d+)/.exec(z)?.[1] ?? 0);
	expect(summe).toBe(seite);
	// Entscheidung 28.11.: Die große Zahl zählt Sachen, die Bereichskarte dieselbe Zahl.
	const karte = page.getByRole('region', { name: 'Bitte erledigen' });
	await expect(karte.locator('.zahl')).toHaveText(String(seite));
	await expect(
		page.getByRole('region', { name: 'Deine Bereiche' }).getByText(`${seite} zu erledigen`)
	).toBeVisible();
});
