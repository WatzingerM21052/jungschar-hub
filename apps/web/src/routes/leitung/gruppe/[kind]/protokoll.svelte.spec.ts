import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Verdrahtung der Seite mit dem Protokoll (Spez. §6): Notfallkarte und
 * Abholung einmal pro Seitenbesuch und Kind, egal wie oft man auf- und
 * zuklappt oder Sprungmarken benutzt. Gerendert wird die echte Seite.
 */
const anzahl = (aktion: string, kindId: string) =>
	demo.protokoll.filter((e) => e.aktion === aktion && e.kindId === kindId).length;

const notfallSummary = () => document.querySelector<HTMLElement>('#notfall summary')!;
const notfallOffen = () => document.querySelector<HTMLDetailsElement>('#notfall')!.open;

async function klickNotfall(offenDanach: boolean) {
	notfallSummary().click();
	await expect.poll(notfallOffen).toBe(offenDanach);
}

describe('Stammblatt: Protokoll einmal pro Besuch', () => {
	beforeEach(() => demoZuruecksetzen());
	afterEach(() => page.viewport(414, 896));

	it('Handy: Notfallkarte öffnen, schließen, wieder öffnen → genau ein Eintrag', async () => {
		await page.viewport(390, 844);
		await render(Seite, { data: { kindId: 'k-ben' } } as never);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Ben Huber');
		expect(anzahl('notfallkarte-geoeffnet', 'k-ben')).toBe(0);
		expect(anzahl('abholung-angesehen', 'k-ben')).toBe(0);

		await klickNotfall(true);
		await expect.poll(() => anzahl('notfallkarte-geoeffnet', 'k-ben')).toBe(1);
		await klickNotfall(false);
		await klickNotfall(true);
		await expect.element(page.getByText('Kontakt 1')).toBeVisible();
		expect(anzahl('notfallkarte-geoeffnet', 'k-ben')).toBe(1);
	});

	it('PC: Abholung beim Anzeigen einmal, Sprungmarke und Zuklappen ändern nichts, anderes Kind zählt neu', async () => {
		await page.viewport(1440, 900);
		const seite = await render(Seite, { data: { kindId: 'k-ben' } } as never);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Ben Huber');
		await expect.poll(() => anzahl('abholung-angesehen', 'k-ben')).toBe(1);
		expect(anzahl('notfallkarte-geoeffnet', 'k-ben')).toBe(0);

		const notfallMarke = page
			.getByRole('navigation', { name: 'Sprungmarken' })
			.getByRole('link', { name: 'Notfallkarte', exact: true });
		await notfallMarke.click();
		await expect.poll(notfallOffen).toBe(true);
		await notfallMarke.click();
		await klickNotfall(false);
		await klickNotfall(true);
		await expect.element(page.getByText('Kontakt 1')).toBeVisible();
		expect(anzahl('notfallkarte-geoeffnet', 'k-ben')).toBe(1);
		expect(anzahl('abholung-angesehen', 'k-ben')).toBe(1);

		// Gleiches Kind, neues data-Objekt (z. B. Klick aufs aktive Kind): kein neuer Besuch.
		await seite.rerender({ data: { kindId: 'k-ben' } } as never);
		await klickNotfall(false);
		await klickNotfall(true);
		await expect.element(page.getByText('Kontakt 1')).toBeVisible();
		expect(anzahl('notfallkarte-geoeffnet', 'k-ben')).toBe(1);
		expect(anzahl('abholung-angesehen', 'k-ben')).toBe(1);

		// Anderes Kind: Abholung neu (+1), Notfallkarte wieder zu, bis man sie öffnet.
		await seite.rerender({ data: { kindId: 'k-clara' } } as never);
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Clara Leitner');
		await expect.poll(() => anzahl('abholung-angesehen', 'k-clara')).toBe(1);
		expect(notfallOffen()).toBe(false);
		expect(anzahl('notfallkarte-geoeffnet', 'k-clara')).toBe(0);
		await klickNotfall(true);
		await expect.poll(() => anzahl('notfallkarte-geoeffnet', 'k-clara')).toBe(1);
		expect(demo.protokoll.filter((e) => e.aktion === 'abholung-angesehen')).toHaveLength(2);
		expect(demo.protokoll.filter((e) => e.aktion === 'notfallkarte-geoeffnet')).toHaveLength(2);
	});
});
