import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Design-Runde B1 §6: Im Stammblatt steht statt der Überzeile „GRUPPE FÜCHSE“
 * nur der Rücklink „← Gruppe {Name}“, und er führt zu genau dieser Gruppe.
 */
describe('Stammblatt: Rücklink zur Gruppe', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('Katrin bei Lena: „← Gruppe Füchse“, keine Überzeile', async () => {
		demo.ichId = 'p-katrin';
		await render(Seite, { data: { kindId: 'k-lena' } } as never);

		const link = page.getByRole('link', { name: 'Zurück zur Gruppe Füchse' });
		await expect.element(link).toHaveTextContent('← Gruppe Füchse');
		await expect.element(link).toHaveAttribute('href', expect.stringMatching(/gruppe=fuechse/));
		expect(document.querySelector('.seitenkopf .ueber')).toBeNull();
	});

	it('Verantwortliche bei einem Wichtel-Kind: Link führt zu den Wichteln', async () => {
		demo.ichId = 'p-theresa';
		await render(Seite, { data: { kindId: 'k-ida' } } as never);

		await expect
			.element(page.getByRole('link', { name: 'Zurück zur Gruppe Wichtel' }))
			.toHaveAttribute('href', expect.stringMatching(/\?gruppe=wichtel#kinder$/));
	});

	it('Kind in mehreren Gruppen: die erste Gruppe, die man selbst sieht', async () => {
		// Lena zusätzlich bei den Wichteln, an erster Stelle. Katrin leitet nur die Füchse.
		demo.kinder.find((k) => k.id === 'k-lena')!.gruppen = ['wichtel', 'fuechse'];
		demo.ichId = 'p-katrin';
		await render(Seite, { data: { kindId: 'k-lena' } } as never);

		await expect
			.element(page.getByRole('link', { name: 'Zurück zur Gruppe Füchse' }))
			.toHaveAttribute('href', expect.stringMatching(/\?gruppe=fuechse#kinder$/));
		expect(page.getByRole('link', { name: 'Zurück zur Gruppe Wichtel' }).elements()).toHaveLength(
			0
		);
	});

	it('Kind ohne Gruppe: Rücklink zum Leitungsraum', async () => {
		demo.ichId = 'p-johanna';
		demo.kinder.find((k) => k.id === 'k-ben')!.gruppen = [];
		await render(Seite, { data: { kindId: 'k-ben' } } as never);

		await expect.element(page.getByRole('link', { name: 'Zurück zum Leitungsraum' })).toBeVisible();
	});
});
