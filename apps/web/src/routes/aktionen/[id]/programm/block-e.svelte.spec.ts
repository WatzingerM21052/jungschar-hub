import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import RitualWahl from '#lib/components/rituale/RitualWahl.svelte';
import { aktionen } from '#lib/demo/aktionen.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen, meldungRueckgaengig } from '#lib/meldung.svelte.ts';
import Programm from './+page.svelte';
import AktionDetail from '../+page.svelte';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

/* Block E1 (19.12.): Lagerprogramm an der Lager-Aktion. */
const lager = aktionen.find((a) => a.id === 'lager-2027')!;
const zeigen = () =>
	render(Programm, { data: { aktion: lager }, params: { id: lager.id } } as never);

beforeEach(() => {
	demoZuruecksetzen();
});

describe('Block E1: Lagerprogramm', () => {
	it('Familien sehen nur „Nur für die Leitung“', async () => {
		anmelden('eltern');
		await zeigen();
		await expect.element(page.getByText('Nur für die Leitung')).toBeVisible();
		expect(document.querySelector('.lager-raster')).toBeNull();
	});

	it('zeigt der Leitung sieben Tage, Stand und Gesamtmaterial', async () => {
		anmelden('leitung');
		await zeigen();
		await expect.element(page.getByText('12 von 21 Blöcken geplant')).toBeVisible();
		expect(document.querySelectorAll('.tag').length).toBe(7);
		await expect
			.element(page.getByRole('heading', { name: 'Material fürs ganze Lager' }))
			.toBeVisible();
		expect(document.querySelectorAll('.material li').length).toBe(12);
	});

	it('Regentag zeigt den Plan B an Stelle des Programms', async () => {
		anmelden('leitung');
		await zeigen();
		await page.getByRole('switch', { name: /Regentag/ }).click();
		await page.getByRole('tab', { name: /Mi/ }).click();
		await expect
			.element(
				page.getByRole('button', { name: /Vormittag, 08:30–12:00: Stationenlauf im Haus, Plan B/ })
			)
			.toBeInTheDocument();
	});

	it('füllt einen offenen Block mit einem eigenen Punkt, Rückgängig leert ihn wieder', async () => {
		anmelden('leitung');
		await zeigen();
		await page.getByRole('tab', { name: /Fr/ }).click();
		const tag = page.getByRole('region', { name: /Lagertag/ });
		await tag.getByRole('button', { name: /Vormittag.*noch offen/ }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('radio', { name: 'Eigener Punkt' }).click();
		await dialog.getByRole('textbox', { name: 'Was' }).fill('Schnitzeljagd im Dorf');
		await dialog.getByRole('checkbox', { name: 'Katrin' }).click();
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		await expect
			.poll(() => {
				const p = demo.lagerplaene[lager.id].tage[4].bloecke.vormittag.punkt;
				return p && 'frei' in p ? p.frei.titel : null;
			})
			.toBe('Schnitzeljagd im Dorf');
		expect(demo.lagerplaene[lager.id].tage[4].bloecke.vormittag.wer).toEqual(['p-katrin']);
		meldungRueckgaengig(meldungen.liste.at(-1)!.id);
		await expect
			.poll(() => demo.lagerplaene[lager.id].tage[4].bloecke.vormittag.punkt)
			.toBeUndefined();
	});

	it('Leitung ohne „planen“ sieht das Programm nur', async () => {
		anmelden('leitung');
		demo.personen.find((p) => p.id === demo.ichId)!.eingeschraenkt = ['planen'];
		await zeigen();
		await expect.element(page.getByText(/Dir fehlt das Recht „planen“/)).toBeVisible();
		const block = document.querySelector<HTMLButtonElement>('.block');
		expect(block?.disabled).toBe(true);
	});

	it('Aktionsseite: Karte zum Lagerprogramm nur für die Leitung', async () => {
		anmelden('leitung');
		const { unmount } = await render(AktionDetail, { data: { aktion: lager } } as never);
		await expect.element(page.getByRole('link', { name: /Lagerprogramm/ })).toBeVisible();
		unmount();
		anmelden('eltern');
		await render(AktionDetail, { data: { aktion: lager } } as never);
		expect(document.querySelector('.lager-karte')).toBeNull();
	});
});

describe('Block-D-Rest: Ritual an der falschen Stelle', () => {
	it('weist darauf hin, wenn ein Abschluss-Ritual vorne steht', async () => {
		await render(RitualWahl, {
			ritual: 'ri-kerze-aus',
			name: 'Phase 1',
			stelle: 'einstieg'
		} as never);
		await expect.element(page.getByText('Passt eher an den Schluss der Stunde.')).toBeVisible();
	});
});
