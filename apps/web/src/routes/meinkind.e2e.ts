import type { Page } from '@playwright/test';
import {
	alsLeitung,
	expect,
	kontoWechseln,
	test,
	ueberMehr,
	zurStartseite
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
	await page.getByRole('link', { name: new RegExp(`^${vorname}`) }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${vorname} Berger`);
}

test('Meine Kinder: Jonas ohne Notfallkarte, einwilligen und Kontakt eintragen', async ({
	page
}) => {
	await page.goto('/');
	await ueberMehr(page, 'Meine Kinder');
	const lena = page.getByRole('link', { name: /^Lena Berger/ });
	const jonas = page.getByRole('link', { name: /^Jonas Berger/ });
	await expect(lena).toBeVisible();
	await expect(jonas).toContainText('Notfallkarte nicht ausgefüllt');
	await expect(lena).not.toContainText('Notfallkarte nicht ausgefüllt');

	await jonas.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jonas Berger');
	await aufklappen(page, 'Notfallkarte');
	const notfall = page.locator('#notfall');
	await expect(notfall.getByText('Nicht ausgefüllt')).toBeVisible();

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
	await expect(notfall.getByText('Nicht ausgefüllt')).toHaveCount(0);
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
	await page.getByRole('link', { name: /^Lena/ }).click();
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

test('Einstellungen: die Familienkarte führt zum Stammblatt des Kindes', async ({ page }) => {
	await page.goto('/einstellungen');
	await page.getByRole('link', { name: /Jonas/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jonas Berger');
});

test('Fremdes Kind: „gehört nicht zu deinem Konto“', async ({ page }) => {
	await page.goto('/mehr/kinder/k-ben');
	await expect(page.getByText('Dieses Kind gehört nicht zu deinem Konto.')).toBeVisible();
});

test('Kind anmelden mit Gruppen-Code: Eltern melden an, die Leitung sieht die Anmeldung in „Aufnehmen“', async ({
	page
}) => {
	await page.goto('/');
	await alsKatrinZumAufnehmen(page);
	await page.getByRole('button', { name: 'Code erzeugen' }).click();
	const code = (await page.getByText(/^FUE-[A-Z0-9]{4}$/).textContent())!;

	await zurStartseite(page);
	await ueberMehr(page, 'Meine Kinder');
	await page.getByRole('button', { name: 'Kind anmelden' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kind anmelden');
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

test('Kind anmelden mit Einladung: Kind anlegen, Code einlösen, Kind steht in „Meine Kinder“', async ({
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
	await page.getByRole('button', { name: 'Kind anmelden' }).click();
	await page.getByLabel('Code oder Einladung').fill(link);
	await page.getByRole('button', { name: 'Weiter' }).click();

	await expect(page.getByText('Nina ist jetzt mit deinem Konto verbunden.')).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nina Keller');

	await page.getByRole('link', { name: '← Alle Kinder' }).click();
	await expect(page.getByRole('link', { name: /^Nina Keller/ })).toBeVisible();
});

test('Kind anmelden: ungültiger Code zeigt den Fehler am Feld', async ({ page }) => {
	await page.goto('/');
	await ueberMehr(page, 'Meine Kinder');
	await page.getByRole('button', { name: 'Kind anmelden' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kind anmelden');
	await page.getByLabel('Code oder Einladung').fill('XXX-0000');
	await page.getByRole('button', { name: 'Weiter' }).click();
	await expect(page.getByText('Dieser Code ist ungültig.')).toBeVisible();
});
