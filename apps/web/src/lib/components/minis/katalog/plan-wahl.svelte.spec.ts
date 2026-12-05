import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import PlanWahl from './PlanWahl.svelte';
import type { RegalEintrag } from './text.ts';

/* Planwahl im Kopfband (User 5.12.): eigene Liste, Suche ab 8, höchstens 60 auf einmal. */
const eintrag = (i: number): RegalEintrag => {
	const jahr = 2000 + Math.floor(i / 4);
	const m = String((i % 4) * 3 + 1).padStart(2, '0');
	return {
		id: `a-${i}`,
		titel: i === 77 ? 'Fastenzeit & Ostern' : `Plan Nummer ${i}`,
		beginn: `${jahr}-${m}-01`,
		ende: `${jahr}-${m}-28`,
		zeit: 'jahreskreis',
		wochen: []
	};
};

describe('PlanWahl', () => {
	it('100 Pläne: Suche, höchstens 60 sichtbar, Treffer wählbar', async () => {
		const onwaehlen = vi.fn();
		const liste = Array.from({ length: 100 }, (_, i) => eintrag(i));
		await render(PlanWahl, {
			eintraege: liste,
			gewaehlt: 'a-0',
			onwaehlen,
			text: 'Archiv',
			listeName: 'Archiv: frühere Pläne'
		});
		await page.getByRole('button', { name: /Archiv/ }).click();
		await expect.element(page.getByRole('listbox')).toBeVisible();
		expect(page.getByRole('option').elements()).toHaveLength(60);
		await expect.element(page.getByText('Noch 40 weitere. Suche eingrenzen.')).toBeVisible();
		await userEvent.keyboard('ostern');
		expect(page.getByRole('option').elements()).toHaveLength(1);
		await userEvent.keyboard('{Enter}');
		expect(onwaehlen).toHaveBeenCalledWith('a-77');
		await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
	});

	it('wenige Pläne: ohne Suche, Escape schließt und gibt den Fokus zurück', async () => {
		await render(PlanWahl, {
			eintraege: [eintrag(1), eintrag(2)],
			gewaehlt: 'a-1',
			onwaehlen: () => {},
			text: 'Plan Nummer 1',
			listeName: 'Aktuelle und kommende Pläne'
		});
		const knopf = page.getByRole('button', { name: /Plan Nummer 1/ });
		await knopf.click();
		expect(page.getByRole('searchbox').elements()).toHaveLength(0);
		await expect
			.element(page.getByRole('option', { name: /Plan Nummer 1/ }))
			.toHaveAttribute('aria-selected', 'true');
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
		await expect.element(knopf).toHaveFocus();
	});
});
