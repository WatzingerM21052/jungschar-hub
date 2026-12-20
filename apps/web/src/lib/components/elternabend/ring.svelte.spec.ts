import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import ZusagenRing from './ZusagenRing.svelte';

/* Block F2: Rückmeldungen als Ring, Zahlen in Worten daneben. */
const zahlen = (c: HTMLElement) =>
	[...c.querySelectorAll('.zahlen li')].map((li) => li.textContent?.replace(/\s+/g, ' ').trim());

describe('ZusagenRing', () => {
	it('Einzahl und Mehrzahl stimmen, der Ring ist nur Schmuck', async () => {
		const { container } = await render(ZusagenRing, {
			stand: { ja: 1, nein: 2, offen: 3, gesamt: 6 }
		});
		expect(zahlen(container)).toEqual(['1 kommt', '2 kommen nicht', '3 noch offen']);
		expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
		expect(container.querySelectorAll('circle.ja, circle.nein').length).toBe(2);
	});

	it('Ohne Antworten bleibt nur die Spur', async () => {
		const { container } = await render(ZusagenRing, {
			stand: { ja: 0, nein: 0, offen: 4, gesamt: 4 }
		});
		expect(container.querySelectorAll('circle').length).toBe(1);
		expect(zahlen(container)[0]).toBe('0 kommen');
	});
});
