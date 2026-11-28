import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Seite from './+page.svelte';

/*
 * „Überrasch mich“ (User 28.11.): Der Würfel zieht ein Spiel aus den
 * aktuellen Treffern, klappt es auf und sagt es an.
 */
describe('Spielesammlung: Überrasch mich', () => {
	it('klappt genau ein Spiel auf, sagt es an und markiert es', async () => {
		await render(Seite);
		await page.getByRole('button', { name: 'Überrasch mich' }).click();
		await expect
			.poll(() => document.querySelectorAll('.details').length, { timeout: 3000 })
			.toBe(1);
		const karte = document.querySelector<HTMLElement>('.karte.gezogen')!;
		expect(karte).not.toBeNull();
		const titel = karte.querySelector('h2')!.textContent!.trim();
		expect(document.activeElement).toBe(karte.querySelector('h2'));
		await expect.poll(() => document.body.textContent).toContain(`Wie wär’s mit „${titel}“?`);
	});

	it('zieht nie zweimal hintereinander dasselbe', async () => {
		await render(Seite);
		const knopf = page.getByRole('button', { name: 'Überrasch mich' });
		let vorher = '';
		for (let n = 0; n < 4; n++) {
			await knopf.click();
			await expect
				.poll(() => document.querySelector('.karte.gezogen h2')?.textContent ?? '', {
					timeout: 3000
				})
				.not.toBe(vorher);
			vorher = document.querySelector('.karte.gezogen h2')!.textContent!;
		}
	});
});
