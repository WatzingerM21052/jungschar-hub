import type { Locator, Page } from '@playwright/test';
import { direktAls, expect, kontoWechseln, test, ueberAktivitaeten } from '../lib/e2e-hilfen';

/**
 * Rework P9f2b T0h (Spez. §0b.4): Jeder Minis-Dialog hat eine feste Größe
 * (klein/mittel/groß) und nichts steht seitlich über – am Handy (390 px) wie
 * am PC (1440 px). Jeder Dialog wird über die echte Oberfläche geöffnet,
 * geprüft und mit „Abbrechen“, „Fertig“ oder „Schließen“ wieder geschlossen;
 * danach hat sich nichts geändert (Text der Abschnitte wie vorher). Der
 * Demo-Zustand lebt nur im Tab, darum wird zwischen den Schritten nie neu
 * geladen.
 *
 * Review Block 0: verschachtelte Dialoge fest (die Rückfrage steht über dem
 * Dialog darunter, der danach offen bleibt), Escape schließt nur den
 * obersten, der Fokus steht nie auf body.
 *
 * Spätere Blöcke ergänzen hier ihre Dialoge (Gewand, Ferien, Abschied).
 */

/**
 * Fester Stichtag (#145 Review): Die Demo-Daten gelten für Stichtage zwischen
 * 13.10. und 12.12., die Dialoge brauchen aber eine offene Dienstwoche für
 * Jonas und Elias. Sonntag früh vor dem Gottesdienst ist sie das immer; an
 * anderen Wochentagen war sie schon „geschafft“ und es gab kein „kann nicht“.
 */
const STICHTAG = new Date(2026, 10, 22, 7, 0);

/** Stichtag + `tage` als JJJJ-MM-TT in lokaler Zeit (wie die Demo). */
function tagIn(tage: number): string {
	const d = new Date(STICHTAG);
	d.setDate(d.getDate() + tage);
	const zwei = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
}

/**
 * Der offene Dialog mit diesem Titel. Bei verschachtelten Dialogen hilft die
 * DOM-Reihenfolge nicht (eine Rückfrage kann vor dem Dialog darunter stehen),
 * darum über den Namen; ohne Namen der letzte offene.
 */
const offenerDialog = (page: Page, name?: string | RegExp) =>
	name === undefined
		? page.locator('dialog[open]').last()
		: // .last(): bei verschachtelten Dialogen (z. B. „Vor dem Dienst“ → „Text zurücksetzen?“)
			// enthält der äußere den inneren; der innerste steht im DOM zuletzt.
			page
				.locator('dialog[open]')
				.filter({ has: page.locator('h2', { hasText: name }) })
				.last();

