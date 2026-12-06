import type { Page } from '@playwright/test';
import {
	alsLeitung,
	expect,
	kontoWechseln,
	test,
	ueberMehr,
	zurStartseite,
	zumStammblatt
} from '../lib/e2e-hilfen';

/*
 * Paket 4 „Mein Kind“: Eltern, Jugendliche und Mitglieder pflegen ihr
 * Stammblatt selbst. Zustand bleibt nur ohne Neuladen erhalten, darum wird
 * zwischen den Konten über den Schalter gewechselt und in der App navigiert.
 * Sophie gehört zur Familie Mayr (nicht Berger): „Nur Zustimmungen“ prüft
 * der Komponententest der Seite.
 */

async function aufklappen(page: Page, titel: string) {
	const abschnitt = page
		.locator('.abschnitt')
		.filter({ has: page.getByText(titel, { exact: true }) });
	await expect(abschnitt).toBeVisible();
	const zu = await abschnitt.evaluate((el) => el instanceof HTMLDetailsElement && !el.open);
	if (zu) await abschnitt.locator('summary').click();
}

async function zuMeinemKind(page: Page, vorname: string) {
	await ueberMehr(page, 'Meine Kinder');
	await page
		.getByRole('main')
		.getByRole('link', { name: new RegExp(`^${vorname} Berger`) })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${vorname} Berger`);
}

/** Als Katrin (Leitung Füchse) zum Teil „Aufnehmen“ der Gruppe, ohne Neuladen. */
async function alsKatrinZumAufnehmen(page: Page) {
	await kontoWechseln(page, /Katrin/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	await page.getByRole('radio', { name: /^Aufnehmen/ }).check();
}

/** Als Katrin (Leitung Füchse) zum Stammblatt eines Kindes, ohne Neuladen. */
async function alsKatrinZu(page: Page, vorname: string) {
	await kontoWechseln(page, /Katrin/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	await page.getByRole('radio', { name: /Kinder \(/ }).check();
	await zumStammblatt(page, vorname);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${vorname} Berger`);
}

