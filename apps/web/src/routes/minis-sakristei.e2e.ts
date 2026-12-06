import type { Page } from '@playwright/test';
import { alleSachenZeigen, direktAls, expect, kontoWechseln, test } from '../lib/e2e-hilfen';

/**
 * Sakristei-Bestand (Entscheidung 28.11., Issue #146): Überblick je Größe im
 * Reiter „Minis“, Pflege im Dialog, und beim Erledigen von „Gewand wird zu
 * klein“ wird ein freies Gewand der neuen Größe vorgeschlagen.
 */
async function alsMarkusZumPlan(page: Page) {
	await kontoWechseln(page, /Markus/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await page
		.getByRole('region', { name: 'Deine Bereiche' })
		.getByRole('link', { name: /Minis/ })
		.click();
}

test('Gewand zu klein: freies Gewand der neuen Größe wird mitgegeben', async ({ page }) => {
	await direktAls(page, 'mitglied', '/minis');
	await page
		.getByRole('region', { name: 'Mein Dienst' })
		.getByRole('button', { name: /^Mein Gewand:/ })
		.click();
	const d = page.getByRole('dialog', { name: 'Dein Gewand' });
	await d.getByRole('button', { name: /^Gewand wird zu klein/ }).click();
	await expect(d.getByText('Gewand zu klein gemeldet')).toBeVisible();
	await d.getByRole('button', { name: 'Fertig' }).click();
	await expect(d).toHaveCount(0);

	await alsMarkusZumPlan(page);
	await alleSachenZeigen(page);
	const sache = page
		.getByRole('listitem')
		.filter({ hasText: 'Elias: Gewand wird zu klein (jetzt 140)' });
	// Vorschlag 145: Nr. 8 ist frei (Nr. 9 muss repariert werden).
	const tausch = sache.getByRole('checkbox', { name: /Nr\. 8 aus der Sakristei mitgeben/ });
	await expect(tausch).toBeChecked();
	// Für 170 gibt es keins: kein Vorschlag.
	await sache.getByRole('combobox', { name: 'Neue Größe für Elias' }).fill('170');
	await expect(sache.getByRole('checkbox')).toHaveCount(0);
	await sache.getByRole('combobox', { name: 'Neue Größe für Elias' }).fill('145');
	await sache.getByRole('button', { name: /^Erledigt: Gewand von Elias auf 145/ }).click();
	await expect(
		page.getByRole('status').filter({ hasText: /Nr\. 8 aus der Sakristei, Nr\. 6 ist wieder frei/ })
	).toBeVisible();

	// Reiter „Minis“: Sakristei zeigt Elias bei Nr. 8, Nr. 6 frei.
	await page.getByRole('radio', { name: 'Minis' }).check();
	await page.getByRole('button', { name: 'Bestand ansehen und pflegen' }).click();
	const s = page.getByRole('dialog', { name: 'Sakristei' });
	const liste = s.getByRole('list', { name: 'Gewänder' });
	await expect(liste.getByRole('listitem').filter({ hasText: 'Nr. 8' })).toContainText('Elias');
	await expect(liste.getByRole('listitem').filter({ hasText: 'Nr. 6' })).toContainText('frei');
});

test('Sakristei: Gewand anlegen, zuordnen, ausmustern und zurückholen', async ({ page }) => {
	await direktAls(page, 'mitglied', '/minis');
	await alsMarkusZumPlan(page);
	await page.getByRole('radio', { name: 'Minis' }).check();
	const karte = page.getByRole('region', { name: 'Sakristei' });
	await expect(karte).toContainText('14 Gewänder, 9 frei');
	await karte.getByRole('button', { name: 'Bestand ansehen und pflegen' }).click();
	const s = page.getByRole('dialog', { name: 'Sakristei' });
	const liste = s.getByRole('list', { name: 'Gewänder' });

	// Neues Gewand im eigenen Dialog: Nummer vorgeschlagen, doppelte Nummer wird abgelehnt.
	await s.getByRole('button', { name: 'Neues Gewand' }).click();
	const f = page.getByRole('dialog', { name: 'Neues Gewand' });
	await expect(f.getByRole('spinbutton', { name: 'Nummer' })).toHaveValue('16');
	await f.getByRole('spinbutton', { name: 'Nummer' }).fill('7');
	await f.getByRole('combobox', { name: 'Größe' }).fill('165');
	await f.getByRole('button', { name: 'Anlegen' }).click();
	await expect(f.getByRole('alert')).toHaveText('Nr. 7 gibt es schon.');
	await f.getByRole('spinbutton', { name: 'Nummer' }).fill('16');
	await f.getByRole('combobox', { name: 'Trägt' }).selectOption({ label: 'Julia' });
	await f.getByRole('button', { name: 'Anlegen' }).click();
	await expect(f).toHaveCount(0);
	const neu = liste.getByRole('listitem').filter({ hasText: 'Nr. 16' });
	await expect(neu).toContainText('Julia');
	await expect(s.getByRole('status').first()).toContainText('Nr. 16 angelegt.');

	// Ausmustern im Ändern-Dialog: steht unter „Ausgemustert“, zurückholen geht.
	await s.getByRole('button', { name: 'Nr. 16 bearbeiten' }).click();
	const a = page.getByRole('dialog', { name: 'Nr. 16 ändern' });
	await a.getByRole('button', { name: 'Ausmustern' }).click();
	await expect(neu).toHaveCount(0);
	await s.getByText('Ausgemustert (2)').click();
	await s.getByRole('button', { name: 'Nr. 16 zurückholen' }).click();
	await expect(liste.getByRole('listitem').filter({ hasText: 'Nr. 16' })).toContainText('frei');

	// Löschen (aus Versehen angelegt) mit Rückfrage, Rückgängig holt es zurück.
	await s.getByRole('button', { name: 'Nr. 16 bearbeiten' }).click();
	await a.getByRole('button', { name: 'Löschen …' }).click();
	await a.getByRole('button', { name: 'Ja, löschen' }).click();
	await expect(liste.getByRole('listitem').filter({ hasText: 'Nr. 16' })).toHaveCount(0);
	await s.getByRole('button', { name: 'Rückgängig' }).click();
	await expect(liste.getByRole('listitem').filter({ hasText: 'Nr. 16' })).toHaveCount(1);
	await s.getByRole('button', { name: 'Fertig' }).click();
	await expect(karte).toContainText('15 Gewänder, 10 frei');
});
