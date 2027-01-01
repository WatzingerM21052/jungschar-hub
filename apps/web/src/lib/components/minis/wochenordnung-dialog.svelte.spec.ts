import { page } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Wochenordnung } from '#lib/minis/wochenordnung.ts';
import { geraet } from '#lib/testraum/art.ts';
import * as ordnung from '#lib/echt/wochenordnung.svelte.ts';
import WochenordnungDialog from './WochenordnungDialog.svelte';

/* Laden und Lesen sind nachgestellt, Vergleichen und Auswählen sind echt. */
vi.mock('#lib/echt/wochenordnung.svelte.ts', () => ({
	blaetterLaden: vi.fn(),
	blattLesen: vi.fn(),
	gottesdiensteImKalender: vi.fn(() => [
		{ id: 'a', start: '2027-01-09T19:00', titel: 'Vorabendgottesdienst' },
		{ id: 'b', start: '2027-01-10T10:00', titel: 'Pfarrgottesdienst' },
		{ id: 'c', start: '2027-01-08T19:00', titel: 'Abendmesse' }
	]),
	gottesdiensteUebernehmen: vi.fn(async () => undefined),
	wochenordnungGesehen: vi.fn()
}));
const BLATT: Wochenordnung = {
	...{ von: '2027-01-04', bis: '2027-01-10', keine: ['2027-01-08'] },
	termine: [
		{ start: '2027-01-06T09:00', titel: 'Festgottesdienst', messe: true },
		{ start: '2027-01-09T17:00', titel: 'Rosenkranzgebet', messe: false },
		{ start: '2027-01-09T19:00', titel: 'Vorabendgottesdienst', messe: true },
		{ start: '2027-01-10T09:30', titel: 'Pfarrgottesdienst', messe: true }
	]
};
const JETZT = '2027-01-04T10:00';
const haken = (name: string | RegExp) => page.getByRole('checkbox', { name });

describe('Gottesdienste aus der Wochenordnung', () => {
	const vorher = geraet.echt;
	beforeEach(() => {
		geraet.echt = true;
		vi.clearAllMocks();
		vi.mocked(ordnung.blaetterLaden).mockResolvedValue([BLATT]);
	});
	afterEach(() => void (geraet.echt = vorher));

	it('hakt Messen an, zeigt Eingetragenes und die alte Uhrzeit, und trägt nur Gewähltes ein', async () => {
		await render(WochenordnungDialog, { offen: true, jetzt: JETZT });
		await expect.element(haken(/Festgottesdienst/)).toBeChecked();
		await expect.element(haken(/Rosenkranz/)).not.toBeChecked();
		await expect.element(haken(/Vorabend/)).toBeDisabled();
		await expect.element(page.getByText('bisher 10:00')).toBeVisible();
		await expect.element(page.getByText('Laut Wochenordnung kein Gottesdienst')).toBeVisible();
		await haken(/Festgottesdienst/).click();
		await page.getByRole('button', { name: '1 eintragen' }).click();
		await vi.waitFor(() => expect(ordnung.gottesdiensteUebernehmen).toHaveBeenCalledOnce());
		const [zeilen] = vi.mocked(ordnung.gottesdiensteUebernehmen).mock.calls[0];
		expect(zeilen).toMatchObject([
			{ start: '2027-01-10T09:30', stand: 'zeit', bisher: { id: 'b' } }
		]);
	});

	it('nicht erreichbar: PDF selbst wählen; ein fremdes PDF wird klar abgelehnt', async () => {
		vi.mocked(ordnung.blaetterLaden).mockResolvedValue(null);
		vi.mocked(ordnung.blattLesen).mockResolvedValueOnce(null).mockResolvedValueOnce(BLATT);
		await render(WochenordnungDialog, { offen: true, jetzt: JETZT });
		await expect.element(page.getByText('Nicht gelesen')).toBeVisible();
		const waehlen = async () => {
			const feld = document.querySelector<HTMLInputElement>('input[type="file"]')!;
			const dt = new DataTransfer();
			dt.items.add(new File(['x'], 'w.pdf', { type: 'application/pdf' }));
			feld.files = dt.files;
			feld.dispatchEvent(new Event('change', { bubbles: true }));
		};
		await waehlen();
		await expect.element(page.getByText(/sieht nicht wie eine Wochenordnung aus/)).toBeVisible();
		await waehlen();
		await expect.element(haken(/Festgottesdienst/)).toBeChecked();
	});
});
