/** Gemeinsame Schritte für die Playwright-Tests (nur Tests, nie von der App importiert). */
import { expect as basisExpect, test as basis, type Locator, type Page } from '@playwright/test';
import { ANMELDUNG_SCHLUESSEL } from '#lib/demo/anmeldung.ts';
import type { Ansicht } from '#lib/demo/konten.ts';
import { demoStichtag } from '#lib/demo/termine.ts';

/**
 * Feste Uhr: Ohne Angabe läuft jeder Test am letzten Testtag (12.12.2026,
 * 10 Uhr), wie die Unit-Tests. Danach dreht die Demo ihre Daten im
 * 8-Wochen-Kreis, und Erwartungen wie „Herbstausflug steht im Archiv“ hingen
 * sonst vom echten Kalender ab (13.12.: drei Tests rot, nur wegen des Datums).
 *
 * Probelauf an einem anderen Tag: `E2E_DATUM=2027-03-01 npx playwright test`
 * stellt die Uhr im Browser (und in `baldIso`) auf diesen Tag. So lässt sich
 * prüfen, ob die Demo nach dem Ende der Testdaten weiterläuft.
 */
const E2E_DATUM = process.env.E2E_DATUM || '2026-12-12';

/**
 * Wie `test` aus Playwright, aber bei jedem Seitenaufruf als Elternteil
 * angemeldet (wie vor Paket 1b). So setzt `page.goto` die Rolle wie bisher
 * auf Elternteil zurück. Das gilt für jeden Dokument-Laden, auch `page.reload()` —
 * Tests, die Persistenz über ein Neuladen oder einen abgemeldeten Zustand prüfen
 * wollen, müssen daher `@playwright/test` direkt nutzen, nicht dieses `test`.
 * Tests der Anmeldeseite nutzen `@playwright/test` direkt.
 */
export const test = basis.extend<{ raumAnsicht: string }>({
	/**
	 * Ansicht des Leitungsraums (Design-Werkstatt). Die älteren Abläufe gehen über
	 * „Deine Bereiche“ der Ansicht „Klassisch“; leitungsraum.e2e.ts prüft die anderen
	 * mit `test.use({ raumAnsicht: 'uebersicht' })`.
	 */
	raumAnsicht: ['klassisch', { option: true }],
	page: async ({ page, raumAnsicht }, nutzen) => {
		if (E2E_DATUM) await page.clock.setFixedTime(new Date(`${E2E_DATUM}T10:00:00`));
		await page.addInitScript(
			([k]) => sessionStorage.setItem(k, JSON.stringify('eltern')),
			[ANMELDUNG_SCHLUESSEL]
		);
		await page.addInitScript((a) => {
			const k = 'jh.design.leitungsraum';
			if (localStorage.getItem(k) === null) localStorage.setItem(k, a);
		}, raumAnsicht);
		await nutzen(page);
	}
});
export const expect = basisExpect;

/**
 * P0b: Seiten direkt als eine bestimmte Ansicht aufrufen (z. B. 'minis' für
 * Markus). Der Rahmen meldet bei jedem Laden als Elternteil an, dieses
 * Init-Script läuft danach und gilt auch nach einem Neuladen.
 */
export async function direktAls(page: Page, ansicht: Ansicht, pfad: string) {
	await page.addInitScript(
		([k, a]) => sessionStorage.setItem(k, JSON.stringify(a)),
		[ANMELDUNG_SCHLUESSEL, ansicht]
	);
	await page.goto(pfad);
}

export const amHandy = (page: Page) => (page.viewportSize()?.width ?? 0) < 960;
/** Am Handy starten die Filter der Listen zugeklappt (23.12.), am PC stehen sie offen da. */
export async function filterAufklappen(page: Page) {
	const knopf = page.getByRole('main').getByRole('button', { name: /^Filter( \d+ aktiv)?$/ });
	if ((page.viewportSize()?.width ?? 0) < 720) await knopf.click();
}
export const hauptnavigation = (page: Page) =>
	page.getByRole('navigation', { name: 'Hauptnavigation' }).locator('visible=true');

