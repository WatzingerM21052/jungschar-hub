import type { Page } from '@playwright/test';
import {
	alleSachenZeigen,
	direktAls,
	expect,
	kontoWechseln,
	test,
	ueberAktivitaeten
} from '../lib/e2e-hilfen';

/**
 * Rework P9f2a (Spez. §7): Dienst-Börse und Proben mit dem echten Datum. Die
 * Demo legt Extra-Dienste und Proben relativ zu heute an (Begräbnis in 3
 * Tagen, Minis-Probe in 9 Tagen). Der Demo-Zustand lebt nur im Tab, darum
 * prüft jeder Test eine Seite für sich.
 */

/** Heute + `tage` als JJJJ-MM-TT in lokaler Zeit (wie die Demo). */
function tagIn(tage: number): string {
	const d = new Date();
	d.setDate(d.getDate() + tage);
	const zwei = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
}

test('Familie meldet sich für das Begräbnis, Rückgängig in der Meldung (P9f2a)', async ({
	page
}) => {
	await direktAls(page, 'mitglied', '/minis');
	await page.getByRole('radio', { name: /^Gesucht/ }).check();
	const karte = page.getByRole('group', { name: 'Begräbnis' });
	await expect(karte).toBeVisible();
	await karte.getByRole('button', { name: /^Ich kann/ }).click();
	await expect(karte.getByText('wartet auf Bestätigung')).toBeVisible();
	const meldung = page.getByRole('status').filter({ hasText: /^Gemeldet\./ });
	await expect(meldung).toBeVisible();
	await meldung.getByRole('button', { name: 'Rückgängig' }).click();
	await expect(karte.getByRole('button', { name: /^Ich kann/ })).toBeVisible();
});

test('Leitung trägt über „Neu“ eine Andacht ein, sie steht in „Demnächst“ (P9f2a, P9f2b)', async ({
	page
}) => {
	await direktAls(page, 'minis', '/leitung/minis');
	const teil = page.getByRole('region', { name: 'Demnächst' });
	await teil.getByRole('button', { name: 'Neu', exact: true }).click();
	await teil.getByRole('button', { name: 'Extra-Dienst eintragen' }).click();
	const d = page.getByRole('dialog', { name: 'Extra-Dienst eintragen' });
	await expect(d).toBeVisible();
	await d.getByRole('radio', { name: 'Andacht' }).check();
	await d.getByLabel('Datum').fill(tagIn(5));
	await d.getByLabel('Uhrzeit').fill('18:30');
	await d.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByRole('status').getByText('Extra-Dienst eingetragen.')).toBeVisible();
	await expect(teil.getByRole('button', { name: /^Andacht · 18:30, 0 von 2$/ })).toBeVisible();
});

test('Familie sagt zur Minis-Probe zu (P9f2a, P9f2b „Bitte antworten“)', async ({ page }) => {
	await direktAls(page, 'mitglied', '/minis');
	const teil = page.getByRole('region', { name: /^Bitte antworten/ });
	const gruppe = teil.getByRole('group', { name: 'Elias: kommt zur Probe?' }).first();
	await expect(gruppe).toBeVisible();
	await gruppe.getByRole('button', { name: 'Kommt', exact: true }).click();
	// Erst der Haken, dann die Meldung; die Zeile geht und die Probe steht unter „Danach“.
	await expect(page.getByRole('status').getByText(/^Danke für die Antwort\./)).toBeVisible();
	await expect(gruppe).toHaveCount(0);
	const danach = page.getByRole('region', { name: 'Danach' });
	await expect(
		danach.getByRole('listitem').filter({ hasText: 'Minis-Probe' }).getByText('Du kommst')
	).toBeVisible();
});

test('Leitung öffnet die Probe aus „Demnächst“: Stand und wer kommt (P9f2a, P9f2b)', async ({
	page
}) => {
	await direktAls(page, 'minis', '/leitung/minis');
	const teil = page.getByRole('region', { name: 'Demnächst' });
	await teil.getByRole('button', { name: /^Minis-Probe · / }).click();
	const d = page.getByRole('dialog', { name: 'Minis-Probe' });
	await expect(d.getByText(/^\d+ (kommt|kommen) · \d+ nicht · \d+ offen$/)).toBeVisible();
	await expect(d.getByRole('group', { name: 'Kommen', exact: true })).toBeVisible();
	await d.getByRole('button', { name: 'Fertig' }).click();
	await expect(d).toBeHidden();
});

/** Ohne Neuladen (der Demo-Zustand lebt nur im Tab): als Markus in den Minis-Plan. */
async function alsMarkusZumPlan(page: Page) {
	await kontoWechseln(page, /Markus/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /Minis/ })
		.click();
}

