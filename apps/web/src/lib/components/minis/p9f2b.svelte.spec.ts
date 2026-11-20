import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import MinisKopf from './MinisKopf.svelte';

/*
 * Rework P9f2b, Block 0 (Spez. §0b): neue Bausteine der Minis-Seiten.
 * Spätere Tasks ergänzen diese Datei.
 */
afterEach(async () => {
	await page.viewport(1280, 800);
});

describe('MinisKopf (§0b.1)', () => {
	const fakten = [
		{ zahl: 15, wort: 'Minis', zusatz: '+2 neu' },
		{ zahl: 3, wort: 'Teams' },
		{ zahl: 8, wort: 'Wochen geplant' }
	];
	const aktionen = createRawSnippet(() => ({
		render: () =>
			'<button type="button" aria-label="Plan drucken" style="width:44px;height:44px">D</button>'
	}));

	it('eine h1 mit Titel, Untertitel und Fakten als Liste „Zahlen“', async () => {
		const { container } = await render(MinisKopf, {
			titel: 'Minis-Dienstplan',
			untertitel: 'Zwei Dinge warten auf euch.',
			fakten
		});
		const h1 = container.querySelectorAll('h1');
		expect(h1).toHaveLength(1);
		expect(h1[0].textContent).toBe('Minis-Dienstplan');
		await expect.element(page.getByText('Zwei Dinge warten auf euch.')).toBeVisible();
		const liste = page.getByRole('list', { name: 'Zahlen' });
		const punkte = [...liste.element().querySelectorAll('li')].map((l) =>
			l.textContent!.replace(/\s+/g, ' ').trim()
		);
		expect(punkte).toEqual(['15 Minis +2 neu', '3 Teams', '8 Wochen geplant']);
	});

	it('Band-Bild dekorativ, 90 bis 110 px hoch, am Handy höchstens 110 px', async () => {
		await page.viewport(1440, 900);
		const { container } = await render(MinisKopf, { titel: 'Minis', fakten });
		const kopf = container.querySelector<HTMLElement>('.minis-kopf')!;
		const bild = kopf.querySelector('img')!;
		expect(bild.getAttribute('alt')).toBe('');
		const h = () => kopf.getBoundingClientRect().height;
		expect(h()).toBeGreaterThanOrEqual(90);
		expect(h()).toBeLessThanOrEqual(110);
		await page.viewport(390, 844);
		await expect.poll(() => bild.getBoundingClientRect().height).toBeLessThanOrEqual(110);
	});

	it('Aktionen am PC in der Zeile der Fakten, am Handy darunter', async () => {
		await page.viewport(1440, 900);
		const { container } = await render(MinisKopf, { titel: 'Minis-Dienstplan', fakten, aktionen });
		const liste = container.querySelector('ul')!;
		const knopf = page.getByRole('button', { name: 'Plan drucken' }).element();
		const mitte = (r: DOMRect) => r.top + r.height / 2;
		expect(
			Math.abs(mitte(knopf.getBoundingClientRect()) - mitte(liste.getBoundingClientRect()))
		).toBeLessThan(12);
		expect(knopf.getBoundingClientRect().left).toBeGreaterThan(liste.getBoundingClientRect().left);
		await page.viewport(390, 844);
		const titel = container.querySelector('h1')!;
		await expect
			.poll(() => knopf.getBoundingClientRect().top >= titel.getBoundingClientRect().bottom - 1)
			.toBe(true);
	});
});
