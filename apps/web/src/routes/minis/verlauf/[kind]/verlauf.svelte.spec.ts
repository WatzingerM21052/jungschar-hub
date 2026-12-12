import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Feste Testuhr: Die Startdaten hängen am Stichtag (`demoStichtag`), und nach
 * dem letzten Testtag läuft die Demo im 8-Wochen-Kreis. Ohne feste Uhr wären
 * die Erwartungen dieser Datei vom echten Kalender abhängig.
 */
vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 10, 0) });
});

/*
 * Verlauf eines eigenen Minis (P9f2b §4.2) aus Sicht der Familie Berger.
 * Review Block 4 N4: Ersatz für „Vergangene Wochen“ – ein vergangener
 * Gottesdienst steht mit „da“ in seiner Dienstwoche.
 */
const seite = (kindId: string) =>
	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- PageProps im Test
	render(Seite, { data: { kindId } } as any);

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('eltern');
});

describe('Verlauf der Familie', () => {
	it('vergangener Gottesdienst erscheint mit „da“', async () => {
		const erfasst = demo.minisAnwesenheit.find((a) => a.da.includes('k-jonas'));
		expect(erfasst).toBeDefined();
		const { container } = await seite('k-jonas');
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Verlauf von Jonas');
		const g = demo.termine.find((t) => t.id === erfasst!.gottesdienstId)!;
		const titel = `${g.titel}, ${Number(g.start.slice(8, 10))}.${Number(g.start.slice(5, 7))}.`;
		const teil = [...container.querySelectorAll('li[data-art="dienstwoche"] .teile li')].find(
			(li) => li.textContent!.includes(titel)
		);
		expect(teil?.textContent).toMatch(/\bda\b/);
	});

	it('fremdes Kind: neutraler Hinweis ohne Namen', async () => {
		await seite('k-elias');
		await expect.element(page.getByText('Diesen Verlauf kannst du nicht sehen.')).toBeVisible();
		expect(document.body.textContent).not.toContain('Elias');
	});
});
