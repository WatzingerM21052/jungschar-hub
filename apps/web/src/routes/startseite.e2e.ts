import { aufgabenOeffnen, expect, hauptnavigation, kontoWechseln, test } from '../lib/e2e-hilfen';

/*
 * Startseite seit Rework P6 (Brief §6.1): Begrüßung, nächstes Erlebnis,
 * Aufgaben kompakt (Liste erst auf Klick), Neuigkeiten, weitere Erlebnisse,
 * dahinter die Landschaft.
 */
test('Startseite: Abschnitte in der Reihenfolge des Briefs, Aufgaben-Liste zu', async ({
	page
}) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hallo, Familie Berger');
	// Design-Runde B2 (F-07): ein Badge „Testdaten ⓘ“ im Kopf statt des Satzes.
	await expect(page.getByText('alle Inhalte sind erfunden')).toHaveCount(0);
	await expect(
		page.getByRole('button', { name: 'Was heißt „Testdaten“?' }).locator('visible=true')
	).toHaveCount(1);

	const naechstes = page.getByRole('region', { name: /Als Nächstes/ });
	// Welcher Termin das ist, hängt vom Datum ab (Testdaten folgen dem echten Kalender).
	await expect(naechstes.getByRole('heading', { level: 2 })).toBeVisible();
	await expect(naechstes.getByRole('link', { name: 'Im Kalender ansehen' })).toBeVisible();
	// Gruppentermine nennen die Kinder, Pfarrtermine (z. B. Martinsfest am 11.11.) nicht.
	const fuer = naechstes.locator('.fuer');
	if (await fuer.count()) await expect(fuer).toContainText(/Lena|Jonas/);
	// P9e: die Dienst-Karte von Jonas statt der Pille (Zustand je Stichtag verschieden).
	// D3: eine Bühne, benannt nach Zeitraum bzw. nächstem Gottesdienst, darum über `.dienstkarte`.
	await expect(page.locator('.dienstkarte').getByRole('region')).toBeVisible();

	// Reihenfolge im Dokument: Nächstes, Dienst-Karte, Aufgaben, Umfragen (0052), Neuigkeiten, Weitere Erlebnisse.
	const alleNamen = await page
		.getByRole('main')
		.getByRole('region')
		.evaluateAll((liste) =>
			liste.map((el) =>
				el.closest('.dienstkarte')
					? 'Dienst-Karte'
					: (el.getAttribute('aria-label') ??
						document
							.getElementById(el.getAttribute('aria-labelledby') ?? '')
							?.textContent?.trim() ??
						'')
			)
		);
	expect(alleNamen).toHaveLength(6);
	expect(alleNamen[1]).toBe('Dienst-Karte');
	const namen = alleNamen.filter((n) => n !== 'Dienst-Karte');
	expect(namen).toHaveLength(5);
	expect(namen[0]).toMatch(/^Als Nächstes/);
	expect(namen.slice(1)).toEqual(['Aufgaben', 'Umfragen', 'Neuigkeiten', 'Weitere Erlebnisse']);

	// Aufgaben nur als Zusammenfassung, die Liste öffnet nie von selbst.
	await expect(
		page.getByRole('button', { name: /^Aufgaben: \d+ offen · 1 dringend$/ })
	).toBeVisible();
	await expect(page.getByRole('dialog')).toHaveCount(0);

	// Neuigkeiten: die Info der Leitung zuerst, dazu das frisch ausgeschriebene Lager.
	const neues = page.getByRole('region', { name: 'Neuigkeiten' });
	await expect(neues.getByRole('link').first()).toContainText('Laternen für das Martinsfest');
	await expect(neues).toContainText('Jungscharlager 2027');
	await expect(page.getByRole('region', { name: /Freiwillig/ })).toHaveCount(0);

	const erlebnisse = page.getByRole('region', { name: 'Weitere Erlebnisse' });
	await expect(erlebnisse.getByRole('link')).toHaveCount(4);
	for (const name of ['Aktivitäten', 'Galerie', 'Abenteuer-Pass', 'Ideenkiste'])
		await expect(erlebnisse.getByRole('link', { name: new RegExp('^' + name) })).toBeVisible();
	await expect(erlebnisse.getByRole('link', { name: /^Galerie/ })).toContainText(
		'Neues Album: Erntedank'
	);
});

