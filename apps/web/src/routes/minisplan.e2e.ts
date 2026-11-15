import type { Page } from '@playwright/test';
import { expect, glockeOeffnen, kontoWechseln, test, ueberAktivitaeten } from '../lib/e2e-hilfen';
import { ANMELDUNG_SCHLUESSEL } from '#lib/demo/anmeldung.ts';
import type { Ansicht } from '#lib/demo/konten.ts';

/**
 * Rework P9b: Markus erstellt einen neuen Minis-Plan, stellt um und
 * veröffentlicht; danach sieht Familie Berger die neuen Wochen und eine
 * Benachrichtigung. Der Demo-Zustand lebt nur im Tab: Nach dem
 * Veröffentlichen nie neu laden, nur über die App wechseln.
 */
async function direktAls(page: Page, ansicht: Ansicht, pfad: string) {
	await page.addInitScript(
		([k, a]) => sessionStorage.setItem(k, JSON.stringify(a)),
		[ANMELDUNG_SCHLUESSEL, ansicht]
	);
	await page.goto(pfad);
}

test('Neuer Plan: erstellen, Mini verschieben, veröffentlichen; Familie sieht ihn (P9b)', async ({
	page
}) => {
	await direktAls(page, 'minis', '/leitung/minis');
	await page.getByRole('radio', { name: 'Neuer Plan', exact: true }).check();
	await expect(page.getByRole('heading', { name: 'ab 10. Jänner · 13 Wochen' })).toBeVisible();
	await page.getByRole('button', { name: 'Vorschlag erstellen' }).click();

	// Einen Mini aus Team 1 in ein anderes Team verschieben.
	await page
		.getByRole('button', { name: / aus Team 1 verschieben$/ })
		.first()
		.click();
	const verschieben = page.getByRole('dialog', { name: /in Team … verschieben$/ });
	await verschieben.getByRole('radio').first().check();
	await verschieben.getByRole('button', { name: 'Verschieben' }).click();
	await expect(page.getByRole('status').getByText(/jetzt in Team/)).toBeVisible();

	await page.getByRole('button', { name: 'Plan veröffentlichen …' }).click();
	const frage = page.getByRole('dialog', { name: 'Plan veröffentlichen?' });
	await expect(frage).toContainText('13 Wochen: 10. Jänner bis 10. April');
	await expect(frage).toContainText('Familien sehen den Plan sofort');
	await frage.getByRole('button', { name: 'Veröffentlichen' }).click();
	await expect(page.getByRole('button', { name: 'Vorschlag erstellen' })).toBeVisible();

	// Ohne Neuladen zu Familie Berger.
	await kontoWechseln(page, /Elternteil/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');
	const glocke = await glockeOeffnen(page);
	await expect(glocke.getByText('Neuer Minis-Plan ab 10. Jänner')).toBeVisible();
	await page.keyboard.press('Escape');

	await ueberAktivitaeten(page, 'Minis');
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	const tabelle = page.getByRole('table');
	await expect(tabelle.getByRole('row')).toHaveCount(27);
	await expect(tabelle.getByRole('rowheader', { name: /^10\.1\. – 16\.1\./ })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Drucken oder als PDF' })).toBeVisible();
});
