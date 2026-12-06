import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Nacht-Durchsicht 6.12. (Regel „jede Größe passt“): Die Holzwand zeigt
 * höchstens 24 Fundstücke, darunter Blättern.
 */
describe('Fundbüro: Blättern', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('eltern');
	});

	it('100 Fundstücke: 24 an der Wand, Seite 2 zeigt die nächsten', async () => {
		const vorlage = demo.fundstuecke[0];
		for (let n = 0; n < 100; n++)
			demo.fundstuecke.push({ ...vorlage, id: `f-viel-${n}`, was: `Socke ${n}` });
		await render(Seite, {} as never);
		expect(document.querySelectorAll('ul.wand > li')).toHaveLength(24);
		const erste = document.querySelector('ul.wand .name')!.textContent;
		await page.getByRole('button', { name: 'Nächste Seite' }).click();
		await expect.poll(() => document.querySelector('ul.wand .name')!.textContent).not.toBe(erste);
		expect(document.querySelectorAll('ul.wand > li')).toHaveLength(24);
	});
});