test('Meine Kinder: Jonas ohne Notfallkarte, einwilligen und Kontakt eintragen', async ({
	page
}) => {
	await page.goto('/');
	await ueberMehr(page, 'Meine Kinder');
	// Ausweis je Kind (6.12.): der fehlende Stempel ist ein roter Link zur Notfallkarte.
	const lena = page.getByRole('article', { name: 'Lena Berger' });
	const jonas = page.getByRole('article', { name: 'Jonas Berger' });
	await expect(lena).toBeVisible();
	await expect(jonas.getByRole('link', { name: 'Notfallkarte ausfüllen' })).toBeVisible();
	await expect(lena.getByRole('link', { name: 'Notfallkarte ausfüllen' })).toHaveCount(0);

	await jonas.getByRole('link', { name: 'Jonas Berger' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jonas Berger');
	await aufklappen(page, 'Notfallkarte');
	const notfall = page.locator('#notfall');
	await expect(notfall.getByText('Nicht ausgefüllt', { exact: true })).toBeVisible();

	await notfall.getByRole('button', { name: 'Einwilligen und ausfüllen' }).click();
	await page
		.getByRole('dialog', { name: 'Gesundheitsdaten freigeben?' })
		.getByRole('button', { name: 'Einwilligen' })
		.click();
	const formular = page.getByRole('dialog', { name: 'Notfallkarte von Jonas' });
	const kontakt2 = formular.getByRole('group', { name: /Kontakt 2/ });
	await kontakt2.getByLabel('Name').fill('Franz Berger');
	await kontakt2.getByLabel('Beziehung').fill('Opa');
	await kontakt2.getByLabel('Telefon').fill('0000 000 00 99');
	await formular.getByRole('checkbox', { name: 'Sesam' }).check();
	await formular.getByRole('button', { name: 'Speichern' }).click();

	await expect(page.getByRole('status').getByText('Notfallkarte gespeichert.')).toBeVisible();
	await expect(notfall.getByText('Franz Berger (Opa)')).toBeVisible();
	// Nur die Anzeige (dl), nicht das geschlossene Formular im selben Abschnitt.
	await expect(notfall.locator('dl').getByText('Sesam', { exact: true })).toBeVisible();
	await expect(notfall.getByText('Nicht ausgefüllt', { exact: true })).toHaveCount(0);
});

test('Elternteil ändert „Rad“, die Leitung sieht den neuen Wert', async ({ page }) => {
	await page.goto('/');
	await zuMeinemKind(page, 'Lena');
	await aufklappen(page, 'Erlaubnisse');
	await page.getByRole('button', { name: 'Erlaubnisse bearbeiten' }).click();
	const dialog = page.getByRole('dialog', { name: 'Erlaubnisse für Lena' });
	await dialog
		.getByRole('radiogroup', { name: 'Mit dem Rad' })
		.getByRole('radio', { name: 'Nein' })
		.check();
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByRole('status').getByText('Erlaubnisse gespeichert.')).toBeVisible();
	await expect(page.locator('#erlaubnisse').getByText('Rad: nein')).toBeAttached();

	await alsKatrinZu(page, 'Lena');
	await aufklappen(page, 'Erlaubnisse');
	await expect(page.getByText('Rad: nein')).toBeVisible();
});

test('Vorschlag der Leitung: „Stimmt nicht“ stellt den alten Wert wieder her', async ({ page }) => {
	await alsLeitung(page);
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	await page.getByRole('radio', { name: /Kinder \(/ }).check();
	await zumStammblatt(page, 'Lena');
	await aufklappen(page, 'Notfallkarte');
	await page.locator('#notfall').getByRole('button', { name: 'Vorschlag machen' }).click();
	const vorschlag = page.getByRole('dialog', { name: 'Allergie ändern' });
	await vorschlag.getByLabel('Allergen', { exact: true }).selectOption({ label: 'Eier' });
	await vorschlag.getByRole('button', { name: 'Vorschlag eintragen' }).click();
	await expect(page.locator('#notfall').getByText('Eier', { exact: true })).toBeVisible();

	// Zurück zum Elternteil ohne Neuladen, damit der Vorschlag bleibt.
	await zurStartseite(page);
	await zuMeinemKind(page, 'Lena');
	const eintrag = page.getByRole('listitem').filter({ hasText: 'Allergie ergänzt: Eier' });
	await expect(eintrag).toContainText('vorgeschlagen von Katrin');
	await eintrag.getByRole('button', { name: 'Stimmt nicht' }).click();
	const rueckfrage = page.getByRole('dialog', { name: 'Vorschlag ablehnen?' });
	await expect(rueckfrage).toContainText('Der alte Wert wird wiederhergestellt.');
	await rueckfrage.getByRole('button', { name: 'Ablehnen' }).click();

	await expect(page.getByText('Allergie ergänzt: Eier')).toHaveCount(0);
	await aufklappen(page, 'Notfallkarte');
	const allergien = page.locator('#notfall dl');
	await expect(allergien.getByText('Eier', { exact: true })).toHaveCount(0);
	await expect(allergien.getByText('Schalenfrüchte (Nüsse)')).toBeVisible();
});

test('Gesundheitsdaten widerrufen: Text mit Aktion und Datum, die Leitung sieht die Marke', async ({
	page
}) => {
	await page.goto('/');
	await zuMeinemKind(page, 'Lena');
	await aufklappen(page, 'Einwilligungen und Rechte');
	await page.getByRole('button', { name: 'Gesundheitsdaten widerrufen' }).click();
	const dialog = page.getByRole('dialog', { name: 'Gesundheitsdaten widerrufen?' });
	await expect(dialog).toContainText(
		/Die Notfallkarte bleibt bis Ende von Sternsinger-Probe \(\d{2}\.\d{2}\.\d{4}\)/
	);
	await expect(dialog).toContainText(
		'für die Lagerleitung sichtbar, damit Lena sicher versorgt ist.'
	);
	await dialog.getByRole('button', { name: 'Widerrufen' }).click();
	await expect(
		page.getByText(/Die Notfallkarte bleibt bis \d{2}\.\d{2}\.\d{4} sichtbar/).first()
	).toBeVisible();

	await alsKatrinZu(page, 'Lena');
	await expect(page.getByText(/✎ Widerruf läuft bis \d{2}\.\d{2}\.\d{4}/)).toBeVisible();
});

test('Mitglied ab 18: „Meine Daten“ zeigt Elias', async ({ page }) => {
	await page.goto('/');
	await kontoWechseln(page, /Mitglied ab 18/);
	await ueberMehr(page, 'Meine Daten');
	await expect(page.getByText(/Elias Pichler/).first()).toBeVisible();
	await aufklappen(page, 'Erlaubnisse');
	await expect(page.getByRole('button', { name: 'Erlaubnisse bearbeiten' })).toBeVisible();
});

// Rework P4: Die Familienkarte ist von /einstellungen auf /profil umgezogen.
test('Profil: die Familienkarte führt zum Stammblatt des Kindes', async ({ page }) => {
	await page.goto('/profil');
	await page
		.getByRole('region', { name: 'Familie' })
		.getByRole('link', { name: /Jonas · / })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jonas Berger');
});

test('Fremdes Kind: „gehört nicht zu deinem Konto“', async ({ page }) => {
	await page.goto('/mehr/kinder/k-ben');
	await expect(page.getByText('Dieses Kind gehört nicht zu deinem Konto.')).toBeVisible();
});

test('Kind hinzufügen mit Gruppen-Code: Eltern melden an, die Leitung sieht die Anmeldung in „Aufnehmen“', async ({
	page
}) => {
	await page.goto('/');
	await alsKatrinZumAufnehmen(page);
	await page.getByRole('button', { name: 'Code erzeugen' }).click();
	const code = (await page.getByText(/^FUE-[A-Z0-9]{4}$/).textContent())!;

	await zurStartseite(page);
	await ueberMehr(page, 'Meine Kinder');
	await page.getByRole('button', { name: 'Kind hinzufügen' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kind hinzufügen');
	await page.getByLabel('Code oder Einladung').fill(code);
	await page.getByRole('button', { name: 'Weiter' }).click();

	await page.getByLabel('Vorname').fill('Paul');
	await page.getByLabel('Nachname').fill('Steiner');
	await page.getByRole('button', { name: 'Anmeldung abschicken' }).click();
	await expect(
		page.getByText('Die Leitung der Gruppe Füchse bestätigt die Anmeldung.')
	).toBeVisible();
	await expect(page.getByText('Bis dahin sieht niemand außer dir die Daten.')).toBeVisible();

	await alsKatrinZumAufnehmen(page);
	await expect(page.getByRole('listitem').filter({ hasText: 'Paul Steiner' })).toBeVisible();
});

test('Kind hinzufügen mit Einladung: Kind anlegen, Code einlösen, Kind steht in „Meine Kinder“', async ({
	page
}) => {
	await page.goto('/');
	await kontoWechseln(page, /Katrin/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /^Gruppe Füchse/ })
		.click();
	await page.getByRole('radio', { name: /^Kinder \(/ }).check();
	await page.getByRole('button', { name: 'Kind anlegen' }).click();
	const dialog = page.getByRole('dialog', { name: 'Kind anlegen' });
	await dialog.getByLabel('Vorname').fill('Nina');
	await dialog.getByLabel('Nachname').fill('Keller');
	await dialog.getByRole('button', { name: 'Anlegen' }).click();
	// Der ganze Link wird eingefügt (Paste), nicht nur der Code am Ende.
	const link = await page
		.getByRole('textbox', { name: 'Einladungs-Link für die Eltern' })
		.inputValue();

	await zurStartseite(page);
	await ueberMehr(page, 'Meine Kinder');
	await page.getByRole('button', { name: 'Kind hinzufügen' }).click();
	await page.getByLabel('Code oder Einladung').fill(link);
	await page.getByRole('button', { name: 'Weiter' }).click();

	await expect(page.getByText('Nina ist jetzt mit deinem Konto verbunden.')).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nina Keller');

	await page.getByRole('link', { name: 'Alle Kinder', exact: true }).click();
	await expect(page.getByRole('link', { name: /^Nina Keller/ })).toBeVisible();
});

test('Kind hinzufügen: ungültiger Code zeigt den Fehler am Feld', async ({ page }) => {
	await page.goto('/');
	await ueberMehr(page, 'Meine Kinder');
	await page.getByRole('button', { name: 'Kind hinzufügen' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kind hinzufügen');
	await page.getByLabel('Code oder Einladung').fill('XXX-0000');
	await page.getByRole('button', { name: 'Weiter' }).click();
	await expect(page.getByText('Dieser Code ist ungültig.')).toBeVisible();
});

/*
 * Paket 5d „Eltern informiert halten“: Elias (Mitglied ab 18) erzeugt einen
 * Link mit Pass und löst die Kopplung aus den Startdaten (Familie Pichler).
 * Das Konto Pichler hat keinen Knopf im Schalter: Die Sicht der gekoppelten
 * Eltern prüft hier das Testkonto Berger, das den Link einlöst.
 */
async function alsEliasZuEltern(page: Page) {
	await kontoWechseln(page, /Mitglied ab 18/);
	await ueberMehr(page, 'Meine Daten');
	await aufklappen(page, 'Eltern informiert halten');
}

async function linkMitPassErzeugen(page: Page): Promise<string> {
	await page.getByRole('button', { name: 'Link für die Eltern erzeugen' }).click();
	const dialog = page.getByRole('dialog', { name: 'Link für die Eltern erzeugen' });
	await expect(dialog.getByRole('switch', { name: /^Termine und Aktionen/ })).toBeDisabled();
	await dialog.getByRole('switch', { name: 'Abenteuer-Pass' }).check();
	await dialog.getByRole('button', { name: 'Link erzeugen' }).click();
	const link = page.getByRole('textbox', { name: 'Einladungs-Link für die Eltern' });
	await expect(link).toBeVisible();
	return link.inputValue();
}

test('Mitglied ab 18: Link für die Eltern mit Pass erzeugen, Kopplung lösen', async ({ page }) => {
	await page.goto('/');
	await alsEliasZuEltern(page);

	expect(await linkMitPassErzeugen(page)).toMatch(/\/einladung\/[A-Z]+-[A-Z0-9]{4}$/);
	await expect(
		page.getByText('Mit diesem Link sehen deine Eltern: Termine und Aktionen, Abenteuer-Pass.')
	).toBeVisible();

	const pichler = page.getByRole('listitem').filter({ hasText: 'Familie Pichler' });
	await expect(pichler).toContainText('Bitte bei Ausflügen an die Sonnencreme denken.');
	await pichler.getByRole('button', { name: 'Weitere Aktionen: Familie Pichler' }).click();
	await page.getByRole('button', { name: 'Kopplung lösen…' }).click();
	const rueckfrage = page.getByRole('dialog', { name: 'Kopplung lösen?' });
	await expect(rueckfrage).toContainText('Familie Pichler sieht danach nichts mehr von dir.');
	await rueckfrage.getByRole('button', { name: 'Kopplung lösen' }).click();

	await expect(page.getByRole('status').getByText('Kopplung gelöst.')).toBeVisible();
	await expect(page.getByRole('listitem').filter({ hasText: 'Familie Pichler' })).toHaveCount(0);
});

test('Eltern lösen den Info-Link ein: nur die lesende Sicht, nicht das Stammblatt', async ({
	page
}) => {
	await page.goto('/');
	await alsEliasZuEltern(page);
	const link = await linkMitPassErzeugen(page);

	await zurStartseite(page);
	await ueberMehr(page, 'Meine Kinder');
	await page.getByRole('button', { name: 'Kind hinzufügen' }).click();
	await page.getByLabel('Code oder Einladung').fill(link);
	await page.getByRole('button', { name: 'Weiter' }).click();

	await expect(
		page.getByText('Ihr seid jetzt mit Elias verbunden und werdet informiert.')
	).toBeVisible();
	// M4: der Kopf der nur lesenden Info-Seite zeigt nur den Vornamen, kein Alter, keine Gruppen.
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Elias');
	await expect(
		page.getByText('Elias hält euch freiwillig informiert. Ändern könnt ihr hier nichts.')
	).toBeVisible();
	await expect(page.getByText('Termine und Aktionen', { exact: true })).toBeVisible();
	await expect(page.getByText('Stammdaten', { exact: true })).toHaveCount(0);
	await expect(page.getByText('Einwilligungen und Rechte', { exact: true })).toHaveCount(0);

	await page.getByRole('link', { name: 'Alle Kinder', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Ihr werdet informiert' })).toBeVisible();
	await expect(page.getByRole('link', { name: /^Elias Pichler/ })).toHaveAttribute(
		'href',
		/\/mehr\/kinder\/info\/k-elias$/
	);
});

test('Eltern informiert halten scrollt bei 390 px nicht seitwärts', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	const breiter = () =>
		page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
	await alsEliasZuEltern(page);
	await page.getByRole('button', { name: 'Was heißt „Eltern informiert halten“?' }).click();
	// Design-Runde B2: Dialog statt Aufklappen, vor dem Weitermachen schließen.
	await expect(page.getByRole('dialog')).toBeVisible();
	expect(await breiter()).toBe(false);
	await page.getByRole('dialog').getByRole('button', { name: 'Verstanden' }).click();
	const link = await linkMitPassErzeugen(page);
	await expect(page.getByText('Bitte bei Ausflügen an die Sonnencreme denken.')).toBeVisible();
	expect(await breiter()).toBe(false);

	await zurStartseite(page);
	await ueberMehr(page, 'Meine Kinder');
	await page.getByRole('button', { name: 'Kind hinzufügen' }).click();
	await page.getByLabel('Code oder Einladung').fill(link);
	await page.getByRole('button', { name: 'Weiter' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Elias');
	await aufklappen(page, 'Abenteuer-Pass');
	expect(await breiter()).toBe(false);
});
