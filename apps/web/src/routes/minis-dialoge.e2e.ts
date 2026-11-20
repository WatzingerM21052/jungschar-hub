import type { Locator, Page } from '@playwright/test';
import { direktAls, expect, test } from '../lib/e2e-hilfen';

/**
 * Rework P9f2b T0h (Spez. §0b.4): Jeder Minis-Dialog hat eine feste Größe
 * (klein/mittel/groß) und nichts steht seitlich über – am Handy (390 px) wie
 * am PC (1440 px). Jeder Dialog wird über die echte Oberfläche geöffnet,
 * geprüft und mit „Abbrechen“, „Fertig“ oder „Schließen“ wieder geschlossen;
 * danach hat sich nichts geändert. Der Demo-Zustand lebt nur im Tab, darum
 * wird zwischen den Schritten nie neu geladen.
 *
 * Spätere Blöcke ergänzen hier ihre Dialoge (Gewand, Ferien, Abschied).
 */

/**
 * Der offene Dialog mit diesem Titel. Bei verschachtelten Dialogen hilft die
 * DOM-Reihenfolge nicht (eine Rückfrage kann vor dem Dialog darunter stehen),
 * darum über den Namen; ohne Namen der letzte offene.
 */
const offenerDialog = (page: Page, name?: string | RegExp) =>
	name === undefined
		? page.locator('dialog[open]').last()
		: page.locator('dialog[open]').filter({ has: page.locator('h2', { hasText: name }) });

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
 * schließt ihn mit dem Knopf `schliessen`. Gibt den Dialog zurück, solange er
 * offen ist, wenn `offenLassen` gesetzt ist (für verschachtelte Dialoge).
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
		await d.getByRole('button', { name: schliessen, exact: true }).first().click();
		await expect(page.locator('dialog[open]')).toHaveCount(anzahl - 1);
	}
	return d;
}

/**
 * Nach einer Folge-Rückfrage: Ist der Dialog darunter noch offen, mit
 * „Fertig“ schließen (manche Dialoge machen der Rückfrage Platz).
 */
async function schliessenFallsOffen(page: Page, name: string) {
	const d = page.getByRole('dialog', { name, exact: true });
	if (await d.isVisible()) await d.getByRole('button', { name: 'Fertig' }).click();
	await expect(d).toBeHidden();
}

test('Leitung: alle Dialoge auf Heute, Plan, Neuer Plan, Minis', async ({ page }) => {
	await direktAls(page, 'minis', '/leitung/minis');
	const main = page.getByRole('main');
	const heute = page.getByRole('radio', { name: /^Heute/ });
	await expect(heute).toBeVisible();
	const heuteVorher = await heute.evaluate((r) => r.closest('label')?.textContent?.trim());
	const knopf = (name: string | RegExp) => main.getByRole('button', { name }).first();

	// Heute
	await pruefen(page, () => knopf(/^Abhaken: Wer war da/).click(), /^Wer war da\?/, 'mittel');
	await pruefen(page, () => knopf(/^Bestätigen: /).click(), 'Vertretung bestätigen?', 'klein');
	await pruefen(page, () => knopf(/^Ablehnen: /).click(), 'Übernahme ablehnen?', 'klein');
	await knopf(/^\+ \d+ weitere$/).click();
	await pruefen(
		page,
		() => knopf(/^Jemanden eintragen für /).click(),
		/^Wer übernimmt für .+\?$/,
		'mittel'
	);
	const demnaechst = page.getByRole('region', { name: 'Demnächst' });
	const neu = async (eintrag: string) => {
		await demnaechst.getByRole('button', { name: 'Neu', exact: true }).click();
		await demnaechst.getByRole('button', { name: eintrag }).click();
	};
	await pruefen(page, () => neu('Extra-Dienst eintragen'), 'Extra-Dienst eintragen', 'gross');
	await pruefen(page, () => neu('Probe oder Mini-Stunde ansetzen'), 'Probe ansetzen', 'mittel');
	// Ein Extra-Dienst aus „Demnächst“, darin die Rückfrage „Absagen“ (verschachtelt).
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
	await schliessenFallsOffen(page, 'Begräbnis');
	await pruefen(
		page,
		() => demnaechst.getByRole('button', { name: /^Minis-Probe · / }).click(),
		'Minis-Probe',
		'mittel',
		'Fertig'
	);
	await expect(
		demnaechst.getByRole('button', { name: /^Begräbnis · 14:00, 0 von 2$/ })
	).toBeVisible();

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
	await pruefen(
		page,
		() => knopf('Startwoche und Anzahl der Wochen ändern').click(),
		'Zeitraum ändern',
		'mittel'
	);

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
		() => menue('Wann kann Elias nicht?'),
		'Wann kann Elias nicht?',
		'mittel',
		'Schließen'
	);

	// Nichts geändert: dieselbe Zahl an „Heute (n)“.
	await expect(
		page
			.getByRole('radio', { name: /^Heute/ })
			.evaluate((r) => r.closest('label')?.textContent?.trim())
	).resolves.toBe(heuteVorher);
});

test('Familie: alle Dialoge auf Meine Wochen, Plan, Gesucht', async ({ page }) => {
	await direktAls(page, 'eltern', '/minis');
	const main = page.getByRole('main');
	const gesucht = page.getByRole('radio', { name: /^Gesucht/ });
	await expect(gesucht).toBeVisible();
	const gesuchtVorher = await gesucht.evaluate((r) => r.closest('label')?.textContent?.trim());

	const chip = main.getByRole('button', { name: 'Wann Jonas nicht kann' });
	const chipVorher = await chip.textContent();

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
	const zeitraeume = await pruefen(
		page,
		() => main.getByRole('button', { name: 'Wann Jonas nicht kann' }).click(),
		'Wann Jonas nicht kann',
		'mittel',
		null
	);
	await pruefen(
		page,
		() => zeitraeume.getByRole('button', { name: 'Zeitraum eintragen' }).click(),
		'Zeitraum eintragen',
		'mittel'
	);
	// Der Zeitraum-Dialog bleibt unter „Zeitraum eintragen“ offen; darin die Rückfrage „Löschen“.
	await expect(zeitraeume).toBeVisible();
	await pruefen(
		page,
		() =>
			zeitraeume
				.getByRole('button', { name: /^Zeitraum .* löschen$/ })
				.first()
				.click(),
		'Zeitraum löschen?',
		'klein'
	);
	await schliessenFallsOffen(page, 'Wann Jonas nicht kann');
	await pruefen(
		page,
		() => main.getByRole('button', { name: 'Vergangene Wochen von Jonas' }).click(),
		'Vergangene Wochen von Jonas',
		'mittel',
		'Fertig'
	);
	await pruefen(
		page,
		async () => {
			await main.getByRole('button', { name: 'Weitere Aktionen: Jonas' }).click();
			await page.getByRole('button', { name: 'Kann nicht eintragen' }).click();
		},
		'Zeitraum eintragen',
		'mittel'
	);
	await expect(chip).toHaveText(chipVorher!);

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
});
