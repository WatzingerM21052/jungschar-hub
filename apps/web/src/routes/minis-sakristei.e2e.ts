import type { Page } from '@playwright/test';
import { direktAls, expect, kontoWechseln, test } from '../lib/e2e-hilfen';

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

	// Neues Gewand: Nummer schon vorgeschlagen, doppelte Nummer wird abgelehnt.
	await s.getByRole('button', { name: 'Neues Gewand' }).click();
	await expect(s.getByRole('spinbutton', { name: 'Nummer' })).toHaveValue('16');
	await s.getByRole('spinbutton', { name: 'Nummer' }).fill('7');
	await s.getByRole('combobox', { name: 'Größe' }).fill('165');
	await s.getByRole('button', { name: 'Speichern' }).click();
	await expect(s.getByRole('alert')).toHaveText('Nr. 7 gibt es schon.');
	await s.getByRole('spinbutton', { name: 'Nummer' }).fill('16');
	await s.getByRole('combobox', { name: 'Trägt' }).selectOption({ label: 'Julia' });
	await s.getByRole('button', { name: 'Speichern' }).click();
	const neu = liste.getByRole('listitem').filter({ hasText: 'Nr. 16' });
	await expect(neu).toContainText('Julia');
	await expect(neu.getByRole('status')).toHaveText('gespeichert');

	// Ausmustern: verschwindet aus der Liste, steht unter „Ausgemustert“, zurückholen geht.
	await s.getByRole('button', { name: 'Nr. 16 bearbeiten' }).click();
	await s.getByRole('button', { name: 'Nr. 16 ausmustern' }).click();
	await expect(neu).toHaveCount(0);
	await s.getByText('Ausgemustert (2)').click();
	await s.getByRole('button', { name: 'Nr. 16 zurückholen' }).click();
	await expect(liste.getByRole('listitem').filter({ hasText: 'Nr. 16' })).toContainText('frei');
	await s.getByRole('button', { name: 'Fertig' }).click();
	await expect(karte).toContainText('15 Gewänder, 10 frei');
});
