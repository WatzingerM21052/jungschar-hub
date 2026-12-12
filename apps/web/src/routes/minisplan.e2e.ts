import {
	direktAls,
	expect,
	glockeOeffnen,
	kontoWechseln,
	test,
	ueberAktivitaeten
} from '../lib/e2e-hilfen';

/**
 * Rework P9b: Markus erstellt einen neuen Minis-Plan, stellt um und
 * veröffentlicht; danach sieht Familie Berger die neue Ausgabe im Katalog
 * (P9c) und eine Benachrichtigung. Der Demo-Zustand lebt nur im Tab: Nach
 * dem Veröffentlichen nie neu laden, nur über die App wechseln.
 */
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
	await kontoWechseln(page, /Elternteil.*Berger/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');
	const glocke = await glockeOeffnen(page);
	await expect(glocke.getByText('Neuer Minis-Plan ab 10. Jänner')).toBeVisible();
	await page.keyboard.press('Escape');

	await ueberAktivitaeten(page, 'Minis');
	await page.getByRole('radio', { name: 'Plan', exact: true }).check();
	// Die neue Ausgabe steht als künftige in der Planwahl, die aktuelle bleibt offen
	// (seit 6.12. sehen Familien dasselbe Kopfband wie die Leitung).
	await expect(
		page.getByRole('heading', { level: 2, name: 'Advent & Weihnachten', exact: true })
	).toBeVisible();
	await page.getByRole('button', { name: /Aktuelle und kommende Pläne/ }).click();
	await page.getByRole('option', { name: /Fastenzeit & Ostern/ }).click();
	await expect(
		page.getByRole('heading', { level: 2, name: 'Fastenzeit & Ostern', exact: true })
	).toBeVisible();
	const wochen = page.locator('.heft .wochen .woche');
	await expect(wochen).toHaveCount(13);
	await expect(wochen.first()).toContainText('10. bis 16. Jänner');
	// P9c2: Drucken im „⋯“ der Bedienzeile, für die gewählte Ausgabe.
	await page.getByRole('button', { name: 'Weitere Aktionen: Fastenzeit & Ostern' }).click();
	await expect(page.getByRole('menuitem', { name: 'Drucken oder als PDF' })).toBeVisible();
});
