import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import { feier, feiern } from '#lib/feier.svelte.ts';
import type { LeerBild } from '#lib/bilder.ts';
import Feier from './Feier.svelte';
import Leer from './Leer.svelte';

/*
 * Dritte Runde Animationen (User 28.11.): Konfetti für große Momente und
 * kleine Bewegung über den Bildern der Leerzustände.
 */
afterEach(() => vi.restoreAllMocks());

function ohneBewegung(an: boolean) {
	const echt = window.matchMedia.bind(window);
	vi.spyOn(window, 'matchMedia').mockImplementation((q: string) =>
		q.includes('reduced-motion') ? ({ matches: an } as MediaQueryList) : echt(q)
	);
}

describe('Feier', () => {
	it('erst nichts, nach feiern() Konfetti, das keine Klicks abfängt', async () => {
		ohneBewegung(false);
		const { container } = await render(Feier);
		expect(container.querySelector('.feier')).toBeNull();
		feiern();
		await expect.poll(() => container.querySelector('.feier')).not.toBeNull();
		const ebene = container.querySelector<HTMLElement>('.feier')!;
		expect(ebene.getAttribute('aria-hidden')).toBe('true');
		const stil = getComputedStyle(ebene);
		expect(stil.pointerEvents).toBe('none');
		expect(stil.position).toBe('fixed');
		expect(stil.overflow).toBe('hidden');
		expect(ebene.querySelectorAll('.teil').length).toBe(40);
		// Nach gut zwei Sekunden ist die Ebene wieder weg.
		await expect.poll(() => container.querySelector('.feier'), { timeout: 4000 }).toBeNull();
	});

	it('ohne Bewegung: kein Konfetti', () => {
		ohneBewegung(true);
		const vorher = feier.nr;
		feiern();
		expect(feier.nr).toBe(vorher);
	});
});

describe('Leer: Bewegung über dem Bild', () => {
	it.each([
		['lagerfeuer', '.funke'],
		['lichtung', '.falter'],
		['wegweiser', '.vogel'],
		['kalender-leer', '.blatt'],
		['kalender-erledigt', '.glitzer']
	] as [LeerBild, string][])(
		'%s: eigene Szene über dem unveränderten Bild',
		async (bild, merkmal) => {
			const { container } = await render(Leer, { titel: 'Nichts', bild });
			const szene = container.querySelector<SVGElement>('.leer-szene')!;
			expect(szene.getAttribute('aria-hidden')).toBe('true');
			expect(szene.querySelector(merkmal)).not.toBeNull();
			expect(getComputedStyle(szene).pointerEvents).toBe('none');
			// Das Bild selbst bleibt 112 × 112, die Bewegung bleibt im Rahmen.
			const rahmen = container.querySelector<HTMLElement>('.bild')!;
			expect(getComputedStyle(rahmen).overflow).toBe('hidden');
			const img = container.querySelector('img')!.getBoundingClientRect();
			expect([img.width, img.height]).toEqual([112, 112]);
			// Keine Endlosschleife (WCAG 2.2.2).
			for (const a of szene.getAnimations({ subtree: true }))
				expect(a.effect?.getTiming().iterations).not.toBe(Infinity);
		}
	);
});
