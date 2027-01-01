import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { fuehrerscheinSetzen, fuehrerscheinVon } from '#lib/demo/minisFuehrerschein.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { FUEHRERSCHEIN, gekonnt } from '#lib/minis/fuehrerschein.ts';
import MiniFuehrerschein from './MiniFuehrerschein.svelte';

const goto = vi.hoisted(() => vi.fn(() => Promise.resolve()));
vi.mock('$app/navigation', () => ({ goto, beforeNavigate: () => {}, afterNavigate: () => {} }));

/* Mini-Führerschein (Entscheidung 0046). Amelie ist in Vorbereitung, Jonas nicht. */
const AMELIE = 'k-amelie';
const zeigen = () => render(MiniFuehrerschein, { kindId: AMELIE, name: 'Amelie' });

beforeEach(() => {
	demoZuruecksetzen();
	goto.mockClear();
	anmelden('minis');
});

describe('Mini-Führerschein', () => {
	it('abhaken bis zur Aufnahme, danach sind die Haken weg', async () => {
		await zeigen();
		await expect.element(page.getByText('4 von 10')).toBeVisible();
		await expect.element(page.getByRole('button', { name: /Aufnehmen/ })).not.toBeInTheDocument();
		await page.getByRole('checkbox', { name: /^Gaben bringen/ }).click();
		await expect.element(page.getByText('5 von 10')).toBeVisible();
		for (const p of FUEHRERSCHEIN) fuehrerscheinSetzen(AMELIE, p.id, true);
		await page.getByRole('button', { name: /Aufnehmen/ }).click();
		expect(demo.minisMerkmale[AMELIE]).toBeUndefined();
		expect(fuehrerscheinVon(AMELIE)).toBeNull();
		expect(goto).toHaveBeenCalledWith(`/minis/urkunde/${AMELIE}`);
	});

	it('nur für Minis in Vorbereitung, Unbekanntes fällt weg', () => {
		expect(fuehrerscheinVon('k-jonas')).toBeNull();
		expect(fuehrerscheinSetzen('k-jonas', 'gaben', true)).toBe(false);
		expect(gekonnt(['gaben', 'alt', 'gewand', 'gaben'])).toEqual(['gewand', 'gaben']);
	});

	it('eine andere Familie sieht nichts und hakt nichts ab', async () => {
		anmelden('eltern');
		await zeigen();
		await expect.element(page.getByText('Mini-Führerschein')).not.toBeInTheDocument();
		expect(fuehrerscheinSetzen(AMELIE, 'gaben', true)).toBe(false);
	});

	it('die eigene Familie sieht den Stand ohne Kästchen', async () => {
		anmelden('eltern');
		demo.minisMerkmale = {
			...demo.minisMerkmale,
			'k-jonas': { inVorbereitung: true, kann: ['gewand'] }
		};
		await render(MiniFuehrerschein, { kindId: 'k-jonas', name: 'Jonas' });
		await expect.element(page.getByText('1 von 10')).toBeVisible();
		expect(page.getByRole('checkbox').elements()).toHaveLength(0);
	});
});
