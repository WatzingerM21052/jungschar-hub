import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import KategorienDialog, { type KategorieEintrag } from './KategorienDialog.svelte';

/* Kategorien je Lager (20.12.): Entwurf bearbeiten, prüfen, auf einmal speichern. */
const START: KategorieEintrag[] = [
	{ id: 'kleidung', name: 'Kleidung', anzahl: 5 },
	{ id: 'waschen', name: 'Waschen', anzahl: 3 },
	{ id: 'leer', name: 'Leer', anzahl: 0 }
];

async function oeffnen(props: { ausblendbar?: boolean; fehler?: string } = {}) {
	const speichern = vi.fn();
	await render(KategorienDialog, {
		offen: true,
		titel: 'Kategorien',
		eintraege: START,
		ausblendbar: props.ausblendbar,
		zaehlwort: (n: number) => `${n} Posten`,
		listeFehler: () => props.fehler,
		onspeichern: speichern
	});
	await expect.element(page.getByRole('dialog')).toBeVisible();
	return speichern;
}
const namen = () => page.getByRole('dialog').getByRole('textbox', { name: /Name der Kategorie/ });

describe('KategorienDialog', () => {
	it('umbenennen, entfernen, hinzufügen: gespeichert wird die ganze Liste auf einmal', async () => {
		const speichern = await oeffnen();
		await namen().nth(0).fill('Gewand');
		await page.getByRole('button', { name: 'Weitere Aktionen: Leer' }).click();
		await page.getByRole('dialog').getByRole('button', { name: 'Entfernen', exact: true }).click();
		await page.getByRole('button', { name: 'Kategorie', exact: true }).click();
		await namen().nth(2).fill('Für draußen');
		await page.getByRole('button', { name: 'Speichern' }).click();
		expect(speichern).toHaveBeenCalledOnce();
		const liste = speichern.mock.calls[0][0] as KategorieEintrag[];
		expect(liste.map((e) => e.name)).toEqual(['Gewand', 'Waschen', 'Für draußen']);
		expect(liste[0].id).toBe('kleidung');
		expect(liste[2].id).toMatch(/^neu-/);
	});

	it('leerer oder doppelter Name hält das Speichern auf und zeigt den Fehler am Feld', async () => {
		const speichern = await oeffnen();
		await namen().nth(1).fill('kleidung');
		await page.getByRole('button', { name: 'Speichern' }).click();
		expect(speichern).not.toHaveBeenCalled();
		await expect.element(page.getByText('Diese Kategorie gibt es schon.').first()).toBeVisible();
		await expect.element(namen().nth(1)).toHaveAttribute('aria-invalid', 'true');
	});

	it('Fehler der ganzen Liste (Modellregel) steht als Hinweis da', async () => {
		const speichern = await oeffnen({ fehler: 'Mindestens eine Kategorie muss bleiben.' });
		await page.getByRole('button', { name: 'Speichern' }).click();
		expect(speichern).not.toHaveBeenCalled();
		await expect
			.element(page.getByRole('alert'))
			.toHaveTextContent('Mindestens eine Kategorie muss bleiben.');
	});

	it('ausblendbar: benutzte werden ausgeblendet statt entfernt, unbenutzte entfernt', async () => {
		const speichern = await oeffnen({ ausblendbar: true });
		await page.getByRole('button', { name: 'Weitere Aktionen: Waschen' }).click();
		await expect
			.element(page.getByRole('dialog').getByRole('button', { name: 'Entfernen', exact: true }))
			.not.toBeInTheDocument();
		await page.getByRole('dialog').getByRole('button', { name: 'Ausblenden', exact: true }).click();
		await expect.element(page.getByText('ausgeblendet', { exact: true })).toBeVisible();
		await page.getByRole('button', { name: 'Speichern' }).click();
		const liste = speichern.mock.calls[0][0] as KategorieEintrag[];
		expect(liste.find((e) => e.id === 'waschen')?.aus).toBe(true);
	});
});
