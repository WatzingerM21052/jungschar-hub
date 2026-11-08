/** Gemeinsame Schritte für die Playwright-Tests (nur Tests, nie von der App importiert). */
import { expect as basisExpect, test as basis, type Page } from '@playwright/test';
import { ANMELDUNG_SCHLUESSEL } from '#lib/demo/anmeldung.ts';

/**
 * Wie `test` aus Playwright, aber bei jedem Seitenaufruf als Elternteil
 * angemeldet (wie vor Paket 1b). So setzt `page.goto` die Rolle wie bisher
 * auf Elternteil zurück. Das gilt für jeden Dokument-Laden, auch `page.reload()` —
 * Tests, die Persistenz über ein Neuladen oder einen abgemeldeten Zustand prüfen
 * wollen, müssen daher `@playwright/test` direkt nutzen, nicht dieses `test`.
 * Tests der Anmeldeseite nutzen `@playwright/test` direkt.
 */
export const test = basis.extend({
	page: async ({ page }, nutzen) => {
		await page.addInitScript(
			([k]) => sessionStorage.setItem(k, JSON.stringify('eltern')),
			[ANMELDUNG_SCHLUESSEL]
		);
		await nutzen(page);
	}
});
export const expect = basisExpect;

export const amHandy = (page: Page) => (page.viewportSize()?.width ?? 0) < 960;
export const hauptnavigation = (page: Page) =>
	page.getByRole('navigation', { name: 'Hauptnavigation' }).locator('visible=true');

/**
 * Konto wechseln wie in der Testversion: am PC in der Seitenleiste, am Handy
 * im „Menü“ (Rework P2). Ohne Neuladen, damit der Demo-Zustand bleibt.
 */
export async function kontoWechseln(page: Page, konto: RegExp) {
	if (amHandy(page)) {
		await hauptnavigation(page).getByRole('link', { name: 'Menü' }).click();
		await page.getByRole('main').getByRole('radio', { name: konto }).check();
	} else {
		await hauptnavigation(page).getByRole('radio', { name: konto }).check();
	}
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
	await kontoWechseln(page, /Elternteil/);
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
export async function ueberMehr(page: Page, ziel: string) {
	if (amHandy(page)) {
		await hauptnavigation(page).getByRole('link', { name: 'Menü' }).click();
		await page
			.getByRole('main')
			.getByRole('link', { name: beginntMit(ziel) })
			.click();
	} else {
		await hauptnavigation(page)
			.getByRole('link', { name: einzelnAmPc[ziel] ?? ziel, exact: true })
			.click();
	}
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(ziel);
}

/** Als Leitung zu einem Werkzeug (am Handy über „Menü“). */
export async function ueberMehrAlsLeitung(page: Page, ziel: string) {
	await alsLeitung(page);
	await ueberMehr(page, ziel);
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
		// exakt: sonst träfe „Minis“ auch den Minis-Dienstplan der Leitung (Rework P3).
		await hauptnavigation(page).getByRole('link', { name: ziel, exact: true }).click();
	}
}
