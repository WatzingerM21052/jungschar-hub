import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { leitungsEinzelAufgaben } from '#lib/demo/aufgabenJetzt.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Aufgaben from './aufgaben/+page.svelte';
import Leitungsraum from './+page.svelte';
import Werkzeuge from './werkzeuge/+page.svelte';

/* Leitungsraum (H9, 23.12.): die neuen Ansichten, die Suche, „Aufgaben“ und „Alle Werkzeuge“. */
vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 10, 0) });
});
/* Ohne laufenden Router: Die Adresse prüft leitungsraum.e2e.ts. */
vi.mock('$app/navigation', () => ({
	goto: vi.fn(() => Promise.resolve()),
	beforeNavigate: vi.fn(),
	afterNavigate: vi.fn(),
	replaceState: vi.fn()
}));
const TAG = '2026-12-12';
const text = () => (document.body.textContent ?? '').replace(/\s+/g, ' ');
const suche = () => page.getByRole('combobox', { name: 'Was möchtest du tun?' });

beforeEach(async () => {
	demoZuruecksetzen();
	designsZuruecksetzen();
	await page.viewport(1440, 900);
});
afterEach(async () => {
	designsZuruecksetzen();
	await page.viewport(414, 896);
});

describe('Ansichten des Leitungsraums', () => {
	it('Standard ist die Übersicht', async () => {
		anmelden('leitung');
		await render(Leitungsraum);
		await expect.element(page.getByRole('region', { name: 'Zuerst erledigen' })).toBeVisible();
		await expect.element(page.getByRole('region', { name: 'Als Nächstes' })).toBeVisible();
		expect(page.getByRole('region', { name: 'Deine Bereiche' }).elements()).toHaveLength(0);
	});

	for (const ansicht of ['uebersicht', 'stunde', 'tafel', 'woche'] as const) {
		it(`${ansicht}: Suche, alle Aufgaben, Werkzeuge und eigene Kinder sind erreichbar`, async () => {
			anmelden('leitung');
			designSetzen('leitungsraum', ansicht);
			await render(Leitungsraum);
			await expect.element(suche()).toBeVisible();
			const zahl = leitungsEinzelAufgaben(TAG).length;
			await expect
				.element(page.getByRole('link', { name: new RegExp(`Alle ${zahl} Aufgaben`) }))
				.toBeVisible();
			await expect.element(page.getByRole('link', { name: 'Alle Werkzeuge' })).toBeVisible();
			await expect.element(page.getByRole('link', { name: /^Meine Kinder/ })).toBeVisible();
			expect(document.querySelectorAll('h1')).toHaveLength(1);
		});

		it(`${ansicht}: Markus (nur Minis) sieht keine Gruppen und keine Verwaltung`, async () => {
			anmelden('minis');
			designSetzen('leitungsraum', ansicht);
			await render(Leitungsraum);
			await expect.element(suche()).toBeVisible();
			expect(text()).not.toContain('Gruppenstunde Füchse');
			expect(page.getByRole('link', { name: /^Verwaltung/ }).elements()).toHaveLength(0);
			expect(page.getByRole('link', { name: /^Meine Kinder/ }).elements()).toHaveLength(0);
		});
	}
});

describe('Suche „Was möchtest du tun?“', () => {
	it('Pfeile wandern, Escape schließt, Enter öffnet den Dialog', async () => {
		anmelden('leitung');
		await render(Leitungsraum);
		await suche().click();
		await userEvent.keyboard('info an');
		const treffer = page.getByRole('option');
		await expect.element(treffer.first()).toBeVisible();
		await expect.element(treffer.first()).toHaveAttribute('aria-selected', 'true');
		await expect.element(suche()).toHaveAttribute('aria-expanded', 'true');
		await userEvent.keyboard('{Escape}');
		await expect.element(suche()).toHaveAttribute('aria-expanded', 'false');
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(suche()).toHaveAttribute('aria-expanded', 'true');
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByRole('dialog')).toBeVisible();
	});
});

describe('Seite „Aufgaben“', () => {
	it('zählt wie der Leitungsraum, filtert nach Dringend und nach Text', async () => {
		anmelden('admin');
		await render(Aufgaben);
		const alle = leitungsEinzelAufgaben(TAG);
		const dringend = alle.filter((a) => a.dringend);
		expect(dringend.length).toBeGreaterThan(0);
		await expect.element(page.getByText(`Alle ${alle.length}`, { exact: true })).toBeVisible();
		await page.getByText(`Dringend ${dringend.length}`, { exact: true }).click();
		await expect
			.element(page.getByRole('heading', { name: 'Hat noch Zeit' }))
			.not.toBeInTheDocument();
		expect(document.querySelectorAll('.liste li')).toHaveLength(dringend.length);
		await page.getByRole('searchbox', { name: 'Aufgaben durchsuchen' }).fill('gibt es nicht');
		await page.getByRole('button', { name: 'Alle Aufgaben zeigen' }).click();
		await expect
			.poll(() => document.querySelectorAll('.liste li').length)
			.toBe(Math.min(10, alle.length));
	});
});

describe('Seite „Alle Werkzeuge“', () => {
	it('zeigt der GL keine Verwaltung, dem Admin schon', async () => {
		anmelden('leitung');
		const gl = await render(Werkzeuge);
		await expect.element(page.getByRole('heading', { name: 'Gruppe & Kinder' })).toBeVisible();
		expect(page.getByRole('heading', { name: 'Verwaltung' }).elements()).toHaveLength(0);
		await gl.unmount();
		anmelden('admin');
		await render(Werkzeuge);
		await expect.element(page.getByRole('heading', { name: 'Verwaltung' })).toBeVisible();
	});
});