/** PC-Seitenleiste: Offen ist nur die Kategorie der Seite (24.12.). Öffnet auch alle anderen. */
export async function leisteAufklappen(page: Page) {
	if (amHandy(page)) return;
	const pfeile = hauptnavigation(page).getByRole('button', { name: / aufklappen$/ });
	await expect(hauptnavigation(page)).toBeVisible();
	while (await pfeile.count()) await pfeile.first().click();
}

/** Das Profilbild rechts in der Kopfleiste (Rework P4), nur das sichtbare. */
export const profilbild = (page: Page) => page.getByRole('button', { name: 'Profilmenü öffnen' });

/** Die Glocke links neben dem Profilbild (Rework P5); der Name sagt, ob Ungelesenes da ist. */
export const glocke = (page: Page) => page.getByRole('button', { name: /^Benachrichtigungen/ });

/** Glocke öffnen: am PC Panel, am Handy Bottom Sheet, beide `dialog` „Benachrichtigungen“. */
export async function glockeOeffnen(page: Page) {
	await glocke(page).click();
	const panel = page.getByRole('dialog', { name: 'Benachrichtigungen' });
	await expect(panel).toBeVisible();
	return panel;
}

/**
 * Aufgaben-Liste der Startseite öffnen (Rework P6): am PC ein Dialog, am Handy
 * ein Bottom Sheet, beide `dialog` „Aufgaben“. Die Liste öffnet nie von selbst.
 */
export async function aufgabenOeffnen(page: Page) {
	await page.getByRole('button', { name: /^Aufgaben:/ }).click();
	const liste = page.getByRole('dialog', { name: 'Aufgaben' });
	await expect(liste).toBeVisible();
	return liste;
}

/** Das geöffnete Profilmenü: am PC Dropdown (`menu`), am Handy Bottom Sheet (`dialog`). */
export const profilMenue = (page: Page) =>
	amHandy(page)
		? page.getByRole('dialog', { name: 'Profilmenü' })
		: page.getByRole('menu', { name: 'Profilmenü' });

/** Profilmenü über das Profilbild öffnen (Rework P4). */
export async function profilMenueOeffnen(page: Page) {
	await profilbild(page).click();
	await expect(profilMenue(page)).toBeVisible();
	return profilMenue(page);
}

/**
 * Ein Punkt im geöffneten Profilmenü: am PC ein `menuitem`, am Handy ein Link
 * bzw. (Ansicht wechseln, Ausloggen) ein Knopf. Ein Text gilt exakt.
 */
export function profilPunkt(page: Page, name: string | RegExp, art: 'link' | 'button' = 'link') {
	const optionen = { name, exact: typeof name === 'string' };
	return amHandy(page)
		? profilMenue(page).getByRole(art, optionen)
		: profilMenue(page).getByRole('menuitem', optionen);
}

/**
 * Wer angemeldet ist, steht seit Rework P4 im Kopf des Profilmenüs (Name,
 * Kontoart · Zusatz, E-Mail). Öffnen, Text prüfen, mit Esc wieder schließen.
 */
export async function angemeldetAls(page: Page, text: string) {
	await profilMenueOeffnen(page);
	await expect(page.locator('.profil-kopf').locator('visible=true')).toContainText(text);
	await page.keyboard.press('Escape');
	await expect(profilbild(page)).toHaveAttribute('aria-expanded', 'false');
}

/** Über das Profilmenü zu einem Punkt, z. B. Einstellungen oder Hilfe (Rework P4). */
export async function ueberProfilMenue(page: Page, punkt: string, ueberschrift = punkt) {
	await profilMenueOeffnen(page);
	await profilPunkt(page, punkt).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(ueberschrift);
}

/** Ausloggen über das Profilmenü (Rework P4, am PC wie am Handy). */
export async function ausloggen(page: Page) {
	await profilMenueOeffnen(page);
	await profilPunkt(page, 'Ausloggen', 'button').click();
}

