import { alsLeitung, expect, test } from '../lib/e2e-hilfen';

/* Block E1 (19.12.): vom Leitungsraum ins Lagerprogramm, Block füllen, Material. */
test('Lagerprogramm: Karte im Leitungsraum, Block mit Idee füllen, Material fürs Lager', async ({
	page
}) => {
	await alsLeitung(page);
	await page.getByRole('link', { name: /Lagerprogramm Jungscharlager 2027/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lagerprogramm');
	await expect(page.getByText('12 von 21', { exact: true })).toBeVisible();

	// Tagesansicht: in der Tagesleiste den Freitag wählen.
	await page.getByRole('tab', { name: /Fr/ }).click();
	const tag = page.getByRole('region', { name: /Lagertag/ });
	await tag.getByRole('button', { name: /Abend.*Noch offen/ }).click();
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('combobox', { name: /Idee suchen/ }).fill('Lagerfeuerabend');
	await page.getByRole('option', { name: /Lagerfeuerabend \(Gruppenstunde\)/ }).click();
	await dialog.getByRole('checkbox', { name: 'Lukas' }).check();
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByText('13 von 21', { exact: true })).toBeVisible();
	await expect(tag.getByRole('button', { name: /Abend.*Lagerfeuerabend/ })).toBeVisible();

	await expect(page.getByRole('heading', { name: 'Material fürs ganze Lager' })).toBeVisible();
	await expect(page.getByText(/von \d+ eingepackt/)).toBeVisible();
});
