import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { kindProtokollFreigeben } from '#lib/demo/protokollAktionen.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import KindProtokollKopf from './KindProtokollKopf.svelte';

/*
 * Freigabe-Status im Kind-Protokoll (Paket 6, Fix-Runde 1): Genannt werden
 * nur Konten, die das Protokoll gerade wirklich sehen dürfen
 * (`kontoDarfKindProtokoll`). Wirkt die Freigabe für niemand mehr, steht ein
 * eigener Satz da, „Zurücknehmen“ bleibt im Menü.
 */
const STICHTAG = '2026-10-25';
const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;

describe('KindProtokollKopf: Freigabe-Status', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa';
	});

	it('Kette 13: Sophie wählt „Nur Zustimmungen“, die Freigabe an die Eltern wirkt nicht mehr', async () => {
		expect(kindProtokollFreigeben('k-sophie', ['k-familie-mayr'], STICHTAG)).toBe(true);
		await render(KindProtokollKopf, {
			kindId: 'k-sophie',
			kindName: 'Sophie Mayr',
			stichtag: STICHTAG
		});
		await expect.element(page.getByText(/Freigegeben für Familie Mayr seit/)).toBeVisible();

		kind('k-sophie').sichtbarFuerEltern = 'zustimmungen';

		await expect.element(page.getByText('Die Freigabe wirkt derzeit für niemand.')).toBeVisible();
		expect(page.getByText(/Freigegeben für/).elements()).toHaveLength(0);
		// Sophies eigenes Konto kann weiter freigegeben werden.
		expect(page.getByText(/hat kein verbundenes Konto/).elements()).toHaveLength(0);
		await expect
			.element(page.getByRole('button', { name: 'Für die Familie freigeben…' }))
			.toBeVisible();
		// Zurücknehmen bleibt möglich.
		await page.getByRole('button', { name: 'Weitere Aktionen: Protokoll von Sophie' }).click();
		await expect.element(page.getByRole('button', { name: 'Freigabe zurücknehmen' })).toBeVisible();
	});

	it('Konto aus kind.eltern entfernt: niemand genannt, nie zugleich mit „Freigegeben für“', async () => {
		expect(kindProtokollFreigeben('k-lena', ['k-familie-berger'], STICHTAG)).toBe(true);
		await render(KindProtokollKopf, {
			kindId: 'k-lena',
			kindName: 'Lena Berger',
			stichtag: STICHTAG
		});
		await expect.element(page.getByText(/Freigegeben für Familie Berger seit/)).toBeVisible();
		expect(page.getByText(/hat kein verbundenes Konto/).elements()).toHaveLength(0);

		kind('k-lena').eltern = [];

		// Ein einziger Satz statt zwei (Gesamt-Review M1).
		await expect
			.element(
				page.getByText('Die Freigabe wirkt derzeit für niemand, Lena hat kein verbundenes Konto.', {
					exact: true
				})
			)
			.toBeVisible();
		expect(page.getByText('Die Freigabe wirkt derzeit für niemand.').elements()).toHaveLength(0);
		expect(page.getByText('Lena hat kein verbundenes Konto.').elements()).toHaveLength(0);
		expect(page.getByText(/Freigegeben für/).elements()).toHaveLength(0);
		expect(
			page.getByRole('button', { name: 'Für die Familie freigeben…' }).elements()
		).toHaveLength(0);
	});

	it('Zurücknehmen: Rückfrage mit pruefen, ist die Freigabe schon weg, bleibt der Dialog offen', async () => {
		expect(kindProtokollFreigeben('k-lena', ['k-familie-berger'], STICHTAG)).toBe(true);
		await render(KindProtokollKopf, {
			kindId: 'k-lena',
			kindName: 'Lena Berger',
			stichtag: STICHTAG
		});
		await page.getByRole('button', { name: 'Weitere Aktionen: Protokoll von Lena' }).click();
		await page.getByRole('button', { name: 'Freigabe zurücknehmen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Freigabe zurücknehmen?' });
		await expect.element(dialog).toBeVisible();

		// Zwischendurch (z. B. in einem anderen Tab) schon zurückgenommen.
		kind('k-lena').protokollFreigabe = undefined;
		await dialog.getByRole('button', { name: 'Zurücknehmen' }).click();
		await expect.element(dialog.getByText('Die Freigabe ist schon zurückgenommen.')).toBeVisible();
		expect(
			demo.protokoll.filter((e) => e.aktion === 'kind-protokoll-zurueckgenommen')
		).toHaveLength(0);
	});
});
