import type { Page } from '@playwright/test';
import {
	alsAnsicht,
	alsLeitung,
	amHandy,
	angemeldetAls,
	expect,
	filterAufklappen,
	hauptnavigation,
	leisteAufklappen,
	kontoWechseln,
	test,
	ueberMehr,
	zumStammblatt,
	waehle
} from '../lib/e2e-hilfen';

/*
 * GL zugleich Elternteil (Entscheidung 23.10./30.10.2026): Katrin (GL Füchse)
 * ist Bens Mutter. Ein Konto, beide Rollen, kein Umschalter: Leitungsraum und
 * „Meine Kinder“ stehen nebeneinander, das Protokoll trennt die Rollen. Ohne
 * Neuladen zwischen den Konten (`page.goto` setzt den Zustand zurück).
 */
const bereiche = (page: Page) => page.getByRole('region', { name: 'Deine Bereiche' });
// Rework P7: „Meine Kinder“ ist eine Kachel bei den Bereichen, kein eigener Abschnitt mehr.
const meineKinder = (page: Page) =>
	page.getByRole('region', { name: 'Deine Bereiche' }).getByRole('link', { name: /^Meine Kinder/ });

async function aufklappen(page: Page, titel: string) {
	const abschnitt = page
		.locator('.abschnitt')
		.filter({ has: page.getByText(titel, { exact: true }) });
	await expect(abschnitt).toBeVisible();
	const zu = await abschnitt.evaluate((el) => el instanceof HTMLDetailsElement && !el.open);
	if (zu) await abschnitt.locator('summary').click();
}

async function zumLeitungsraum(page: Page) {
	await hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
}

