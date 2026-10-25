import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Gesamt-Review M3: Eine erfundene `?kind=` im Link wird ignoriert. Kein
 * Kind-Protokoll, keine Auswahl-Option und kein Protokolleintrag mit dieser
 * ID. Eigene Datei, weil `$app/state` hier für die ganze Datei mit einer
 * festen URL ersetzt wird.
 */
vi.mock('$app/state', () => ({
	page: { url: new URL('http://localhost/leitung/verwaltung/protokoll?kind=gibtsnicht') }
}));

describe('Protokoll-Seite: unbekanntes Kind im Link', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa';
	});

	it('?kind=gibtsnicht: Übersicht ohne Kind, Eintrag ohne kindId, keine Option', async () => {
		await render(Seite, {} as never);

		await expect.element(page.getByText('Katrin hat 6× eine Notfallkarte geöffnet')).toBeVisible();
		expect(page.getByText(/Alle gespeicherten Einträge zu/).elements()).toHaveLength(0);

		const angesehen = demo.protokoll.filter((e) => e.aktion === 'protokoll-angesehen');
		expect(angesehen).toHaveLength(1);
		expect(angesehen[0].kindId).toBeUndefined();
		expect(demo.protokoll.some((e) => e.kindId === 'gibtsnicht')).toBe(false);
		expect(document.querySelector('option[value="gibtsnicht"]')).toBeNull();
	});
});
