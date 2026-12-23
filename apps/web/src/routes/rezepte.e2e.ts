import { jsPDF } from 'jspdf';
import { alsLeitung, expect, filterAufklappen, test } from '../lib/e2e-hilfen';

/*
 * Block E2b (19.12.): Rezeptsammlung im fertigen Build. Das PDF entsteht im
 * Test (selbst geschriebener Text), damit keine Datendatei im Repo liegt.
 * Geprüft wird auch, dass pdf.js aus `_app/pdfjs/` kommt.
 */
function testPdf(): Buffer {
	const d = new jsPDF();
	d.setFontSize(20);
	d.text('Gemüsereis für die Lagerküche', 20, 25);
	d.setFontSize(12);
	[
		'Zutaten für 6 Personen',
		'450 g Reis',
		'2 Karotten',
		'1 l Gemüsebrühe',
		'Salz und Pfeffer',
		'Zubereitung',
		'1. Karotten schneiden und in Öl',
		'anbraten.',
		'2. Reis dazu, mit Brühe aufgießen und köcheln.'
	].forEach((z, i) => d.text(z, 20, 40 + i * 8));
	return Buffer.from(d.output('arraybuffer'));
}

test('Rezepte: Reiter unter Anmeldungen & Küche, PDF importieren, eigene Rezeptseite', async ({
	page
}) => {
	await alsLeitung(page);
	await page.goto('/leitung/aktionen');
	await page.getByRole('link', { name: /^Rezepte/ }).click();
	await expect(page).toHaveURL(/\/leitung\/rezepte$/);
	await expect(page.getByRole('link', { name: /Kaiserschmarrn/ })).toBeVisible();

	const pdfjs: string[] = [];
	page.on('request', (r) => r.url().includes('/_app/pdfjs/') && pdfjs.push(r.url()));
	await page.getByRole('button', { name: 'Neues Rezept' }).click();
	await page.getByRole('button', { name: 'Aus PDF lesen' }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByRole('radio', { name: /^PDF/ })).toBeChecked();
	await dialog.locator('input[type=file]').setInputFiles({
		name: 'gemuesereis.pdf',
		mimeType: 'application/pdf',
		buffer: testPdf()
	});
	await expect(dialog.getByRole('textbox', { name: /Text aus dem PDF/ })).toHaveValue(/450 g Reis/);
	expect(pdfjs.some((u) => u.endsWith('pdf.min.mjs'))).toBe(true);
	await dialog.getByRole('button', { name: 'Erkennen' }).click();
	await expect(page.getByRole('dialog')).toContainText('4 Zutaten · 2 Schritte · Vorlage für 6');
	await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
	// Nach dem Übernehmen gleich die Rezeptseite, zuerst für die Vorlage (6 Personen).
	await expect(page).toHaveURL(/\/leitung\/rezepte\/gemuesereis/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gemüsereis für die Lagerküche');
	await expect(page.locator('article .zutaten')).toContainText('450 g');
	await page.getByRole('button', { name: '10', exact: true }).click();
	await expect(page.locator('article .zutaten')).toContainText('750 g');
	await page.getByRole('link', { name: 'Zurück zu: Rezepte' }).click();
	await expect(page.getByRole('link', { name: /Gemüsereis/ })).toBeVisible();
});

test('Rezeptseite und Sammlung direkt aufrufbar (vorab gebaut), Kochmodus', async ({ page }) => {
	await alsLeitung(page);
	await page.goto('/leitung/rezepte/kaiserschmarrn');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kaiserschmarrn mit Apfelmus');
	await page.getByRole('button', { name: 'Kochmodus starten' }).click();
	const koch = page.getByRole('dialog', { name: /Kochmodus/ });
	await expect(koch).toContainText('Schritt 1 von');
	await koch.getByRole('button', { name: 'Weiter' }).click();
	await expect(koch).toContainText('Schritt 2 von');
	await page.keyboard.press('Escape');
	await page.goto('/leitung/rezepte/sammlungen/fleischlos');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fleischlos');
	await expect(page.getByRole('link', { name: /Gemüsecurry/ })).toBeVisible();
	await page.goto('/leitung/rezepte?ernaehrung=vegan');
	await filterAufklappen(page);
	await expect(page.getByRole('button', { name: 'Vegan' })).toHaveAttribute('aria-pressed', 'true');
});

for (const pfad of ['/leitung/rezepte', '/leitung/rezepte/curry', '/leitung/rezepte/sammlungen']) {
	test(`${pfad} bei 390 px ohne seitliches Scrollen`, async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 800 });
		await alsLeitung(page);
		await page.goto(pfad);
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
		const breit = await page.evaluate(
			() => document.documentElement.scrollWidth > document.documentElement.clientWidth
		);
		expect(breit).toBe(false);
	});
}
