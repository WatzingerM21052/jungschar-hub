import { jsPDF } from 'jspdf';
import { alsLeitung, expect, test } from '../lib/e2e-hilfen';

/*
 * Block E2b (19.12.): Rezeptsammlung im fertigen Build. Das PDF entsteht im
 * Test (selbst geschriebener Text), damit kein Datendatei im Repo liegt.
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

test('Rezepte: Reiter unter Anmeldungen & Küche, PDF importieren, im Lager wählbar', async ({
	page
}) => {
	await alsLeitung(page);
	await page.goto('/leitung/aktionen');
	await page.getByRole('link', { name: /^Rezepte/ }).click();
	await expect(page).toHaveURL(/\/leitung\/rezepte$/);
	await expect(page.getByRole('button', { name: /Kaiserschmarrn/ })).toBeVisible();

	const pdfjs: string[] = [];
	page.on('request', (r) => r.url().includes('/_app/pdfjs/') && pdfjs.push(r.url()));
	await page.getByRole('button', { name: 'Weitere Aktionen: Rezepte' }).click();
	await page.getByRole('button', { name: 'Rezepte importieren' }).click();
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('radio', { name: /^PDF/ }).check();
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
	// Nach dem Übernehmen gleich das Rezept: für 10 Personen 750 g Reis.
	await expect(page.getByRole('dialog')).toContainText('750 g');
	await expect(page.getByRole('dialog')).toContainText('Gemüsereis für die Lagerküche');
});

test('Rezepte bei 390 px ohne seitliches Scrollen', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await alsLeitung(page);
	await page.goto('/leitung/rezepte');
	await expect(page.getByRole('button', { name: /Kaiserschmarrn/ })).toBeVisible();
	const breit = await page.evaluate(
		() => document.documentElement.scrollWidth > document.documentElement.clientWidth
	);
	expect(breit).toBe(false);
});