async function ohneUeberstand(page: Page, dialog: Locator = offenerDialog(page)) {
	await expect(dialog).toBeVisible();
	const fehler = await dialog.evaluate((d) => {
		const rand = d.getBoundingClientRect();
		// Nur für Bildschirmleser (`.unsichtbar`: 1 × 1 px, abgeschnitten) zählt nicht.
		const sichtbar = (el: Element) => {
			const r = el.getBoundingClientRect();
			return r.width > 1 || r.height > 1;
		};
		const alle = [...d.querySelectorAll('*')].filter(sichtbar);
		// Absichtlich verdeckter Überlauf (z. B. `text-overflow: ellipsis`) zählt nicht.
		const zuBreit = [d, ...alle].filter(
			(el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible'
		);
		const draussen = alle.filter((el) => {
			const r = el.getBoundingClientRect();
			return r.width > 0 && (r.right > rand.right + 1 || r.left < rand.left - 1);
		});
		return [...zuBreit, ...draussen].map((el) => el.outerHTML.slice(0, 80));
	});
	expect(fehler).toEqual([]);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

type Groesse = 'klein' | 'mittel' | 'gross';

/**
 * Öffnet einen Dialog mit `oeffnen`, prüft Name, Größe und Überstand und
 * schließt ihn mit dem Knopf `schliessen` (genau ein Knopf dieses Namens,
 * Review S5). Mit `schliessen = null` bleibt er offen und wird zurückgegeben.
 */
async function pruefen(
	page: Page,
	oeffnen: () => Promise<void>,
	name: string | RegExp,
	groesse: Groesse,
	schliessen: string | null = 'Abbrechen'
): Promise<Locator> {
	await oeffnen();
	const d = offenerDialog(page, name);
	await expect(d).toBeVisible();
	await expect(d.locator('h2').first()).toHaveText(name);
	await expect(d).toHaveAttribute('data-groesse', groesse);
	await ohneUeberstand(page, d);
	if (schliessen) {
		const anzahl = await page.locator('dialog[open]').count();
		await d.getByRole('button', { name: schliessen, exact: true }).click();
		await expect(page.locator('dialog[open]')).toHaveCount(anzahl - 1);
	}
	return d;
}

/** Der Fokus steht in `wo` (nie auf body). */
async function fokusIn(wo: Locator) {
	await expect.poll(() => wo.evaluate((el) => el.contains(document.activeElement))).toBe(true);
}

/** Sichtbarer Text der Abschnitte (für „nichts geändert“). */
const texte = (page: Page, namen: (string | RegExp)[]) =>
	Promise.all(namen.map((n) => page.getByRole('region', { name: n }).first().innerText()));

/*
 * Review Block 2 (K1): §0b.4 verlangt 390 px. Das Projekt „handy“ ist ein
 * Pixel 7 (412 px); hier gilt für alle Minis-Dialoge 390 × 844, Touch und
 * Pixeldichte bleiben.
 */
test.beforeEach(async ({ page }, info) => {
	await page.clock.setFixedTime(STICHTAG);
	if (info.project.name === 'handy') await page.setViewportSize({ width: 390, height: 844 });
});

test('Leitung: alle Dialoge auf Heute, Plan, Neuer Plan, Minis', async ({ page }) => {
	await direktAls(page, 'minis', '/leitung/minis');
	const main = page.getByRole('main');
	const demnaechst = page.getByRole('region', { name: 'Demnächst' });
	const knopf = (name: string | RegExp) => main.getByRole('button', { name }).first();
	const neu = async (eintrag: string) => {
		await demnaechst.getByRole('button', { name: 'Neu', exact: true }).click();
		await demnaechst.getByRole('button', { name: eintrag }).click();
	};

	// Review K1: ein Extra-Dienst in 30 Tagen steht unter „Später“ (vorher anlegen, dann zählt er zum Ausgangsstand).
	await neu('Extra-Dienst eintragen');
	const neuDialog = offenerDialog(page, 'Extra-Dienst eintragen');
	await neuDialog.getByRole('radio', { name: 'Hochzeit' }).check();
	await neuDialog.getByLabel('Datum').fill(tagIn(30));
	await neuDialog.getByLabel('Uhrzeit').fill('13:00');
	await neuDialog.getByRole('button', { name: 'Speichern' }).click();
	const spaeter = demnaechst.getByRole('list', { name: 'Später' });
	await expect(spaeter.getByRole('button', { name: /^Hochzeit · 13:00, 0 von 2$/ })).toBeVisible();

	// „+ n weitere“ aufklappen, bevor der Ausgangsstand genommen wird.
	await knopf(/^\+ \d+ weitere$/).click();
	const heuteAbschnitte = [/^Bitte erledigen/, 'Demnächst'];
	const vorher = await texte(page, heuteAbschnitte);
	const heuteZahl = await page
		.getByRole('radio', { name: /^Heute/ })
		.evaluate((r) => r.closest('label')?.textContent?.trim());

	// Heute
	await pruefen(page, () => knopf(/^Abhaken: Wer war da/).click(), /^Wer war da\?/, 'mittel');
	await pruefen(page, () => knopf(/^Bestätigen: /).click(), 'Vertretung bestätigen?', 'klein');
	// Escape schließt die Rückfrage, der Fokus kehrt auf den Auslöser zurück.
	const bestaetigen = knopf(/^Bestätigen: /);
	await bestaetigen.click();
	await expect(offenerDialog(page, 'Vertretung bestätigen?')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.locator('dialog[open]')).toHaveCount(0);
	await expect(bestaetigen).toBeFocused();
	await pruefen(page, () => knopf(/^Ablehnen: /).click(), 'Übernahme ablehnen?', 'klein');
	await pruefen(
		page,
		() => knopf(/^Jemanden eintragen für /).click(),
		/^Wer übernimmt für .+\?$/,
		'mittel'
	);
	await pruefen(page, () => neu('Extra-Dienst eintragen'), 'Extra-Dienst eintragen', 'gross');
	await pruefen(page, () => neu('Probe oder Mini-Stunde ansetzen'), 'Probe ansetzen', 'mittel');
	// Gottesdienst aus „Demnächst“: die Wochenansicht.
	await pruefen(
		page,
		() => demnaechst.getByRole('button', { name: /^Christkönig/ }).click(),
		/^Christkönig/,
		'mittel',
		'Fertig'
	);
	// Review W1: „Absagen“ fragt über dem Dialog nach; er bleibt offen, der Fokus darin.
	const begraebnis = await pruefen(
		page,
		() => demnaechst.getByRole('button', { name: /^Begräbnis · / }).click(),
		'Begräbnis',
		'mittel',
		null
	);
	await pruefen(
		page,
		() => begraebnis.getByRole('button', { name: 'Absagen' }).click(),
		'Extra-Dienst absagen?',
		'klein'
	);
	await expect(begraebnis).toBeVisible();
	await fokusIn(begraebnis);
	await begraebnis.getByRole('button', { name: 'Absagen' }).click();
	await offenerDialog(page, 'Extra-Dienst absagen?')
		.getByRole('button', { name: 'Absagen' })
		.click();
	await expect(begraebnis.getByText('abgesagt', { exact: true })).toBeVisible();
	await fokusIn(begraebnis);
	await begraebnis.getByRole('button', { name: 'Absage zurücknehmen' }).click();
	await expect(begraebnis.getByRole('button', { name: 'Bearbeiten' })).toBeVisible();
	await fokusIn(begraebnis);
	// „Bearbeiten“ (mit Parte): groß; danach der Fokus auf der Zeile.
	await pruefen(
		page,
		() => begraebnis.getByRole('button', { name: 'Bearbeiten' }).click(),
		'Extra-Dienst bearbeiten',
		'gross'
	);
	await expect(demnaechst.getByRole('button', { name: /^Begräbnis · / })).toBeFocused();
	await pruefen(
		page,
		() => demnaechst.getByRole('button', { name: /^Minis-Probe · / }).click(),
		'Minis-Probe',
		'mittel',
		'Fertig'
	);
	await pruefen(
		page,
		() => spaeter.getByRole('button', { name: /^Hochzeit · 13:00/ }).click(),
		'Hochzeit',
		'mittel',
		'Fertig'
	);
	expect(await texte(page, heuteAbschnitte)).toEqual(vorher);

	// Plan
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	await main
		.getByRole('button', { name: /^Weitere Aktionen: / })
		.first()
		.click();
	await pruefen(
		page,
		() => page.getByRole('menuitem', { name: 'Titel und Gruß ändern …' }).click(),
		'Titel und Gruß ändern',
		'mittel'
	);
	await pruefen(page, () => knopf(/^Wer war da am /).click(), /^Wer war da\?/, 'mittel');
	await pruefen(page, () => knopf(/, korrigieren$/).click(), /^Wer war da\?/, 'mittel');

	// Neuer Plan: erst der Zeitraum, dann ein Vorschlag (bleibt Entwurf) und seine Dialoge.
	await page.getByRole('radio', { name: 'Neuer Plan' }).check();
	await pruefen(
		page,
		() => knopf('Startwoche und Anzahl der Wochen ändern').click(),
		'Zeitraum ändern',
		'mittel'
	);
	await knopf('Vorschlag erstellen').click();
	await pruefen(page, () => knopf(/ aus Team \d+ verschieben$/).click(), /verschieben$/, 'mittel');
	await pruefen(page, () => knopf(/^Woche .* anpassen$/).click(), /^Woche .* anpassen$/, 'mittel');
	await pruefen(page, () => knopf('Plan veröffentlichen …').click(), /veröffentlichen/, 'klein');
	await pruefen(page, () => knopf('Entwurf verwerfen').click(), /verwerfen/, 'klein');

	// Minis
	await page.getByRole('radio', { name: 'Minis', exact: true }).check();
	const menue = async (eintrag: string) => {
		await main.getByRole('button', { name: 'Weitere Aktionen: Elias' }).click();
		await page.getByRole('button', { name: eintrag }).click();
	};
	await pruefen(
		page,
		() => menue('Geschwister verbinden …'),
		'Geschwister von Elias verbinden',
		'mittel'
	);
	await pruefen(
		page,
		async () => {
			await main.getByRole('button', { name: 'Weitere Aktionen: Elias' }).click();
			await page.getByRole('button', { name: 'Abwesenheiten', exact: true }).click();
		},
		'Abwesenheiten von Elias',
		'mittel'
	);
	// P9f2b Block 1: Gewandgröße (mittel).
	await pruefen(page, () => menue('Gewandgröße ändern'), 'Gewandgröße von Elias', 'mittel');
	// Review K8: „Text zurücksetzen?“ (klein) ist erst nach einem eigenen Text erreichbar.
	// User 30.11.: „Vor dem Dienst“ ist ein Dialog hinter einem Knopf.
	await page.getByRole('button', { name: /^Vor dem Dienst/ }).click();
	const einstellungen = page.getByRole('dialog', { name: 'Vor dem Dienst' });
	await einstellungen.getByRole('textbox', { name: 'Text der Karte' }).fill('Bitte pünktlich.');
	await einstellungen.getByRole('button', { name: 'Speichern' }).click();
	await pruefen(
		page,
		() => einstellungen.getByRole('button', { name: 'Auf Standard zurücksetzen' }).click(),
		'Text zurücksetzen?',
		'klein'
	);
	await einstellungen.getByRole('button', { name: 'Fertig', exact: true }).click();
	await expect(page.locator('dialog[open]')).toHaveCount(0);

	// Nichts geändert: dieselbe Zahl an „Heute (n)“, dieselben Abschnitte.
	await page.getByRole('radio', { name: /^Heute/ }).check();
	await expect(
		page
			.getByRole('radio', { name: /^Heute/ })
			.evaluate((r) => r.closest('label')?.textContent?.trim())
	).resolves.toBe(heuteZahl);
	expect(await texte(page, heuteAbschnitte)).toEqual(vorher);
});

test('Familie: alle Dialoge auf Meine Wochen, Plan, Gesucht', async ({ page }) => {
	await direktAls(page, 'eltern', '/minis');
	const main = page.getByRole('main');
	const gesucht = page.getByRole('radio', { name: /^Gesucht/ });
	await expect(gesucht).toBeVisible();
	const abschnitte = ['Meine Minis', 'Danach', /^Bitte antworten/];
	const vorher = await texte(page, abschnitte);
	const gesuchtVorher = await gesucht.evaluate((r) => r.closest('label')?.textContent?.trim());

	// Meine Wochen
	await pruefen(
		page,
		() =>
			main
				.getByRole('button', { name: /^Jonas kann nicht: / })
				.first()
				.click(),
		'Für diesen Gottesdienst abmelden?',
		'klein'
	);
	const chip = main.getByRole('button', { name: 'Abwesenheiten von Jonas' });
	const zeitraeume = await pruefen(
		page,
		() => chip.click(),
		'Abwesenheiten von Jonas',
		'mittel',
		null
	);
	await pruefen(
		page,
		() => zeitraeume.getByRole('button', { name: 'Abwesenheit eintragen', exact: true }).click(),
		'Abwesenheit eintragen',
		'mittel'
	);
	// Der Zeitraum-Dialog bleibt unter „Abwesenheit eintragen“ und „Abwesenheit löschen?“ offen.
	await expect(zeitraeume).toBeVisible();
	await fokusIn(zeitraeume);
	await pruefen(
		page,
		() =>
			zeitraeume
				.getByRole('button', { name: /^Abwesenheit .* löschen$/ })
				.first()
				.click(),
		'Abwesenheit löschen?',
		'klein'
	);
	await expect(zeitraeume).toBeVisible();
	await fokusIn(zeitraeume);
	// Escape schließt nur den obersten Dialog: erst „Abwesenheit eintragen“, dann die Liste.
	await zeitraeume.getByRole('button', { name: 'Abwesenheit eintragen', exact: true }).click();
	await expect(offenerDialog(page, 'Abwesenheit eintragen')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(offenerDialog(page, 'Abwesenheit eintragen')).toHaveCount(0);
	await expect(zeitraeume).toBeVisible();
	await fokusIn(zeitraeume);
	await page.keyboard.press('Escape');
	await expect(page.locator('dialog[open]')).toHaveCount(0);
	await expect(chip).toBeFocused();

	// P9f2b Task 14: „Vergangene Wochen“ ist kein Dialog mehr, sondern der Verlauf (Unterseite).
	await expect(main.getByRole('link', { name: 'Verlauf von Jonas' })).toBeVisible();
	// P9f2b Block 1: Gewand aus dem Chip (Ansicht mit „Fertig“).
	await pruefen(
		page,
		() => main.getByRole('button', { name: /^Gewand von Jonas:/ }).click(),
		'Gewand von Jonas',
		'mittel',
		'Fertig'
	);
	await pruefen(
		page,
		async () => {
			await main.getByRole('button', { name: 'Weitere Aktionen: Jonas' }).click();
			await page.getByRole('button', { name: 'Abwesenheit eintragen', exact: true }).click();
		},
		'Abwesenheit eintragen',
		'mittel'
	);
	// Review K2: beantwortete Probe ändern (Dialog mittel), danach Fokus zurück auf „Ändern“.
	const aendern = page
		.getByRole('region', { name: 'Danach' })
		.getByRole('button', { name: /^Antwort ändern: Minis-Probe/ });
	await pruefen(page, () => aendern.click(), 'Minis-Probe', 'mittel', 'Fertig');
	await expect(aendern).toBeFocused();

	// Plan: für Familien ohne Dialoge (⋯ druckt bzw. lädt die Kalender-Datei).

	// Gesucht
	await gesucht.check();
	await pruefen(
		page,
		() =>
			main
				.getByRole('button', { name: /^Jonas übernimmt: / })
				.first()
				.click(),
		/übernehmen\?$/,
		'klein'
	);
	await expect(
		page
			.getByRole('radio', { name: /^Gesucht/ })
			.evaluate((r) => r.closest('label')?.textContent?.trim())
	).resolves.toBe(gesuchtVorher);
	await page.getByRole('radio', { name: 'Meine Wochen' }).check();
	expect(await texte(page, abschnitte)).toEqual(vorher);
});

test('Mitglied (Obermini): Dialoge auf „Meine Wochen“ und „Trotzdem eintragen“', async ({
	page
}) => {
	/*
	 * Elias meldet sich für das Begräbnis, Markus bestätigt (ohne Neuladen).
	 * „Geht nicht“ braucht eine Einteilung über „Gleich bestätigen“; dort stehen
	 * nur die fünf Vorschläge, Elias nicht. Die Rückfrage prüft darum der
	 * Seitentest (`minis.svelte.spec`).
	 */
	await direktAls(page, 'mitglied', '/minis');
	await page.getByRole('radio', { name: /^Gesucht/ }).check();
	const karte = page.getByRole('group', { name: 'Begräbnis' });
	await karte.getByRole('button', { name: /^Ich kann/ }).click();
	await expect(karte.getByText('wartet auf Bestätigung')).toBeVisible();
	await kontoWechseln(page, /Markus/);
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /Minis/ })
		.click();
	const meldung = page.getByRole('listitem').filter({ hasText: 'Elias kann beim Begräbnis' });
	await meldung.getByRole('button', { name: /^Bestätigen:/ }).click();
	await expect(meldung).toHaveCount(0);

	await kontoWechseln(page, /Mitglied ab 18/);
	await ueberAktivitaeten(page, 'Minis');
	const main = page.getByRole('main');
	await expect(page.getByRole('region', { name: 'Mein Dienst' })).toBeVisible();
	const abschnitte = ['Mein Dienst', 'Danach', /^Bitte antworten/];
	const vorher = await texte(page, abschnitte);

	await pruefen(
		page,
		() =>
			main
				.getByRole('button', { name: /^Ich kann nicht: / })
				.first()
				.click(),
		'Für diesen Gottesdienst abmelden?',
		'klein'
	);
	await pruefen(
		page,
		() => main.getByRole('button', { name: 'Wer war da? Abhaken' }).first().click(),
		/^Wer war da\?/,
		'mittel'
	);
	// „Trotzdem eintragen“: Zeitraum am Tag des Begräbnisses, Rückfrage über der Liste.
	const liste = await pruefen(
		page,
		() => main.getByRole('button', { name: 'Meine Abwesenheiten' }).click(),
		'Meine Abwesenheiten',
		'mittel',
		null
	);
	await liste.getByRole('button', { name: 'Abwesenheit eintragen', exact: true }).click();
	const eintragen = offenerDialog(page, 'Abwesenheit eintragen');
	await eintragen.getByLabel('Von').fill(tagIn(3));
	await eintragen.getByLabel('Bis').fill(tagIn(3));
	await pruefen(
		page,
		() => eintragen.getByRole('button', { name: 'Eintragen' }).click(),
		'Du bist eingeteilt',
		'klein'
	);
	await expect(liste).toBeVisible();
	await fokusIn(liste);
	await liste.getByRole('button', { name: 'Fertig' }).click();
	await expect(main.getByRole('link', { name: 'Mein Verlauf' })).toBeVisible();
	await pruefen(
		page,
		() => main.getByRole('button', { name: /^Mein Gewand:/ }).click(),
		'Dein Gewand',
		'mittel',
		'Fertig'
	);
	expect(await texte(page, abschnitte)).toEqual(vorher);
});

test('Ferien (P9f2b Block 2): Dialoge der Leitung und der Familie', async ({ page }) => {
	await direktAls(page, 'minis', '/leitung/minis');
	const main = page.getByRole('main');
	await page.getByRole('radio', { name: 'Neuer Plan' }).check();
	const ferien = main.getByRole('region', { name: 'Ferien', exact: true });
	const liste = ferien.getByRole('list', { name: 'Ferien' });
	await expect(liste.getByRole('listitem').first()).toBeVisible();
	const vorher = await ferien.innerText();

	await pruefen(
		page,
		() => ferien.getByRole('button', { name: 'Ferien ergänzen' }).click(),
		'Ferien ergänzen',
		'mittel'
	);
	const menue = async (eintrag: string) => {
		await liste
			.getByRole('button', { name: /^Weitere Aktionen: / })
			.first()
			.click();
		await page.getByRole('button', { name: eintrag, exact: true }).click();
	};
	await pruefen(page, () => menue('Bearbeiten'), 'Ferien bearbeiten', 'mittel');
	await pruefen(page, () => menue('Entfernen'), 'Ferien entfernen?', 'klein');
	await pruefen(
		page,
		() => ferien.getByRole('button', { name: 'Auf hinterlegte Ferien zurücksetzen' }).click(),
		'Ferien zurücksetzen?',
		'klein'
	);
	await pruefen(
		page,
		() => ferien.getByRole('button', { name: 'Familien nach Ferien fragen' }).click(),
		'Familien nach Ferien fragen',
		'gross'
	);
	// Nichts geändert.
	expect(await ferien.innerText()).toBe(vorher);

	// Abfrage starten, dann die Rückfrage „Abfrage beenden?“ (Abbrechen).
	await ferien.getByRole('button', { name: 'Familien nach Ferien fragen' }).click();
	await offenerDialog(page, 'Familien nach Ferien fragen')
		.getByRole('button', { name: 'Fragen' })
		.click();
	await expect(ferien.getByText(/von \d+ Familien haben geantwortet/)).toBeVisible();
	await pruefen(
		page,
		() => ferien.getByRole('button', { name: 'Abfrage beenden' }).click(),
		'Abfrage beenden?',
		'klein'
	);
	await expect(ferien.getByText('Ferien-Abfrage')).toBeVisible();

	// Familie (Mitglied): „Bist du in den Ferien weg?“ aus „Bitte antworten“, mit „Fertig“ zu.
	await kontoWechseln(page, /Mitglied ab 18/);
	await expect(page).toHaveURL(/\/$/);
	await ueberAktivitaeten(page, 'Minis');
	const zeile = page
		.getByRole('region', { name: /^Bitte antworten/ })
		.getByRole('listitem')
		.filter({ hasText: 'Ferienwochen angeben' });
	await pruefen(
		page,
		() => zeile.getByRole('button', { name: 'Antworten' }).click(),
		'Bist du in den Ferien weg?',
		'mittel',
		'Fertig'
	);
	await expect(zeile).toBeVisible();

	// Eltern (ihr-Form mit Name je Kind und „Speichern für …“): breiter als die du-Form.
	await kontoWechseln(page, /Elternteil.*Berger/);
	await expect(page).toHaveURL(/\/$/);
	await ueberAktivitaeten(page, 'Minis');
	const zeileEltern = page
		.getByRole('region', { name: /^Bitte antworten/ })
		.getByRole('listitem')
		.filter({ hasText: 'Ferienwochen angeben' });
	const eltern = await pruefen(
		page,
		() => zeileEltern.getByRole('button', { name: 'Antworten' }).click(),
		'Seid ihr in den Ferien weg?',
		'mittel',
		null
	);
	await expect(eltern.getByRole('group', { name: 'Jonas' })).toBeVisible();
	await expect(eltern.getByRole('button', { name: 'Speichern für Jonas' })).toBeVisible();
	await eltern.getByRole('button', { name: 'Fertig' }).click();
	await expect(zeileEltern).toBeVisible();
});

test('Abschied (P9f2b Block 3): Dialoge der Familie und der Leitung', async ({ page }) => {
	await direktAls(page, 'mitglied', '/minis');
	const main = page.getByRole('main');
	const menueVon = async (name: string, eintrag: string) => {
		await main.getByRole('button', { name: `Weitere Aktionen: ${name}` }).click();
		await page.getByRole('button', { name: eintrag, exact: true }).click();
	};

	// Familie (eigenes Konto): „Ich höre auf“ (mittel), Abbrechen ändert nichts.
	const vorher = await texte(page, ['Mein Dienst']);
	await pruefen(page, () => menueVon('Elias', 'Ich höre auf'), 'Ich höre auf', 'mittel');
	expect(await texte(page, ['Mein Dienst'])).toEqual(vorher);
	await menueVon('Elias', 'Ich höre auf');
	const melden = offenerDialog(page, 'Ich höre auf');
	await melden.getByLabel(/^Grund/).fill('Schule');
	await melden.getByRole('button', { name: 'Melden' }).click();
	await expect(main.getByText('Abschied gemeldet · wartet auf Bestätigung')).toBeVisible();

	// Leitung: „Abschied bestätigen?“ und „Abschied gilt nicht?“ (klein).
	await kontoWechseln(page, /Markus/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /Minis/ })
		.click();
	const weitere = main.getByRole('button', { name: /^\+ \d+ weitere$/ });
	if (await weitere.isVisible()) await weitere.click();
	const sache = main.getByRole('listitem').filter({ hasText: /Elias hört auf \(ab / });
	await pruefen(
		page,
		() => sache.getByRole('button', { name: 'Abschied von Elias bestätigen' }).click(),
		'Abschied bestätigen?',
		'klein'
	);
	await sache.getByRole('button', { name: 'Nachfragen: Abschied von Elias' }).click();
	const nachfragen = main
		.getByRole('listitem')
		.filter({ hasText: /Nachfragen · Elias hört auf \(ab / });
	await pruefen(
		page,
		() => nachfragen.getByRole('button', { name: 'Doch nicht: Abschied von Elias' }).click(),
		'Abschied gilt nicht?',
		'klein'
	);

	// Minis: „Hannah verabschieden“ (mittel), dann Elias bestätigen und „Elias kommt zurück?“ (klein).
	await page.getByRole('radio', { name: 'Minis', exact: true }).check();
	await pruefen(
		page,
		() => menueVon('Hannah', 'Verabschieden …'),
		'Hannah verabschieden',
		'mittel'
	);
	await page.getByRole('radio', { name: /^Heute/ }).check();
	if (await weitere.isVisible()) await weitere.click();
	await nachfragen.getByRole('button', { name: 'Abschied von Elias bestätigen' }).click();
	await offenerDialog(page, 'Abschied bestätigen?')
		.getByRole('button', { name: 'Abschied bestätigen' })
		.click();
	await page.getByRole('radio', { name: 'Minis', exact: true }).check();
	await main.getByRole('button', { name: 'Ehemalige (1)' }).click();
	await pruefen(page, () => menueVon('Elias', 'Kommt zurück …'), 'Elias kommt zurück?', 'klein');
	await expect(main.getByRole('button', { name: 'Ehemalige (1)' })).toBeVisible();
});