test('Aufgaben: Liste auf Klick, nur Pflichten, Esc gibt den Fokus zurück', async ({ page }) => {
	await page.goto('/');
	const liste = await aufgabenOeffnen(page);
	await expect(liste.getByRole('link').first()).toContainText('Notfallkarte von Jonas ausfüllen');
	await expect(liste).toContainText('Neue Info der Füchse lesen');
	// Freiwilliges steht nie unter den Aufgaben.
	await expect(liste).not.toContainText('Jungscharlager');
	await page.keyboard.press('Escape');
	await expect(liste).toHaveCount(0);
	await expect(page.getByRole('button', { name: /^Aufgaben:/ })).toBeFocused();
});

test('Info über die Aufgaben öffnen und „Gelesen“ tippen: Aufgabe erledigt', async ({ page }) => {
	await page.goto('/');
	const zeile = page.getByRole('button', { name: /^Aufgaben:/ });
	const vorher = Number((await zeile.getAttribute('aria-label'))!.match(/(\d+) offen/)![1]);
	const liste = await aufgabenOeffnen(page);
	await liste.getByRole('link', { name: /Neue Info der Füchse lesen/ }).click();
	// 6.12.: eine Neuigkeiten-Seite mit „Alle“; nur „Gelesen“ zählt, nicht das Öffnen.
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Neuigkeiten');
	await expect(page.getByRole('radio', { name: 'Alle' })).toBeChecked();
	await expect(page.getByText('marmeladeglas', { exact: false }).first()).toBeVisible();
	await page.getByRole('button', { name: 'Gelesen', exact: true }).click();
	await expect(page.getByText('Als gelesen markiert.')).toBeVisible();
	await hauptnavigation(page).getByRole('link', { name: 'Start', exact: true }).first().click();
	await expect(zeile).toHaveAccessibleName(new RegExp('^Aufgaben: ' + (vorher - 1) + ' offen'));
	const wieder = await aufgabenOeffnen(page);
	await expect(wieder.getByRole('link', { name: /Neue Info der Füchse lesen/ })).toHaveCount(0);
});

test('Sophie: nächster Dienst, Minis-Karte mit Vertretung, keine Infos', async ({ page }) => {
	await page.goto('/');
	await kontoWechseln(page, /Jugendliche\*r/);
	const naechstes = page.getByRole('region', { name: /Dein nächster Dienst/ });
	await expect(naechstes).toBeVisible();
	await expect(naechstes.getByRole('link', { name: 'Zu den Dienstwochen' })).toBeVisible();
	const erlebnisse = page.getByRole('region', { name: 'Weitere Erlebnisse' });
	await expect(erlebnisse.getByRole('link').first()).toContainText('Minis');
	await expect(erlebnisse.getByRole('link', { name: /^Minis/ })).toContainText(
		/such(t|en) eine Vertretung/
	);
	await expect(erlebnisse.getByRole('link', { name: /Abenteuer-Pass/ })).toHaveCount(0);
	// Infos der Leitung gehen nur an Eltern-Konten.
	const neues = page.getByRole('region', { name: 'Neuigkeiten' });
	await expect(neues).toContainText('Jungscharlager 2027');
	await expect(neues).not.toContainText('Info der');
});

