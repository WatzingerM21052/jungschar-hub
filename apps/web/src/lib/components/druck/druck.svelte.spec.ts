import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { startGruppenstunden, verknuepfteSpiele } from '#lib/demo/gruppenstunden.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { schritte } from '#lib/demo/spiele.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { druckBeobachten } from '#lib/drucken.svelte.ts';
import { DRUCK_SCHLUESSEL, druckWahl, druckWahlSetzen } from '#lib/druckwahl.svelte.ts';
import SpielSeite from '../../../routes/spiele/[id]/+page.svelte';
import StundenSeite from '../../../routes/gruppenstunden/[id]/+page.svelte';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(() => Promise.resolve()),
	beforeNavigate: vi.fn(),
	afterNavigate: vi.fn()
}));

/* Druckblätter und Druckdialog (H8, 23.12.). */
const props = (id: string) => ({ data: { id }, params: { id } }) as never;
const blatt = () => document.querySelector<HTMLElement>('.druckblatt');
let aufraeumen: () => void;

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('eltern');
	druckWahlSetzen({ farbe: 'sw', stunde: 'ablauf' });
	aufraeumen = druckBeobachten();
});
afterEach(() => {
	aufraeumen();
	vi.restoreAllMocks();
	localStorage.removeItem(DRUCK_SCHLUESSEL);
});

describe('Druckblatt', () => {
	it('gibt es nur, solange gedruckt wird, mit allen Schritten des Spiels', async () => {
		const spiel = demo.spiele.find((s) => s.id === 'weisser-hai')!;
		await render(SpielSeite, props(spiel.id));
		expect(blatt()).toBeNull();
		window.dispatchEvent(new Event('beforeprint'));
		const text = blatt()!.textContent!;
		expect(text).toContain(spiel.titel);
		for (const s of schritte(spiel)) expect(text).toContain(s);
		expect(blatt()!.classList.contains('bunt')).toBe(false);
		window.dispatchEvent(new Event('afterprint'));
		await expect.poll(blatt).toBeNull();
	});

	it('Gruppenstunde: Anleitungen der Spiele nur im Umfang „Ablauf und Spiele“', async () => {
		const g = startGruppenstunden.find((x) => x.id === 'sp-kennenlernen-draussen')!;
		const letzter = schritte(verknuepfteSpiele(g, demo.spiele)[0]).at(-1)!;
		await render(StundenSeite, props(g.id));
		window.dispatchEvent(new Event('beforeprint'));
		expect(blatt()!.querySelectorAll('.phasen > li')).toHaveLength(g.phasen.length);
		expect(blatt()!.textContent).not.toContain(letzter);
		druckWahlSetzen({ stunde: 'spiele' });
		await expect.poll(() => blatt()!.textContent).toContain(letzter);
	});
});

describe('Druckdialog', () => {
	it('merkt sich die Farbe und druckt danach', async () => {
		const drucken = vi.spyOn(window, 'print').mockImplementation(() => {});
		await render(SpielSeite, props('weisser-hai'));
		await page.getByRole('button', { name: 'Spiel drucken' }).click();
		const dialog = page.getByRole('dialog', { name: 'Drucken' });
		await expect.element(dialog.getByRole('radio', { name: /Schwarz-Weiß/ })).toBeChecked();
		expect(dialog.getByRole('radio', { name: /Ablauf/ }).elements()).toHaveLength(0);
		await dialog.getByRole('radio', { name: /Bunt/ }).click();
		await dialog.getByRole('button', { name: 'Drucken' }).click();
		await expect.poll(() => drucken.mock.calls.length).toBe(1);
		expect(druckWahl.farbe).toBe('bunt');
		expect(JSON.parse(localStorage.getItem(DRUCK_SCHLUESSEL)!).farbe).toBe('bunt');
	});

	it('Abbrechen ändert nichts; Umfang nur bei Stunden mit Spielen', async () => {
		const drucken = vi.spyOn(window, 'print').mockImplementation(() => {});
		await render(StundenSeite, props('sp-kennenlernen-draussen'));
		await page.getByRole('button', { name: 'Gruppenstunde drucken' }).click();
		const dialog = page.getByRole('dialog', { name: 'Drucken' });
		await dialog.getByRole('radio', { name: /Ablauf und Spiele/ }).click();
		await dialog.getByRole('button', { name: 'Abbrechen' }).click();
		expect(druckWahl.stunde).toBe('ablauf');
		expect(drucken).not.toHaveBeenCalled();
	});
});
