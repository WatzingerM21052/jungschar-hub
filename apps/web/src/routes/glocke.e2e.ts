import type { Page } from '@playwright/test';
import {
	amHandy,
	direktAls,
	expect,
	glocke,
	glockeOeffnen,
	kontoWechseln,
	test,
	zurStartseite
} from '../lib/e2e-hilfen';

/*
 * Glocke (Rework P5, Spez. §6): Meldungen über Neues und Aufgaben, am PC als
 * Panel, am Handy als Bottom Sheet. Gelesen gilt je Benutzerkonto. Die
 * Fixture meldet bei jedem `page.goto` als Elternteil an; Kontowechsel ohne
 * Neuladen, damit der Demo-Zustand bleibt. Alle Termine liegen fest vor dem
 * 12.12.2026, also an jedem Demo-Stichtag in der Zukunft (R6).
 */
const UNGELESEN = 'Benachrichtigungen, ungelesene vorhanden';

/** Seit 30.11. ein Dialog im Leitungsraum (`/leitung?info`), die Seite /leitung/info gibt es nicht mehr. */
/** Ein Datum in ein paar Tagen (ISO, Ortszeit): vergangene Termine lässt der Dialog nicht zu. */
function baldIso(tage = 3) {
	const d = new Date();
	d.setDate(d.getDate() + tage);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function infoSchicken(page: Page, betreff: string) {
	await page.goto('/leitung?info');
	const info = page.getByRole('dialog', { name: 'Info an die Gruppe' });
	await info.getByLabel('Betreff').fill(betreff);
	await info.getByLabel('Nachricht', { exact: true }).fill('Bitte Hausschuhe mitnehmen.');
	await info.getByRole('button', { name: 'Info schicken' }).click();
	await page
		.getByRole('dialog', { name: 'Info schicken?' })
		.getByRole('button', { name: 'Jetzt schicken' })
		.click();
	await expect(info.getByRole('heading', { name: betreff })).toBeVisible();
	await info.getByRole('button', { name: 'Fertig' }).click();
}

test('Info der Leitung: Punkt bei der Familie, Meldung führt zur Info und ist dann gelesen', async ({
	page
}) => {
	await infoSchicken(page, 'Glocken-Test');
	await zurStartseite(page);
	await expect(glocke(page)).toHaveAccessibleName(UNGELESEN);

	const panel = await glockeOeffnen(page);
	await expect(page.getByRole('heading', { name: 'Benachrichtigungen', level: 2 })).toBeFocused();
	const eintrag = panel.getByRole('link', { name: /Neue Info der Füchse: Glocken-Test/ });
	await expect(eintrag).toHaveAccessibleName(/^ungelesen: /);
	await eintrag.click();
	await expect(page).toHaveURL(/\/mehr\/infos#/);
	await expect(page.getByText('Bitte Hausschuhe mitnehmen.')).toBeVisible();
	await expect(panel).toBeHidden();

	const wieder = await glockeOeffnen(page);
	await expect(
		wieder.getByRole('link', { name: /Neue Info der Füchse: Glocken-Test/ })
	).toHaveAccessibleName(/^Neue Info der Füchse: Glocken-Test/);
	// Auf der Infos-Seite gilt sie ebenso als gelesen (eine Quelle, Spez. §4.1).
	await page.keyboard.press('Escape');
	await expect(wieder).toBeHidden();
	await expect(page.locator('details', { hasText: 'Glocken-Test' }).getByText('Neu')).toHaveCount(
		0
	);
});

test('Alle als gelesen: kein Punkt mehr; Kontowechsel hat einen eigenen Stand', async ({
	page
}) => {
	await page.goto('/');
	await expect(glocke(page)).toHaveAccessibleName(UNGELESEN);
	const panel = await glockeOeffnen(page);
	const alle = panel.getByRole('button', { name: 'Alle als gelesen markieren' });
	await alle.click();
	await expect(alle).toBeDisabled();
	await expect(glocke(page)).toHaveAccessibleName('Benachrichtigungen');
	await page.keyboard.press('Escape');
	await expect(panel).toBeHidden();

	// Sophie hat eigene Ungelesene, der Stand von Familie Berger gilt dort nicht (R3).
	await kontoWechseln(page, /Sophie/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');
	await expect(glocke(page)).toHaveAccessibleName(UNGELESEN);
	// Zurück bei Familie Berger: alles weiter gelesen.
	await zurStartseite(page);
	await expect(glocke(page)).toHaveAccessibleName('Benachrichtigungen');
});

test('Terminabsage: Familie Berger sieht „fällt aus“, Katrin selbst nicht', async ({ page }) => {
	// Seit 30.11. entstehen Termine im Kalender („Neuer Termin“), abgesagt wird im Detail-Dialog.
	await direktAls(page, 'leitung', '/kalender?neu');
	const neu = page.getByRole('dialog', { name: 'Neuer Termin' });
	await neu.getByText('Eigener Termin').click();
	await neu.getByLabel('Titel').fill('Glockenstunde');
	await neu.getByLabel('Datum').fill(baldIso());
	await neu.getByLabel('Beginn').fill('16:00');
	await neu.getByLabel('Ort', { exact: true }).fill('Pfarrheim');
	await neu.getByRole('button', { name: 'Termin speichern' }).click();
	await expect(neu).toBeHidden();
	await page
		.getByRole('main')
		.getByRole('button', { name: 'Glockenstunde', exact: true })
		.first()
		.click();
	await page
		.getByRole('dialog', { name: 'Glockenstunde' })
		.getByRole('button', { name: 'Absagen' })
		.click();
	await page
		.getByRole('dialog', { name: 'Termin absagen?' })
		.getByRole('button', { name: 'Ja, absagen' })
		.click();

	const katrin = await glockeOeffnen(page);
	await expect(katrin.getByRole('link', { name: /Glockenstunde/ })).toHaveCount(0);
	await page.keyboard.press('Escape');
	await expect(katrin).toBeHidden();

	await zurStartseite(page);
	const berger = await glockeOeffnen(page);
	const absage = berger.getByRole('link', { name: /Glockenstunde am .+ fällt aus/ });
	await expect(absage).toBeVisible();
	await absage.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kalender');
});

test('Filter: „Ungelesen“ und die Art schränken ein', async ({ page }) => {
	await page.goto('/');
	const panel = await glockeOeffnen(page);
	const lager = panel.getByRole('link', { name: /Jungscharlager 2027/ });
	const minisplan = panel.getByRole('link', { name: /Minis-Plan bis Jänner/ });
	await expect(lager).toBeVisible();
	await expect(minisplan).toBeVisible();

	await panel.getByLabel('Art').selectOption({ label: 'Termine & Aktionen' });
	await expect(lager).toBeVisible();
	await expect(minisplan).toHaveCount(0);
	await panel.getByLabel('Art').selectOption({ label: 'Alle Arten' });
	await expect(minisplan).toBeVisible();

	// Den Lager-Eintrag lesen (öffnet die Aktivitäten), dann nur Ungelesene.
	await lager.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aktivitäten');
	const wieder = await glockeOeffnen(page);
	const ungelesen = wieder.getByRole('button', { name: 'Ungelesen', exact: true });
	await ungelesen.click();
	await expect(ungelesen).toHaveAttribute('aria-pressed', 'true');
	await expect(wieder.getByRole('link', { name: /Jungscharlager 2027/ })).toHaveCount(0);
	await expect(wieder.getByRole('link', { name: /Minis-Plan bis Jänner/ })).toBeVisible();
});

test('Kein Navigationspunkt trägt einen Zähler (R5)', async ({ page }) => {
	// Ungelesenes gibt es, trotzdem nirgends eine Zahl an Navigationspunkten.
	await page.goto('/');
	await expect(glocke(page)).toHaveAccessibleName(UNGELESEN);
	// Sichtbare Navigationspunkte (Seitenleiste bzw. untere Leiste, auf /mehr die
	// Menüliste im Inhalt) und darin Elemente, die nur aus Ziffern bestehen.
	const pruefen = (auswahl: string) =>
		page.evaluate((sel) => {
			const punkte = [...document.querySelectorAll(sel)].filter(
				(el) => el.getClientRects().length > 0
			);
			const badges = punkte
				.flatMap((el) => [el, ...el.querySelectorAll('*')])
				.filter((el) => el.children.length === 0 && /^\s*\d+\s*$/.test(el.textContent ?? ''))
				.map((el) => el.closest('a, button')?.textContent?.trim());
			return { anzahl: punkte.length, badges };
		}, auswahl);
	const start = await pruefen('nav a, nav button');
	expect(start.anzahl).toBeGreaterThan(3);
	expect(start.badges).toEqual([]);
	await page.goto('/mehr');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await expect(glocke(page)).toBeVisible();
	const mehr = await pruefen('nav a, nav button, main a');
	expect(mehr.anzahl).toBeGreaterThan(start.anzahl);
	expect(mehr.badges).toEqual([]);
	// Auch in der Glocke selbst steht keine Zahl, nur der Punkt.
	await expect(glocke(page)).not.toContainText(/\d/);
});

test('Handy 390 px: Sheet sichtbar, kein seitliches Scrollen', async ({ page }) => {
	test.skip(!amHandy(page), 'Das Bottom Sheet gibt es nur am Handy.');
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	const sheet = await glockeOeffnen(page);
	expect(await sheet.evaluate((el) => el.tagName)).toBe('DIALOG');
	const box = (await sheet.boundingBox())!;
	expect(box.x).toBeGreaterThanOrEqual(0);
	expect(box.x + box.width).toBeLessThanOrEqual(390);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
	await page.keyboard.press('Escape');
	await expect(sheet).toBeHidden();
	await expect(glocke(page)).toBeFocused();
});
