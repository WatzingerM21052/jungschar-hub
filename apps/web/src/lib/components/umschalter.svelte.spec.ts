import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import Umschalter from './Umschalter.svelte';

/*
 * Gleitende Markierung (User 28.11.): Die Fläche des gewählten Reiters
 * sitzt immer unter dem gewählten Reiter, auch direkt nach dem Wechsel.
 */
const optionen = [
	{ id: 'heute', label: 'Heute' },
	{ id: 'plan', label: 'Plan' },
	{ id: 'minis', label: 'Ausführlicher Name' }
];

function lage() {
	const z = document.querySelector<HTMLElement>('.zeiger')!;
	const a = document.querySelector<HTMLElement>('label.aktiv')!;
	return {
		x: z.style.translate,
		w: z.style.width,
		soll: `${a.offsetLeft}px`,
		sollW: `${a.offsetWidth}px`
	};
}

describe('Umschalter: gleitende Markierung', () => {
	it('liegt unter dem gewählten Reiter, auch nach jedem Wechsel', async () => {
		await render(Umschalter, { optionen, wert: 'heute', bezeichnung: 'Ansicht' });
		await expect.poll(() => document.querySelector('.zeiger')).not.toBeNull();
		for (const name of ['Ausführlicher Name', 'Plan', 'Heute']) {
			await page.getByRole('radio', { name }).click();
			await expect.poll(() => lage().x.startsWith(lage().soll)).toBe(true);
			expect(lage().w).toBe(lage().sollW);
		}
		expect(document.querySelector('.zeiger')?.getAttribute('aria-hidden')).toBe('true');
		// Der Reiter selbst trägt dann keine eigene Fläche mehr.
		expect(getComputedStyle(document.querySelector('label.aktiv')!).backgroundColor).toBe(
			'rgba(0, 0, 0, 0)'
		);
	});
});
