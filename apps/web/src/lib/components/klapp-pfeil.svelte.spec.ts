import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import KlappPfeil from './KlappPfeil.svelte';

/*
 * Aufklapper-Pfeil (User 28.11.): derselbe Pfeil dreht sich statt das
 * Symbol hart zu wechseln.
 */
describe('KlappPfeil', () => {
	it('runter: zu ohne Drehung, offen um 180°', async () => {
		const zu = await render(KlappPfeil, { offen: false });
		const pfeil = document.querySelector('.klapp-pfeil')!;
		expect(pfeil.getAttribute('aria-hidden')).toBe('true');
		expect(pfeil.classList.contains('offen')).toBe(false);
		zu.unmount();
		await render(KlappPfeil, { offen: true });
		const offen = document.querySelector('.klapp-pfeil.offen.runter')!;
		expect(offen).not.toBeNull();
		await expect.poll(() => getComputedStyle(offen).rotate).toBe('180deg');
	});

	it('rechts: offen um 90°', async () => {
		await render(KlappPfeil, { offen: true, art: 'rechts' });
		const pfeil = document.querySelector('.klapp-pfeil.rechts')!;
		await expect.poll(() => getComputedStyle(pfeil).rotate).toBe('90deg');
	});
});
