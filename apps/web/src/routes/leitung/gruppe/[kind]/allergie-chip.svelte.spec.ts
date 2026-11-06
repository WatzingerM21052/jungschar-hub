import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { allergenName } from '#lib/allergene.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Design-Runde D1 (Spez. §1, Zustandskette 8): Der Chip im Stammblatt nennt die
 * Allergen-Kurznamen und springt zur Notfallkarte, öffnet sie aber nicht. Darum
 * entsteht kein Protokolleintrag. Die Kinderliste am PC zeigt „Allergie“ sichtbar.
 */
const kurz = (id: Parameters<typeof allergenName>[0]) => allergenName(id).replace(/\s*\(.*\)$/, '');

describe('Stammblatt Lena (Leitung): Allergie-Chip', () => {
	beforeEach(async () => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-katrin';
		await page.viewport(1440, 900);
	});
	afterEach(() => page.viewport(414, 896));

	it('Kette 8: Chip „Allergie: …“ mit Warn-Icon, Tipp springt zur Notfallkarte, sie bleibt zu, kein Protokoll', async () => {
		const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
		lena.notfall.allergene = ['H', 'G'];
		await render(Seite, { data: { kindId: 'k-lena' } } as never);
		const blick = page.getByRole('list', { name: 'Auf einen Blick' });
		const chip = blick.getByRole('link', { name: /Allergie:/ });
		await expect.element(chip).toBeVisible();
		expect(chip.element().textContent!.replace(/\s+/g, ' ').trim()).toBe(
			`Allergie: ${kurz('H')}, ${kurz('G')}`
		);
		// Das Warn-Icon ist dekorativ (Rework P1).
		expect(chip.element().querySelector('svg[aria-hidden="true"]')).not.toBeNull();
		expect(kurz('H')).toBe('Schalenfrüchte');
		expect(chip.element().getAttribute('href')).toBe('#notfall');

		const notfall = document.getElementById('notfall') as HTMLDetailsElement;
		const vorher = demo.protokoll.length;
		await chip.click();
		expect(notfall.open).toBe(false);
		expect(demo.protokoll.length).toBe(vorher);
	});

	it('Kinderliste am PC: „Allergie“ steht sichtbar neben dem Warn-Icon', async () => {
		demo.kinder.find((k) => k.id === 'k-lena')!.notfall.allergene = ['H'];
		await render(Seite, { data: { kindId: 'k-lena' } } as never);
		const liste = page.getByRole('navigation', { name: /Kinder der Gruppe/ });
		const zeile = liste.getByRole('link', { name: /Lena/ });
		await expect.element(zeile.getByText(/Allergie/)).toBeVisible();
	});
});