test('„Alle Neuigkeiten“ führt zur Liste, „Start“ bleibt aktiv', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: 'Alle Neuigkeiten' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Neuigkeiten');
	// 6.12.: Zeitleiste mit einer Liste je Monat; die neueste Info steht oben.
	const liste = page.getByRole('main').locator('.neuigkeiten');
	await expect(liste.getByRole('listitem').first()).toContainText('Laternen für das Martinsfest');
	await expect(liste.getByRole('link', { name: /Neues Album.*Erntedank/ })).toBeVisible();
	// Kein Album „Nur wer dabei war“ und nichts, was älter als 30 Tage ist.
	await expect(liste).not.toContainText('Jungschar-Start');
	await expect(liste).not.toContainText('Lager 2026');
	await expect(
		hauptnavigation(page).getByRole('link', { name: 'Start', exact: true })
	).toHaveAttribute('aria-current', 'page');
	await page.getByRole('link', { name: 'Zurück zum Start' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');
});

test('Landschaft: nur Dekoration, folgt der Tageszeit, bei reduzierter Bewegung still', async ({
	page
}) => {
	await page.goto('/');
	const landschaft = page.locator('.landschaft');
	await expect(landschaft).toHaveAttribute('aria-hidden', 'true');
	await expect(landschaft).toHaveCSS('pointer-events', 'none');
	await expect(landschaft).toHaveAttribute(
		'data-tageszeit',
		/^(morgen|vormittag|nachmittag|abend|nacht)$/
	);
	const animationen = () =>
		page
			.locator('.landschaft svg *, main .raster > *')
			.evaluateAll((liste) => [...new Set(liste.map((el) => getComputedStyle(el).animationName))]);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	expect(await animationen()).toEqual(['none']);
});

test('Hauptnavigation führt zum Kalender und markiert ihn aktiv', async ({ page }) => {
	await page.goto('/');
	const nav = page.getByRole('navigation', { name: 'Hauptnavigation' }).locator('visible=true');
	await nav.getByRole('link', { name: 'Kalender' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kalender');
	await expect(nav.getByRole('link', { name: 'Kalender' })).toHaveAttribute('aria-current', 'page');
});

test('Handy zeigt die untere Leiste, PC die Seitenleiste', async ({ page }, info) => {
	await page.goto('/');
	const sichtbareNav = page
		.getByRole('navigation', { name: 'Hauptnavigation' })
		.locator('visible=true');
	await expect(sichtbareNav).toHaveCount(1);
	if (info.project.name === 'handy') {
		await expect(sichtbareNav.getByRole('link')).toHaveCount(4);
	} else {
		// Seit Rework P4 reine Navigation, Hilfe steht im Profilmenü und im Footer.
		await expect(sichtbareNav.getByRole('link', { name: 'Kalender' })).toBeVisible();
		await expect(sichtbareNav.getByRole('link', { name: /Hilfe/ })).toHaveCount(0);
	}
});

for (const pfad of [
	'/',
	'/neuigkeiten',
	'/kalender',
	'/minis',
	'/galerie',
	'/fundbuero',
	'/leitung',
	'/leitung/gruppe',
	'/leitung/gruppe/k-anna-k',
	'/leitung/minis',
	'/leitung/aktionen',
	'/leitung/verwaltung',
	'/mehr/infos',
	'/mehr/pass',
	'/mehr/kinder',
	'/mehr/kinder/anmelden',
	'/mehr/kinder/k-lena',
	'/mehr/kinder/k-jonas',
	'/mehr',
	'/aktivitaeten',
	'/aktionen',
	'/aktionen/lager-2027',
	'/spiele',
	'/hilfe',
	'/einstellungen',
	'/einloggen'
]) {
	test(`${pfad} scrollt nicht seitwärts`, async ({ page }) => {
		await page.goto(pfad);
		await page.locator('h1').first().waitFor();
		const breiter = await page.evaluate(
			() => document.documentElement.scrollWidth > window.innerWidth
		);
		expect(breiter).toBe(false);
	});
}

test('Paket 3: Filter steht in der Adresse und bleibt beim Neuladen', async ({ page }) => {
	await page.goto('/neuigkeiten?filter=aktionen');
	await expect(page.getByRole('radio', { name: 'Aktionen' })).toBeChecked();
	await page.getByRole('radio', { name: 'Infos der Leitung' }).check();
	await expect(page).toHaveURL(/\/neuigkeiten\?filter=infos$/);
	await page.getByRole('radio', { name: 'Alle' }).check();
	await expect(page).toHaveURL(/\/neuigkeiten$/);
});