/** Vom Leitungsraum ins Stammblatt von Ben (Leitungssicht). */
async function zuBenAlsLeitung(page: Page, gruppenRadio = false) {
	await bereiche(page)
		.getByRole('link', { name: gruppenRadio ? /^Gruppen/ : /^Gruppe Füchse/ })
		.click();
	if (gruppenRadio) await page.getByRole('radio', { name: 'Füchse', exact: true }).check();
	await page.getByRole('radio', { name: /^Kinder \(/ }).check();
	await zumStammblatt(page, 'Ben');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ben Huber');
}

/**
 * Angemeldet bleibt Katrin: Seit Rework P4 steht das Konto im Kopf des
 * Profilmenüs (am PC wie am Handy), nicht in der Kopfleiste (Brief §5.3).
 */
async function katrinAngemeldet(page: Page) {
	await expect(page.getByRole('banner').locator('visible=true')).not.toContainText('Katrin');
	await angemeldetAls(page, 'Leitung Füchse');
}

test('Leitungsraum → Meine Kinder → Ben → zurück, ohne Umleitung (Kette 1)', async ({ page }) => {
	await alsLeitung(page);
	await expect(meineKinder(page)).toBeVisible();
	await meineKinder(page).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Meine Kinder');
	await expect(page).toHaveURL(/\/mehr\/kinder$/);
	await katrinAngemeldet(page);
	await expect(hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' })).toBeVisible();

	// Als Elternteil: Ben ist bearbeitbar wie für Eltern.
	await page
		.getByRole('main')
		.getByRole('link', { name: /^Ben Huber/ })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ben Huber');
	await expect(page).toHaveURL(/\/mehr\/kinder\/k-ben$/);
	await aufklappen(page, 'Erlaubnisse');
	await expect(page.getByRole('button', { name: 'Erlaubnisse bearbeiten' })).toBeVisible();
	await katrinAngemeldet(page);

	await zumLeitungsraum(page);
	await expect(page).toHaveURL(/\/leitung$/);
	await katrinAngemeldet(page);
	if (!amHandy(page)) {
		await expect(
			hauptnavigation(page).getByRole('link', { name: 'Mein Bereich', exact: true })
		).toBeVisible();
		await leisteAufklappen(page);
		await expect(hauptnavigation(page).getByRole('link', { name: 'Meine Kinder' })).toBeVisible();
	}
});

test('Stammblatt Ben im Leitungsraum: Hinweis „dein Kind“, kein Vorschlag, Link zu Meine Kinder', async ({
	page
}) => {
	await alsLeitung(page);
	await zuBenAlsLeitung(page);
	await expect(
		page.getByText(
			'Ben ist dein Kind. Erlaubnisse, Einwilligungen, Notfallkarte und Vorschläge regelst du als Elternteil unter „Meine Kinder“.'
		)
	).toBeVisible();
	// Alle Abschnitte offen (am Handy aufgeklappt), damit „kein Vorschlag“ wirklich etwas prüft.
	for (const titel of ['Erlaubnisse', 'Notfallkarte', 'Hinweis für die Leitung'])
		await aufklappen(page, titel);
	await expect(page.getByRole('button', { name: 'Hinweis bearbeiten' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Vorschlag machen' })).toHaveCount(0);

	await page.getByRole('link', { name: 'Zu Meine Kinder' }).click();
	await expect(page).toHaveURL(/\/mehr\/kinder\/k-ben$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ben Huber');
	await aufklappen(page, 'Erlaubnisse');
	await expect(page.getByRole('button', { name: 'Erlaubnisse bearbeiten' })).toBeVisible();
});

test('Kalender: „Meine Kinder“ zeigt nur Termine der Füchse (Kette 5)', async ({ page }) => {
	await alsLeitung(page);
	await hauptnavigation(page).getByRole('link', { name: 'Kalender' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kalender');
	const von = page.getByLabel('Termine von');
	const gruppen = () =>
		page
			.locator('.tage li.zeile')
			.evaluateAll((zeilen) =>
				zeilen.map((z) => [...z.classList].find((c) => c.startsWith('gruppe-')))
			);

	// „Alle“: auch Minis (bis 13.12. für jeden Stichtag vorhanden).
	await expect(page.locator('.tage li.zeile.gruppe-minis').first()).toBeVisible();

	await filterAufklappen(page);
	await waehle(von, 'Meine Kinder');
	await expect(page.locator('.tage li.zeile.gruppe-minis')).toHaveCount(0);
	await expect(page.locator('.tage li.zeile.gruppe-fuechse').first()).toBeVisible();
	// Dazu der Elternabend der Füchse (F2): er betrifft die Eltern von Ben.
	const sichtbar = new Set(await gruppen());
	sichtbar.delete('gruppe-eltern');
	expect(sichtbar).toEqual(new Set(['gruppe-fuechse']));

	await waehle(von, 'Alle');
	await expect(page.locator('.tage li.zeile.gruppe-minis').first()).toBeVisible();
});

test('Protokoll trennt die Rolle: Abholung als Katrin, Eltern-Aktion als Familie Huber (Kette 7)', async ({
	page
}) => {
	await alsLeitung(page);
	await zuBenAlsLeitung(page);
	// Am PC ist die Abholung beim Laden offen und protokolliert, am Handy beim Aufklappen.
	await aufklappen(page, 'Abholung');

	await page.getByRole('link', { name: 'Zu Meine Kinder' }).click();
	await expect(page).toHaveURL(/\/mehr\/kinder\/k-ben$/);
	await aufklappen(page, 'Erlaubnisse');
	await page.getByRole('button', { name: 'Erlaubnisse bearbeiten' }).click();
	const dialog = page.getByRole('dialog', { name: 'Erlaubnisse für Ben' });
	await dialog
		.getByRole('radiogroup', { name: 'Mit dem Rad' })
		.getByRole('radio', { name: 'Nein' })
		.check();
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByRole('status').getByText('Erlaubnisse gespeichert.')).toBeVisible();

	await kontoWechseln(page, /Theresa/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await zuBenAlsLeitung(page, true);
	await page.getByRole('button', { name: 'Weitere Aktionen: Ben', exact: true }).click();
	await page.getByRole('button', { name: 'Protokoll ansehen', exact: true }).click();
	await expect(page).toHaveURL(/\/leitung\/verwaltung\/protokoll\?kind=k-ben/);
	const verlauf = page.getByRole('region', { name: 'Verlauf' });
	await expect(
		verlauf.getByText(/Katrin hat die Abholung von Ben Huber \(Füchse\) angesehen\./)
	).toHaveCount(1);
	await expect(verlauf.getByText(/^Familie Huber hat /)).toHaveCount(1);
	await expect(verlauf.getByText(/Familie Huber hat die Abholung/)).toHaveCount(0);
	await expect(verlauf.getByText(/Katrin hat die Daten von Ben/)).toHaveCount(0);
});

test('Rolle nehmen: Katrin behält „Meine Kinder“ mit Ben, Leitungsraum „Kein Zugriff“ (Kette 8)', async ({
	page
}) => {
	await alsAnsicht(page, /Theresa/);
	await bereiche(page)
		.getByRole('link', { name: /^Verwaltung/ })
		.click();
	await page.getByRole('radio', { name: 'Leitung', exact: true }).check();
	await page.getByRole('button', { name: 'Weitere Aktionen: Katrin', exact: true }).click();
	await page.getByRole('button', { name: 'Rolle nehmen…', exact: true }).click();
	await page
		.getByRole('dialog', { name: 'Katrin die Rolle nehmen?' })
		.getByRole('button', { name: 'Rolle nehmen' })
		.click();

	await kontoWechseln(page, /Katrin/);
	await expect(page.getByText('Kein Zugriff')).toBeVisible();
	await expect(
		page.getByText('Deine Kinder findest du weiter unter „Meine Kinder“.')
	).toBeVisible();
	// Navigation wie bei Eltern: „Start“ statt „Leitungsraum“, am PC die Kategorie „Mein Bereich“.
	await expect(hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' })).toHaveCount(0);
	if (amHandy(page)) {
		await expect(hauptnavigation(page).getByRole('link', { name: 'Start' })).toBeVisible();
	} else {
		await expect(
			hauptnavigation(page).getByRole('link', { name: 'Mein Bereich', exact: true })
		).toBeVisible();
	}

	await page.getByRole('link', { name: 'Zu Meine Kinder' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Meine Kinder');
	await expect(page.getByRole('main').getByRole('link', { name: /^Ben Huber/ })).toBeVisible();
});

test('Kontowechsel auf einer Familienseite zu Theresa: keine Kinder von Huber (Kette 3)', async ({
	page
}) => {
	await alsLeitung(page);
	await ueberMehr(page, 'Meine Kinder');
	await expect(page.getByRole('main').getByRole('link', { name: /^Ben Huber/ })).toBeVisible();

	await kontoWechseln(page, /Theresa/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await expect(meineKinder(page)).toHaveCount(0);
	if (amHandy(page)) {
		await hauptnavigation(page).getByRole('link', { name: 'Menü' }).click();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Menü');
		await expect(page.getByRole('main').getByRole('link', { name: /Meine Kinder/ })).toHaveCount(0);
	} else {
		await leisteAufklappen(page);
		await expect(hauptnavigation(page).getByRole('link', { name: 'Mein Bereich' })).toHaveCount(0);
		await expect(hauptnavigation(page).getByRole('link', { name: 'Meine Kinder' })).toHaveCount(0);
	}
	await expect(page.getByText(/Ben Huber/)).toHaveCount(0);
});

test('390 px: Leitungsraum und Stammblatt Ben scrollen nicht seitwärts', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	const breiter = () =>
		page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
	await alsLeitung(page);
	await expect(meineKinder(page)).toBeVisible();
	expect(await breiter()).toBe(false);
	await zuBenAlsLeitung(page);
	await expect(page.getByRole('link', { name: 'Zu Meine Kinder' })).toBeVisible();
	expect(await breiter()).toBe(false);
});

test('Paket 3: Katrin öffnet „Neuigkeiten“ im Familienbereich und liest die Info der Füchse', async ({
	page
}) => {
	await alsLeitung(page);
	// Wie `ueberMehr`; Menüpunkt und Seite heißen seit dem Struktur-Audit „Neuigkeiten“.
	if (amHandy(page)) {
		await hauptnavigation(page).getByRole('link', { name: 'Menü' }).click();
		await page
			.getByRole('main')
			.getByRole('link', { name: /^Neuigkeiten/ })
			.click();
	} else {
		await leisteAufklappen(page);
		await hauptnavigation(page).getByRole('link', { name: 'Neuigkeiten', exact: true }).click();
	}
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Neuigkeiten');
	await expect(page.getByRole('radio', { name: 'Alle' })).toBeChecked();
	await expect(page.getByText(/leeres Marmeladeglas/)).toBeVisible();
});
