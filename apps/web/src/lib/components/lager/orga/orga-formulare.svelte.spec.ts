import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import OrgaKassa from './OrgaKassa.svelte';

/* Kassa: Falsche Eingaben melden sich am Feld, statt still verloren zu gehen. */
describe('Lager-Kassa: Formulare', () => {
	const aktionId = () => Object.keys(demo.lagerorga)[0];
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa';
	});

	it('Buchung ohne Datum: Meldung und Fokus am Datum', async () => {
		render(OrgaKassa, {
			aktionId: aktionId(),
			orga: demo.lagerorga[aktionId()],
			darf: true
		});
		await page.getByRole('button', { name: 'Buchung', exact: true }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByLabelText('Wofür').fill('Brot');
		await dialog.getByLabelText('Betrag in €').fill('12,50');
		await dialog.getByLabelText('Datum').fill('');
		(dialog.element().querySelector('.bestaetigen') as HTMLElement).click();
		await expect.element(dialog.getByText('Bitte ein Datum wählen.')).toBeVisible();
		await expect.poll(() => (document.activeElement as HTMLInputElement).type).toBe('date');
	});

	it('Budget „abc“ wird nicht gespeichert, der alte Betrag bleibt', async () => {
		const vorher = JSON.stringify(demo.lagerorga[aktionId()].budget);
		render(OrgaKassa, {
			aktionId: aktionId(),
			orga: demo.lagerorga[aktionId()],
			darf: true
		});
		await page
			.getByRole('button', { name: /Budget/ })
			.first()
			.click();
		const dialog = page.getByRole('dialog', { name: 'Budget planen' });
		await dialog.getByRole('textbox').first().fill('abc');
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(dialog.getByText('Bitte einen Betrag wie 12,50 eingeben.')).toBeVisible();
		expect(JSON.stringify(demo.lagerorga[aktionId()].budget)).toBe(vorher);
	});
});
