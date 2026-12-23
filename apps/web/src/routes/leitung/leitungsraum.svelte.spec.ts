import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Leitungsraum from './+page.svelte';

/*
 * Entscheidung F4 (11.11., Gesamt-Review B10): Ein reiner Minis-Verantwortlicher
 * (Markus) sieht unter „Die nächsten 7 Tage“ nur Pfarr- und Minis-Termine,
 * keine Gruppenstunden. Katrin (GL Füchse) sieht weiter alle.
 */
/* Feste Testuhr (wie wochenplan.spec.ts): sonst hängt die Woche am echten Datum. */
vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 10, 0) });
});

const woche = () => page.getByRole('region', { name: 'Die nächsten 7 Tage' });

describe('Leitungsraum: Die nächsten 7 Tage je Rolle', () => {
	beforeEach(async () => {
		demoZuruecksetzen();
		designSetzen('leitungsraum', 'klassisch');
		await page.viewport(1440, 900);
	});
	afterEach(async () => {
		designsZuruecksetzen();
		await page.viewport(414, 896);
	});

	it('Markus (nur Minis): keine Gruppenstunden der Füchse oder Wichtel', async () => {
		anmelden('minis');
		await render(Leitungsraum);
		await expect.element(woche()).toBeVisible();
		const text = woche().element().textContent ?? '';
		expect(text).toContain('Minis');
		expect(text).not.toContain('Füchse');
		expect(text).not.toContain('Wichtel');
	});

	it('Katrin (GL): sieht die Gruppenstunden weiter', async () => {
		anmelden('leitung');
		await render(Leitungsraum);
		await expect.element(woche()).toBeVisible();
		expect(woche().element().textContent).toContain('Füchse');
	});
});
