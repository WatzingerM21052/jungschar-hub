import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Randfälle im Stammblatt (Abschlussrunde F4/F5): Kinder ohne Gruppe sehen nur
 * Verantwortliche und Admin (Spez. §3.2), Kinder ohne Geburtsdatum gibt es bei
 * Jugendlichen, die es nicht angegeben haben. Beides darf die Seite nicht
 * crashen lassen. Der frühere Absturz (gruppe.id an KinderListe) und „kein
 * Alter im Abenteuer-Pass“ passieren nur am PC, darum ein Test je Gerät.
 */
describe('Stammblatt: Kind ohne Gruppe und ohne Geburtsdatum', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.ichId = 'p-johanna'; // Admin: sieht auch Kinder ohne Gruppe (Spez. §3.2).
	});
	afterEach(() => page.viewport(414, 896));

	it('Handy: zeigt „ohne Gruppe“, „Alter offen“ und „Geboren —“, ohne zu crashen', async () => {
		const kind = demo.kinder.find((k) => k.id === 'k-ben')!;
		kind.gruppen = [];
		delete kind.geburtsdatum;

		await page.viewport(390, 844);
		await render(Seite, { data: { kindId: 'k-ben' } } as never);

		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Ben Huber');
		// Seit B1 §6 ohne Überzeile: „ohne Gruppe“ steht im Untertitel neben dem Alter.
		expect(document.querySelector('.seitenkopf p')?.textContent).toBe('Alter offen · ohne Gruppe');

		const geborenDd = [...document.querySelectorAll('dt')].find(
			(dt) => dt.textContent === 'Geboren'
		)?.nextElementSibling;
		expect(geborenDd?.textContent).toBe('—');
	});

	it('PC: keine Kinderliste (keine Gruppe), Ausweis ohne Alter, ohne zu crashen', async () => {
		const kind = demo.kinder.find((k) => k.id === 'k-ben')!;
		kind.gruppen = [];
		delete kind.geburtsdatum;

		await page.viewport(1440, 900);
		await render(Seite, { data: { kindId: 'k-ben' } } as never);

		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Ben Huber');
		expect(document.querySelector('nav[aria-label^="Kinder der Gruppe"]')).toBeNull();
		const kennung = document.querySelector('.ausweis .kennung');
		expect(kennung?.textContent).toContain('ohne Gruppe');
		// Ohne Alter fehlt das Feld ganz; ohne Gruppe zählt „Jungschar seit“.
		const etiketten = [...document.querySelectorAll('.ausweis .felder dt')].map(
			(d) => d.textContent
		);
		expect(etiketten).not.toContain('Alter');
		expect(etiketten).toContain('Jungschar seit');
	});
});