test('Bestätigt, dann „kann nicht“: Hinweis, Platz frei, Leitung sieht „kann doch nicht“ (Nachtrag F2)', async ({
	page
}) => {
	// Elias meldet sich für das Begräbnis (in 3 Tagen).
	await direktAls(page, 'mitglied', '/minis');
	await page.getByRole('radio', { name: /^Gesucht/ }).check();
	const karte = page.getByRole('group', { name: 'Begräbnis' });
	await karte.getByRole('button', { name: /^Ich kann/ }).click();
	// Erst Haken, dann der neue Zustand (User-Wunsch 20.11.): abwarten vor dem Wechsel.
	await expect(karte.getByText('wartet auf Bestätigung')).toBeVisible();

	// Markus bestätigt.
	await alsMarkusZumPlan(page);
	await alleSachenZeigen(page);
	const meldung = page.getByRole('listitem').filter({ hasText: 'Elias kann beim Begräbnis' });
	await meldung.getByRole('button', { name: /^Bestätigen:/ }).click();
	await expect(meldung).toHaveCount(0);

	// Elias trägt für den Tag „kann nicht“ ein: erst der Hinweis, dann trotzdem.
	await kontoWechseln(page, /Mitglied ab 18/);
	await ueberAktivitaeten(page, 'Minis');
	// P9f2b T0g: Chip in „Meine Minis“, dann der Dialog „Meine Abwesenheiten“.
	await page.getByRole('button', { name: 'Meine Abwesenheiten' }).click();
	const liste = page.getByRole('dialog', { name: 'Meine Abwesenheiten' });
	await liste.getByRole('button', { name: 'Abwesenheit eintragen' }).click();
	const d = page.getByRole('dialog', { name: 'Abwesenheit eintragen' });
	await d.getByLabel('Von').fill(tagIn(3));
	await d.getByLabel('Bis').fill(tagIn(3));
	await d.getByRole('button', { name: 'Eintragen' }).click();
	// Rückfrage, weil Elias an dem Tag schon eingeteilt ist.
	const frage = page.getByRole('dialog', { name: 'Du bist eingeteilt' });
	await expect(frage.getByText(/· Begräbnis · 14:00$/)).toBeVisible();
	await frage.getByRole('button', { name: 'Trotzdem eintragen' }).click();
	await expect(
		page.getByRole('status').getByText(/Die Minis-Verantwortlichen bekommen Bescheid\.$/)
	).toBeVisible();
	await liste.getByRole('button', { name: 'Fertig' }).click();
	await expect(liste).toBeHidden();

	// Markus sieht „Elias kann doch nicht“ und nimmt es zur Kenntnis.
	await alsMarkusZumPlan(page);
	await alleSachenZeigen(page);
	const sache = page.getByRole('listitem').filter({ hasText: 'Elias kann doch nicht' });
	await expect(sache.getByText('Platz wieder frei')).toBeVisible();
	await sache.getByRole('button', { name: /^Verstanden:/ }).click();
	await expect(sache).toHaveCount(0);
});

test('Leitung trägt mit „Gleich bestätigen“ ein: bestätigt ohne Rückfrage (Nachtrag F7)', async ({
	page
}) => {
	await direktAls(page, 'minis', '/leitung/minis');
	const teil = page.getByRole('region', { name: 'Demnächst' });
	await teil.getByRole('button', { name: 'Neu', exact: true }).click();
	await teil.getByRole('button', { name: 'Extra-Dienst eintragen' }).click();
	const d = page.getByRole('dialog', { name: 'Extra-Dienst eintragen' });
	await d.getByRole('radio', { name: 'Taufe' }).check();
	await d.getByLabel('Datum').fill(tagIn(6));
	await d.getByLabel('Uhrzeit').fill('11:00');
	await d.getByRole('group', { name: 'Gleich bestätigen' }).getByRole('checkbox').first().check();
	await d.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByRole('status').getByText('Extra-Dienst eingetragen.')).toBeVisible();
	await expect(teil.getByRole('button', { name: /^Taufe · 11:00, 1 von 2$/ })).toBeVisible();
});

test('Glocke „passt das?“ führt nach „Meine Wochen“, auch aus einem anderen Reiter (P9f2b S8)', async ({
	page
}) => {
	await direktAls(page, 'eltern', '/minis');
	await page.getByRole('radio', { name: /^Plan/ }).check();
	// Navigation im Tab wie aus der Glocke; die Zeile in „Bitte antworten“ prüft der Seitentest.
	await page.evaluate(() => {
		const a = document.createElement('a');
		a.href = '/minis?bereich=meine#antwort-einteilung-x-start-hochzeit-k-jonas';
		document.body.append(a);
		a.click();
	});
	await expect(page.getByRole('radio', { name: /^Meine Wochen/ })).toBeChecked();
	await expect(page).toHaveURL(/\/minis$/);
});

test('Adresse ?bereich=vertretung führt weiter in den Reiter „Gesucht“ zur Karte (Nachtrag F7)', async ({
	page
}) => {
	await direktAls(page, 'eltern', '/minis?bereich=vertretung#extra-x-start-begraebnis');
	await expect(page.getByRole('radio', { name: /^Gesucht/ })).toBeChecked();
	await expect(page.locator('#extra-x-start-begraebnis')).toBeFocused();
	// Review K4: Parameter und Sprungmarke sind danach aus der Adresse.
	await expect(page).toHaveURL(/\/minis$/);
	// Zweiter Tipp auf dieselbe Meldung (Navigation im Tab, wie aus der Glocke): springt wieder.
	await page.getByRole('radio', { name: /^Meine Wochen/ }).check();
	await page.evaluate(() => {
		const a = document.createElement('a');
		a.href = '/minis?bereich=vertretung#extra-x-start-begraebnis';
		document.body.append(a);
		a.click();
	});
	await expect(page.getByRole('radio', { name: /^Gesucht/ })).toBeChecked();
	await expect(page.locator('#extra-x-start-begraebnis')).toBeFocused();
});
