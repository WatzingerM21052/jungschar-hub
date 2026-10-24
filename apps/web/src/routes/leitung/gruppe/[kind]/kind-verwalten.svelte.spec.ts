import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Randfälle im ⋯-Menü des Stammblatts (Paket 3, Task 4, Follow-ups A und B),
 * aus der Sicht des Admin: Nur Verantwortliche/Admin sehen gesperrte Kinder
 * und Kinder ohne Gruppe überhaupt (Spez. §3.2/§1, `darfKindSehen`).
 */
describe('KindVerwalten: gesperrt (B) und ohne Gruppe (A), Admin-Sicht', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		// Die Leitungsansicht: Zuordnen prüft seit der Extra-Welle die Rolle selbst.
		demo.rolle = 'leitung';
		demo.ichId = 'p-johanna'; // Admin
	});

	it('gesperrtes Kind: kein ⋯-Menü mehr (Follow-up B)', async () => {
		const ben = demo.kinder.find((k) => k.id === 'k-ben')!;
		ben.status = 'gesperrt';

		await render(Seite, { data: { kindId: 'k-ben' } } as never);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Ben Huber');
		expect(document.querySelector('[aria-label^="Weitere Aktionen"]')).toBeNull();
	});

	it('aktives Kind ohne Gruppe: „Einer Gruppe zuordnen…“ ordnet es zu (Follow-up A)', async () => {
		const ben = demo.kinder.find((k) => k.id === 'k-ben')!;
		ben.gruppen = [];

		await render(Seite, { data: { kindId: 'k-ben' } } as never);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Ben Huber');

		await page.getByRole('button', { name: 'Weitere Aktionen: Ben' }).click();
		await page.getByRole('button', { name: 'Einer Gruppe zuordnen…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Ben einer Gruppe zuordnen' });
		await dialog.getByRole('radio', { name: /Füchse/ }).click();
		await dialog.getByRole('button', { name: 'Zuordnen' }).click();

		// Der Toast lebt im Layout (hier nicht gerendert); der Zustand genügt.
		await expect.poll(() => ben.gruppen).toEqual(['fuechse']);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'kind-zugeordnet',
			kindId: 'k-ben',
			gruppeId: 'fuechse'
		});
		expect(document.querySelector('dialog[open]')).toBeNull();
	});
});

/*
 * „Löschen…“ im ⋯-Menü (Paket 5a Task 5, Spez. §5): nur für Verantwortliche
 * und Admin, nie für die GL.
 */
describe('KindVerwalten: Löschen nur für die Verwaltung', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('GL (Katrin) hat kein „Löschen…“', async () => {
		demo.ichId = 'p-katrin';
		await render(Seite, { data: { kindId: 'k-ben' } } as never);
		await page.getByRole('button', { name: 'Weitere Aktionen: Ben' }).click();
		await expect
			.element(page.getByRole('button', { name: 'Nicht mehr dabei melden' }))
			.toBeVisible();
		expect(page.getByRole('button', { name: 'Löschen…' }).elements()).toHaveLength(0);
	});

	it('Verantwortliche (Theresa): „Löschen…“ mit Rückfrage', async () => {
		demo.ichId = 'p-theresa';
		await render(Seite, { data: { kindId: 'k-ben' } } as never);
		await page.getByRole('button', { name: 'Weitere Aktionen: Ben' }).click();
		await page.getByRole('button', { name: 'Löschen…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Ben löschen?' });
		await expect
			.element(
				dialog.getByText('Ben wird gelöscht. Der Admin kann das 30 Tage lang wiederherstellen.')
			)
			.toBeVisible();
	});
});
