import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Randfälle im Stammblatt (Abschlussrunde F4/F5): Kinder ohne Gruppe sehen nur
 * Verantwortliche und Admin (Spez. §3.2), Kinder ohne Geburtsdatum gibt es bei
 * Jugendlichen, die es nicht angegeben haben. Beides darf die Seite nicht
 * crashen lassen.
 */
describe('Stammblatt: Kind ohne Gruppe und ohne Geburtsdatum', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.ichId = 'p-johanna'; // Admin: sieht auch Kinder ohne Gruppe (Spez. §3.2).
	});

	it('zeigt „ohne Gruppe“, „Alter offen“ und „Geboren —“, ohne zu crashen', async () => {
		const kind = demo.kinder.find((k) => k.id === 'k-ben')!;
		kind.gruppen = [];
		delete kind.geburtsdatum;

		await page.viewport(390, 844);
		await render(Seite, { data: { kindId: 'k-ben' } } as never);

		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Ben Huber');
		await expect.element(page.getByText('ohne Gruppe').first()).toBeVisible();
		await expect.element(page.getByText('Alter offen')).toBeVisible();

		const geborenDd = [...document.querySelectorAll('dt')].find(
			(dt) => dt.textContent === 'Geboren'
		)?.nextElementSibling;
		expect(geborenDd?.textContent).toBe('—');
	});
});
