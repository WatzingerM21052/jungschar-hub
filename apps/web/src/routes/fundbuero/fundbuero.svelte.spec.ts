import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Nacht-Durchsicht 6.12. (Regel „jede Größe passt“): Jede Ansicht zeigt
 * höchstens 24 Fundstücke, darunter Blättern. Ansichten seit 13.12.:
 * Fundzettel (Standard), Fundregal, Schaufenster, Wäscheleine.
 */
describe('Fundbüro: Ansichten', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		designsZuruecksetzen();
		anmelden('eltern');
	});
	afterEach(() => designsZuruecksetzen());

	it('100 Fundstücke: 24 an der Korkwand, Seite 2 zeigt die nächsten', async () => {
		const vorlage = demo.fundstuecke[0];
		for (let n = 0; n < 100; n++)
			demo.fundstuecke.push({ ...vorlage, id: `f-viel-${n}`, was: `Socke ${n}` });
		await render(Seite, {} as never);
		expect(document.querySelector('ul.fund-liste.zettelwand')).not.toBeNull();
		expect(document.querySelectorAll('ul.fund-liste > li')).toHaveLength(24);
		const erste = document.querySelector('ul.fund-liste .name')!.textContent;
		await page.getByRole('button', { name: 'Nächste Seite' }).click();
		await expect
			.poll(() => document.querySelector('ul.fund-liste .name')!.textContent)
			.not.toBe(erste);
		expect(document.querySelectorAll('ul.fund-liste > li')).toHaveLength(24);
	});

	for (const [ansicht, klasse] of [
		['zettel', 'zettelwand'],
		['regal', 'faecher'],
		['schaufenster', 'auslage'],
		['leine', 'wand']
	] as const) {
		it(`${ansicht}: Antippen öffnet die Detailansicht mit „Das gehört uns!“`, async () => {
			designSetzen('fundbuero', ansicht);
			await render(Seite, {} as never);
			expect(document.querySelector(`ul.fund-liste.${klasse}`)).not.toBeNull();
			await page.getByRole('button', { name: /^Trinkflasche/ }).click();
			await expect.element(page.getByRole('button', { name: 'Das gehört uns!' })).toBeVisible();
		});
	}

	it('Fundzettel: gemeldetes Stück zeigt „Gemeldet“ und einen abgerissenen Streifen', async () => {
		demo.fundGemeldet.push(demo.fundstuecke[0].id);
		await render(Seite, {} as never);
		const zettel = document.querySelector('ul.fund-liste > li')!;
		expect(zettel.classList.contains('ist-gemeldet')).toBe(true);
		expect(zettel.textContent).toContain('Gemeldet');
		expect(zettel.querySelectorAll('.streifen .weg')).toHaveLength(1);
	});
});
