import type { Page } from '@playwright/test';
import { alsAnsicht, expect, kontoWechseln, test } from '../lib/e2e-hilfen';

/*
 * Admin-Übergabe (Paket 7), nur was am selben Tag geht: Theresa beantragt für
 * Veronika, Veronika bestätigt, Johanna (Admin) sieht den Hinweis und
 * widerspricht, Theresa sieht die Sperre, Johanna hebt sie auf. Den Vollzug
 * nach 14 Tagen prüft der Komponententest (`routes/leitung/uebergabe.svelte.spec.ts`).
 * Kontowechsel ohne Neuladen, weil `page.goto` den Zustand zurücksetzt.
 */
const bereiche = (page: Page) => page.getByRole('region', { name: 'Deine Bereiche' });
const abschnitt = (page: Page) => page.getByRole('region', { name: 'Admin-Übergabe' });
const DATUM = /\d{2}\.\d{2}\.\d{4}/;

async function zuDenAnfragen(page: Page) {
	await bereiche(page).getByRole('link', { name: 'Anfragen bearbeiten' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verwaltung');
	await expect(page.getByRole('radio', { name: /^Anfragen/ })).toBeChecked();
}

async function alsKonto(page: Page, konto: RegExp) {
	await kontoWechseln(page, konto);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
}

test('Übergabe beantragen, bestätigen, widersprechen, Sperre sehen und aufheben', async ({
	page
}) => {
	// Theresa beantragt für Veronika.
	await alsAnsicht(page, /Theresa/);
	await zuDenAnfragen(page);
	// User 30.11.: Der Erklärsatz steht hinter ⓘ.
	await abschnitt(page).getByRole('button', { name: 'Was heißt „Admin-Übergabe“?' }).click();
	await expect(page.getByRole('dialog', { name: 'Admin-Übergabe' })).toContainText(
		'Wenn der Admin länger nicht erreichbar ist, könnt ihr zu zweit beantragen, dass eine Verantwortliche zusätzlich Admin wird. Der Admin kann 14 Tage lang widersprechen.'
	);
	await page.keyboard.press('Escape');
	await page.getByRole('button', { name: 'Übergabe beantragen…' }).click();
	const beantragen = page.getByRole('dialog', { name: 'Admin-Übergabe beantragen' });
	await beantragen.getByRole('radio', { name: 'Veronika', exact: true }).check();
	await beantragen.getByRole('button', { name: 'Beantragen' }).click();
	await expect(abschnitt(page)).toContainText(
		'Theresa möchte, dass Veronika zusätzlich Admin wird.'
	);
	await expect(page.getByRole('radio', { name: 'Anfragen (2)', exact: true })).toBeChecked();
	// Die Antragstellerin bestätigt nicht selbst.
	await expect(abschnitt(page).getByRole('button', { name: 'Bestätigen' })).toHaveCount(0);

	// Veronika bestätigt über „Bitte erledigen“.
	await alsKonto(page, /Veronika/);
	await page.getByRole('link', { name: /Antrag auf Admin-Übergabe bestätigen/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verwaltung');
	await abschnitt(page).getByRole('button', { name: 'Bestätigen' }).click();
	await page
		.getByRole('dialog', { name: 'Antrag bestätigen?' })
		.getByRole('button', { name: 'Bestätigen' })
		.click();
	await expect(abschnitt(page)).toContainText(
		'Theresa und Veronika möchten, dass Veronika zusätzlich Admin wird.'
	);
	await expect(
		abschnitt(page)
			.getByText(/^Mail an Johanna am/)
			.first()
	).toContainText('(Testversion: wird nicht verschickt)');

	// Johanna sieht den Hinweis oben und widerspricht.
	await alsKonto(page, /Admin/);
	const hinweis = page.getByRole('alert');
	await expect(hinweis).toContainText(
		'Theresa und Veronika haben beantragt, dass Veronika zusätzlich Admin wird. Wenn du nicht widersprichst, passiert das am'
	);
	await expect(hinweis).toContainText(DATUM);
	await hinweis.getByRole('button', { name: 'Widersprechen' }).click();
	await page
		.getByRole('dialog', { name: 'Dem Antrag widersprechen?' })
		.getByRole('button', { name: 'Widersprechen' })
		.click();
	await expect(page.getByRole('alert')).toHaveCount(0);

	// Theresa sieht die Sperre.
	await alsKonto(page, /Theresa/);
	await zuDenAnfragen(page);
	const sperre = abschnitt(page).getByText(/^Theresa und Veronika können bis/);
	await expect(sperre).toContainText(DATUM);
	await expect(sperre).toContainText('keinen neuen Antrag stellen.');
	await expect(abschnitt(page).getByRole('button', { name: 'Sperre aufheben…' })).toHaveCount(0);

	// Johanna hebt die Sperre auf (ohne Rolle nehmen).
	await alsKonto(page, /Admin/);
	await zuDenAnfragen(page);
	await abschnitt(page).getByRole('button', { name: 'Sperre aufheben…' }).click();
	const aufheben = page.getByRole('dialog', { name: 'Sperre aufheben?' });
	await expect(aufheben.getByLabel('Beiden die Rolle Verantwortliche nehmen')).not.toBeChecked();
	await aufheben.getByRole('button', { name: 'Sperre aufheben' }).click();
	await expect(page.getByText(/können bis .* keinen neuen Antrag stellen/)).toHaveCount(0);
});
