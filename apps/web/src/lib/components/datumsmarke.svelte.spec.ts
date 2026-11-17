import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import Datumsmarke from './Datumsmarke.svelte';

/*
 * Datumsmarke (D1, Spez. §2.2): 48 × 52 px, ein Tag oder ein Zeitraum. Der
 * sichtbare Inhalt ist für Screenreader verborgen, daneben steht ein Satz
 * zum Vorlesen. Der Ton steht als Datenattribut, die Farbe nie allein.
 */
async function zeigen(props: ComponentProps<typeof Datumsmarke>) {
	const { container } = await render(Datumsmarke, props);
	const marke = container.querySelector<HTMLElement>('.datumsmarke')!;
	const sichtbar = marke.querySelector<HTMLElement>('[aria-hidden="true"]')!;
	const vorlesen = marke.querySelector<HTMLElement>('.unsichtbar')!;
	return { marke, sichtbar, vorlesen };
}

const zeilen = (el: HTMLElement) =>
	[...el.querySelectorAll('span')].map((s) => s.textContent!.trim()).filter(Boolean);

describe('Datumsmarke', () => {
	it('ein Tag: Wochentag kurz und Tag, vorgelesen ausgeschrieben', async () => {
		const { sichtbar, vorlesen } = await zeigen({ datum: '2026-11-22' });
		expect(zeilen(sichtbar)).toEqual(['So.', '22']);
		expect(vorlesen.textContent).toBe('Sonntag, 22. November');
	});

	it('kein Verschieben durch die Zeitzone: der 1. bleibt der 1.', async () => {
		const { sichtbar, vorlesen } = await zeigen({ datum: '2026-12-01' });
		expect(zeilen(sichtbar)).toEqual(['Di.', '1']);
		expect(vorlesen.textContent).toBe('Dienstag, 1. Dezember');
	});

	it('Zeitraum im selben Monat: Monat kurz und „13–19“', async () => {
		const { sichtbar, vorlesen } = await zeigen({ von: '2026-12-13', bis: '2026-12-19' });
		expect(zeilen(sichtbar)).toEqual(['Dez.', '13–19']);
		expect(vorlesen.textContent).toBe('13. bis 19. Dezember');
	});

	it('Jänner wie im übrigen Projekt', async () => {
		const { sichtbar, vorlesen } = await zeigen({ von: '2027-01-03', bis: '2027-01-09' });
		expect(zeilen(sichtbar)).toEqual(['Jän.', '3–9']);
		expect(vorlesen.textContent).toBe('3. bis 9. Jänner');
	});

	it('Zeitraum über den Monatswechsel: zwei Zeilen mit Tag und Monat', async () => {
		const { marke, sichtbar, vorlesen } = await zeigen({ von: '2026-11-30', bis: '2026-12-06' });
		expect(zeilen(sichtbar)).toEqual(['30.11.–', '6.12.']);
		expect(vorlesen.textContent).toBe('30. November bis 6. Dezember');
		// Passt in 48 px Breite.
		for (const s of sichtbar.querySelectorAll('span')) {
			expect(s.scrollWidth).toBeLessThanOrEqual(marke.clientWidth);
		}
	});

	it('Ton als Datenattribut, Standard neutral; feste Größe 48 × 52', async () => {
		const neutral = await zeigen({ datum: '2026-11-22' });
		expect(neutral.marke.dataset.ton).toBe('neutral');
		const rect = neutral.marke.getBoundingClientRect();
		expect([rect.width, rect.height]).toEqual([48, 52]);
		const violett = await zeigen({ datum: '2026-12-06', ton: 'violett' });
		expect(violett.marke.dataset.ton).toBe('violett');
		expect(getComputedStyle(violett.marke).backgroundColor).not.toBe(
			getComputedStyle(neutral.marke).backgroundColor
		);
	});
});