/**
 * Konto wechseln wie in der Testversion (Rework P4): Profilbild → „Ansicht
 * wechseln“ → Radio im Dialog, am PC wie am Handy. Ohne Neuladen, damit der
 * Demo-Zustand bleibt. `click` statt `check`: Der Dialog schließt sofort nach
 * der Wahl, das Radio ist danach nicht mehr im Dokument.
 */
export async function kontoWechseln(page: Page, konto: RegExp) {
	await profilMenueOeffnen(page);
	await profilPunkt(page, /^Ansicht wechseln/, 'button').click();
	await page
		.getByRole('dialog', { name: 'Ansicht wechseln (Testversion)' })
		.getByRole('radio', { name: konto })
		.click();
}

/** Als Leiter*in anmelden: Der Wechsel führt in den Leitungsraum. */
export async function alsLeitung(page: Page) {
	await page.goto('/');
	await kontoWechseln(page, /Katrin/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
}

/** In eine Leitungsstufe wechseln (Testversion): Verantwortliche oder Admin. */
export async function alsAnsicht(page: Page, konto: RegExp) {
	await page.goto('/');
	await kontoWechseln(page, konto);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
}

/** Zurück zum Elternkonto: Der Wechsel führt zur Startseite der Familie. */
export async function zurStartseite(page: Page) {
	await kontoWechseln(page, /Elternteil.*Berger/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');
}

/** Regulärer Ausdruck für den Anfang eines Linknamens (Menüzeilen tragen dahinter einen Hinweis). */
const beginntMit = (text: string) => new RegExp('^' + text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

/**
 * Kategorien mit nur einem Punkt: Am PC führt der Kategoriename direkt hin,
 * der Punkt selbst steht nicht in der Seitenleiste (Rework P3).
 */
const einzelnAmPc: Record<string, string> = { 'Meine Daten': 'Mein Bereich' };

/**
 * In der App zu einem Punkt im Menü (Name bleibt aus der Zeit von „Mehr“).
 * Am Handy über „Menü“ und die Zeile in `main`, am PC direkt in der Seitenleiste.
 */
/** `ueberschrift`, wenn die Seite anders heißt als der Punkt (Ideenkiste → Spielesammlung). */
export async function ueberMehr(page: Page, ziel: string, ueberschrift = ziel) {
	if (amHandy(page)) {
		await hauptnavigation(page).getByRole('link', { name: 'Menü' }).click();
		await page
			.getByRole('main')
			.getByRole('link', { name: beginntMit(ziel) })
			.click();
	} else {
		await leisteAufklappen(page);
		await hauptnavigation(page)
			.getByRole('link', { name: einzelnAmPc[ziel] ?? ziel, exact: true })
			.click();
	}
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(ueberschrift);
}

/** Als Leitung zu einem Werkzeug (am Handy über „Menü“). */
export async function ueberMehrAlsLeitung(page: Page, ziel: string, ueberschrift = ziel) {
	await alsLeitung(page);
	await ueberMehr(page, ziel, ueberschrift);
}

/**
 * Am Handy zu Aktionen oder Minis über „Aktivitäten“ (Rework P2), am PC direkt
 * in der Seitenleiste.
 */
export async function ueberAktivitaeten(page: Page, ziel: 'Aktionen' | 'Minis') {
	if (amHandy(page)) {
		await hauptnavigation(page).getByRole('link', { name: 'Aktivitäten' }).click();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aktivitäten');
		await page
			.getByRole('main')
			.getByRole('link', { name: beginntMit(ziel) })
			.click();
	} else {
		await leisteAufklappen(page);
		// exakt: sonst träfe „Minis“ auch den Minis-Dienstplan der Leitung (Rework P3).
		await hauptnavigation(page).getByRole('link', { name: ziel, exact: true }).click();
	}
}

/** Kinder-Reiter der Gruppe (Paket 7b): Zeile des Kindes (öffnet den Steckbrief). */
export const kindZeile = (page: Page, vorname: string) =>
	page
		.getByRole('region', { name: 'Kinder', exact: true })
		.getByRole('button', { name: new RegExp(`^${vorname}`) });

/** Kinder-Reiter: Steckbrief des Kindes öffnen, dann weiter ins Stammblatt. */
export async function zumStammblatt(page: Page, vorname: string) {
	await kindZeile(page, vorname).first().click();
	await page.getByRole('link', { name: 'Stammblatt öffnen' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText(vorname);
}

/**
 * „Bitte erledigen“ ganz aufklappen. Die Liste zeigt drei Sachen, der Rest
 * liegt hinter „+ n weitere“. Welche vorne stehen, hängt von der Uhrzeit ab:
 * Nach einem Gottesdienst kommt „Wer war da?“ dazu (CI am 6.12. ab 10:30 rot).
 * Erst warten, bis der Minis-Dienstplan und seine Liste stehen (der
 * Leitungsraum davor hat auch ein „Bitte erledigen“), dann aufklappen.
 */
export async function alleSachenZeigen(page: Page) {
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Minis-Dienstplan');
	const bereich = page.getByRole('region', { name: /^Bitte erledigen/ });
	await expect(bereich.getByRole('heading', { name: /^Bitte erledigen/ })).toBeVisible();
	const weitere = bereich.getByRole('button', { name: /^\+ \d+ weitere$/ });
	if ((await weitere.count()) > 0) await weitere.click();
}

/**
 * Ein Datum `tage` Tage nach dem Demo-Stichtag (ISO, Ortszeit). Vergangene
 * Termine lässt der Dialog nicht zu, und nach dem Ende der Testdaten springt
 * die Demo-Uhr zurück (`demoStichtag`), darum nie vom echten Datum rechnen.
 */
export function baldIso(tage = 3): string {
	const d = E2E_DATUM ? new Date(`${E2E_DATUM}T10:00:00`) : new Date();
	const heute = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	const [j, m, t] = demoStichtag(heute).split('-').map(Number);
	const z = new Date(j, m - 1, t + tage);
	return `${z.getFullYear()}-${String(z.getMonth() + 1).padStart(2, '0')}-${String(z.getDate()).padStart(2, '0')}`;
}

/**
 * In einer Klappwahl (eigene Liste statt `<select>`) eine Option wählen:
 * Knopf antippen, bei langen Listen ins Suchfeld tippen, dann die Option
 * über ihren sichtbaren Text (genau).
 */
export async function waehle(knopf: Locator, text: string | RegExp) {
	await knopf.click();
	const suchfeld = knopf.page().locator('.liste.sichtbar .suche input');
	if (typeof text === 'string' && (await suchfeld.count())) await suchfeld.fill(text);
	await knopf
		.page()
		.getByRole('option', { name: text, exact: typeof text === 'string' })
		.click();
}

/** Die Werte der Optionen einer Klappwahl: kurz öffnen, lesen, wieder schließen. */
export async function klappWerte(knopf: Locator): Promise<string[]> {
	const id = await knopf.getAttribute('aria-controls');
	await knopf.click();
	const werte = await knopf
		.page()
		.locator(`[id="${id}"] [role=option]`)
		.evaluateAll((os) => os.map((o) => (o as HTMLElement).dataset.wert ?? ''));
	await knopf.page().keyboard.press('Escape');
	return werte;
}

/** Teil eines langen Formulars öffnen (Bearbeiten: alle offen); schmal klappt vorher die Liste auf. */
export async function zumTeil(page: Page, name: string): Promise<void> {
	const zeile = page.locator('dialog[open] .leiste .zeile');
	if (await zeile.isVisible()) await zeile.click();
	await page
		.getByRole('navigation', { name: 'Teile des Formulars' })
		.getByRole('button', { name: new RegExp(`^${name}`) })
		.click();
}
/** Neues Spiel im offenen Dialog ausfüllen und anlegen. */
export async function spielAusfuellen(page: Page, name: string, ablauf: string): Promise<void> {
	const dialog = page.getByRole('dialog');
	await dialog.getByLabel('Name').fill(name);
	await dialog.getByLabel('So geht’s').fill(ablauf);
	for (let i = 0; i < 3; i++) await dialog.getByRole('button', { name: 'Weiter' }).click();
	await dialog.getByRole('button', { name: 'Anlegen' }).click();
}
