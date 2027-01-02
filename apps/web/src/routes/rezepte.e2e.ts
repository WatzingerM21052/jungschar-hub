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

test('Rezept von einem Foto: Texterkennung am Gerät, nichts von fremden Servern', async ({
	page,
	context,
	baseURL
}) => {
	test.setTimeout(120_000);
	// Das „Foto“ entsteht hier, mit selbst geschriebenem Text und leicht schief.
	const blatt = await context.newPage();
	await blatt.setViewportSize({ width: 1000, height: 1100 });
	await blatt.setContent(`<body style="margin:0;background:#e9e4d8"><div style="transform:rotate(0.6deg);
		padding:70px;font:30px/1.6 Georgia,serif;color:#222"><h1 style="font-size:46px">Gemüsereis</h1>
		Zutaten für 6 Personen<br>450 g Reis<br>2 Karotten<br>1 l Gemüsebrühe<br>3 EL Öl<br><br>Zubereitung<br>
		1. Karotten schneiden und in Öl anbraten.<br>2. Reis dazugeben und köcheln lassen.</div></body>`);
	const buffer = await blatt.screenshot({ type: 'jpeg', quality: 80 });
	await blatt.close();

	await alsLeitung(page);
	await page.goto('/leitung/rezepte');
	const geladen: string[] = [];
	context.on('request', (r) => geladen.push(r.url()));
	await page.getByRole('button', { name: 'Neues Rezept' }).click();
	await page.getByRole('button', { name: 'Von einem Foto' }).click();
	const dialog = page.getByRole('dialog');
	await dialog
		.locator('input[type=file]')
		.setInputFiles({ name: 'seite.jpg', mimeType: 'image/jpeg', buffer });
	const text = dialog.getByRole('textbox', { name: /Text vom Foto/ });
	await expect(text).toHaveValue(/450 g Reis/, { timeout: 90_000 });
	await expect(text).toHaveValue(/^1 l Gemüsebrühe$/m);
	await expect(text).toHaveValue(/^3 EL Öl$/m);
	expect(geladen.some((u) => u.includes('/_app/texterkennung/'))).toBe(true);
	const fremd = geladen.filter((u) => !u.startsWith(baseURL!) && !/^(blob|data):/.test(u));
	expect(fremd).toEqual([]);
	await dialog.getByRole('button', { name: 'Erkennen' }).click();
	await expect(page.getByRole('dialog')).toContainText('4 Zutaten · 2 Schritte · Vorlage für 6');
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
