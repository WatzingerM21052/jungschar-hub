import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import RitualWahl from '#lib/components/rituale/RitualWahl.svelte';
import { startAktionen } from '#lib/demo/aktionen.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen, meldungRueckgaengig } from '#lib/meldung.svelte.ts';
import Programm from './+page.svelte';
import AktionDetail from '../+page.svelte';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

/* Block E1 (19.12.): Lagerprogramm an der Lager-Aktion. */
const lager = startAktionen.find((a) => a.id === 'lager-2027')!;
const zeigen = () =>
	render(Programm, { data: { id: lager.id }, params: { id: lager.id } } as never);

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
		await expect.element(page.getByText('12 von 21', { exact: true })).toBeVisible();
		expect(document.querySelectorAll('[role=tab]').length).toBe(7);
		await expect
			.element(page.getByRole('heading', { name: 'Material fürs ganze Lager' }))
			.toBeVisible();
		// Übersichtlich nach dem, was zu tun ist; „Haben wir“ zugeklappt.
		await expect.element(page.getByRole('radio', { name: /Zu besorgen \d+/ })).toBeInTheDocument();
		expect(document.querySelector<HTMLDetailsElement>('details.fehlt')?.open).toBe(true);
		expect(document.querySelector<HTMLDetailsElement>('details.pruefen')?.open).toBe(true);
		expect(document.querySelector<HTMLDetailsElement>('details.haben')?.open).toBe(false);
	});

	it('Materialliste: Suche und Tagfilter, Abhaken schiebt nach „Eingepackt“', async () => {
		anmelden('leitung');
		await zeigen();
		await page.getByRole('searchbox', { name: 'Material suchen' }).fill('Kompass');
		await expect.element(page.getByText(/Kompasse \(einer je Gruppe\)/)).toBeVisible();
		expect(document.querySelectorAll('.mat-liste li').length).toBe(1);
		await page.getByRole('checkbox', { name: /Kompasse/ }).click();
		await expect.element(page.getByText(/^1 von \d+ eingepackt/)).toBeInTheDocument();
		expect(document.querySelector('details.eingepackt')?.textContent).toContain('Kompasse');
		await page.getByRole('searchbox', { name: 'Material suchen' }).fill('');
		await page.getByRole('combobox', { name: 'Material nach Tag filtern' }).click();
		await page.getByRole('option', { name: /Mi 14\./ }).click();
		const chips = [...document.querySelectorAll('.mat-liste .chip')].map(
			(c) => c.textContent ?? ''
		);
		expect(chips.length).toBeGreaterThan(0);
		expect(chips.every((c) => /^(Vormittag|Abend)( \(Plan B\))?$|^auch /.test(c))).toBe(true);
	});

	it('Materialliste: Status-Filter und Sortierung nach Tag und A–Z', async () => {
		anmelden('leitung');
		await zeigen();
		document.querySelector<HTMLElement>('.status-chip.haben')?.click();
		const zeilen = () => [...document.querySelectorAll('.mat-liste .zeile')];
		await expect.poll(() => zeilen().every((z) => z.classList.contains('haben'))).toBe(true);
		expect(zeilen().length).toBeGreaterThan(0);
		document.querySelector<HTMLElement>('.status-chip.alle')?.click();
		await page.getByRole('combobox', { name: 'Material sortieren' }).click();
		await page.getByRole('option', { name: 'Nach Tag' }).click();
		await expect
			.poll(() => document.querySelector('details.tag-0 .g-titel')?.textContent)
			.toMatch(/Mo 12\./);
		await page.getByRole('combobox', { name: 'Material sortieren' }).click();
		await page.getByRole('option', { name: 'A–Z' }).click();
		await expect.poll(() => document.querySelectorAll('details.gruppe').length).toBe(0);
		const namen = zeilen().map(
			(z) => z.querySelector('.name')?.firstChild?.textContent?.trim() ?? ''
		);
		expect(namen.slice(0, 30)).toEqual(
			[...namen.slice(0, 30)].sort((a, b) => a.localeCompare(b, 'de'))
		);
	});

	it('Tagesablauf: Jause und neuen Block dazu, alle Tage bekommen ihn', async () => {
		anmelden('leitung');
		await zeigen();
		await page.getByRole('tab', { name: /Di/ }).click();
		await page.getByRole('button', { name: /Tagesablauf bearbeiten: Di/ }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('button', { name: 'Fester Punkt' }).click();
		await dialog.getByRole('button', { name: 'Programmblock' }).click();
		await dialog.getByRole('textbox', { name: 'Name von Eintrag 8' }).fill('Jause');
		await dialog.getByLabelText('Uhrzeit von Jause').fill('20:00');
		await dialog.getByRole('textbox', { name: 'Name von Programmblock 9' }).fill('Lagerfeuer');
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		// Jause liegt nach dem Abend, der neue Block danach, vor der Nachtruhe.
		await expect
			.poll(() => demo.lagerplaene[lager.id].ablauf.map((e) => e.text))
			.toContain('Lagerfeuer');
		await expect.element(page.getByText(/^\d+ von 26$/)).toBeVisible();
		meldungRueckgaengig(meldungen.liste.at(-1)!.id);
		await expect.element(page.getByText('12 von 21', { exact: true })).toBeVisible();
	});

	it('Tagesablauf: Fehler werden genannt, nichts wird gespeichert', async () => {
		anmelden('leitung');
		await zeigen();
		await page.getByRole('tab', { name: /Di/ }).click();
		await page.getByRole('button', { name: /Tagesablauf bearbeiten: Di/ }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('button', { name: 'Mittagessen entfernen' }).click();
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(dialog.getByText(/fehlt ein fester Punkt/)).toBeVisible();
		expect(demo.lagerplaene[lager.id].ablauf.some((e) => e.id === 'mittag')).toBe(true);
	});

	it('Regentag zeigt den Plan B an Stelle des Programms', async () => {
		anmelden('leitung');
		await zeigen();
		await page.getByRole('switch', { name: /Regentag/ }).click();
		await page.getByRole('tab', { name: /Mi/ }).click();
		await expect
			.element(
				page.getByRole('button', {
					name: /Vormittag · .*Stationenlauf im Haus.*08:30–12:00, Plan B/
				})
			)
			.toBeInTheDocument();
	});

	it('füllt einen offenen Block mit einem eigenen Punkt, Rückgängig leert ihn wieder', async () => {
		anmelden('leitung');
		await zeigen();
		await page.getByRole('tab', { name: /Fr/ }).click();
		const tag = page.getByRole('region', { name: /Lagertag/ });
		await tag.getByRole('button', { name: /Vormittag.*Noch offen/ }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('radio', { name: 'Eigener Punkt' }).click();
		await dialog.getByRole('textbox', { name: 'Was' }).fill('Schnitzeljagd im Dorf');
		await dialog.getByRole('checkbox', { name: 'Katrin' }).click();
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		await expect
			.poll(() => {
				const p = demo.lagerplaene[lager.id].tage[4].bloecke.vormittag?.punkt;
				return p && 'frei' in p ? p.frei.titel : null;
			})
			.toBe('Schnitzeljagd im Dorf');
		expect(demo.lagerplaene[lager.id].tage[4].bloecke.vormittag?.wer).toEqual(['p-katrin']);
		meldungRueckgaengig(meldungen.liste.at(-1)!.id);
		await expect
			.poll(() => demo.lagerplaene[lager.id].tage[4].bloecke.vormittag?.punkt)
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
		const { unmount } = await render(AktionDetail, { data: { id: lager.id } } as never);
		await expect.element(page.getByRole('link', { name: /Lagerprogramm/ })).toBeVisible();
		await expect.element(page.getByRole('link', { name: /Lager-Organisation/ })).toBeVisible();
		unmount();
		anmelden('eltern');
		await render(AktionDetail, { data: { id: lager.id } } as never);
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
