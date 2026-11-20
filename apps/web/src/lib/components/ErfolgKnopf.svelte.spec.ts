import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import '#lib/design/tokens.css';
import ErfolgKnopf from './ErfolgKnopf.svelte';

/*
 * „Kein Knopfdruck ohne Rückmeldung“ (User-Wunsch 20.11.): Erfolgszustand
 * mit Haken, erst danach die Aktion. In Tests ist die Dauer sonst 0.
 */
const text = (t: string) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));
const knopf = () => page.getByRole('button', { name: 'Ich kann' });

afterEach(() => vi.restoreAllMocks());

describe('ErfolgKnopf', () => {
	it('ohne Dauer (Tests): Aktion sofort, kein Erfolgszustand', async () => {
		const onaktion = vi.fn();
		await render(ErfolgKnopf, { ansage: 'Gemeldet', onaktion, children: text('Ich kann') });
		await knopf().click();
		expect(onaktion).toHaveBeenCalledTimes(1);
		expect(knopf().element().classList.contains('erfolgt')).toBe(false);
	});

	it('mit Dauer: grüner Haken, Ansage, gleiche Größe; erst danach die Aktion, Doppeltipp zählt nicht', async () => {
		const onaktion = vi.fn();
		await render(ErfolgKnopf, {
			variante: 'haupt',
			ansage: 'Gemeldet',
			dauer: 300,
			onaktion,
			children: text('Ich kann')
		});
		const k = knopf().element() as HTMLElement;
		const vorher = k.getBoundingClientRect();
		await knopf().click();
		expect(k.classList.contains('erfolgt')).toBe(true);
		expect(k.classList.contains('erfolg-gut')).toBe(true);
		expect(k.getAttribute('aria-disabled')).toBe('true');
		expect(document.querySelector('[aria-live="polite"]')!.textContent).toBe('Gemeldet');
		const haken = k.querySelector('.haken path')!;
		expect(haken.getAttribute('d')).toBe('M20 6 9 17l-5-5');
		const nachher = k.getBoundingClientRect();
		expect([nachher.width, nachher.height]).toEqual([vorher.width, vorher.height]);
		expect(getComputedStyle(k).transform).toBe('none');
		// Noch nicht ausgeführt, ein zweiter Tipp zählt nicht.
		k.click();
		expect(onaktion).not.toHaveBeenCalled();
		await expect.poll(() => onaktion.mock.calls.length, { timeout: 2000 }).toBe(1);
		expect(k.classList.contains('erfolgt')).toBe(false);
	});

	it('neutraler Ton (z. B. Zurückziehen)', async () => {
		await render(ErfolgKnopf, {
			ton: 'neutral',
			ansage: 'Zurückgezogen',
			dauer: 200,
			onaktion: vi.fn(),
			children: text('Ich kann')
		});
		await knopf().click();
		expect(knopf().element().classList.contains('erfolg-neutral')).toBe(true);
	});

	it('Review W2: scheitert die Prüfung, kommt kein Haken, die Aktion (mit ihrer Meldung) läuft sofort', async () => {
		const onaktion = vi.fn();
		const onlaeuft = vi.fn();
		await render(ErfolgKnopf, {
			ansage: 'Gemeldet',
			dauer: 300,
			pruefen: () => false,
			onlaeuft,
			onaktion,
			children: text('Ich kann')
		});
		await knopf().click();
		expect(onaktion).toHaveBeenCalledTimes(1);
		expect(knopf().element().classList.contains('erfolgt')).toBe(false);
		expect(document.querySelector('[aria-live="polite"]')!.textContent).toBe('');
		expect(onlaeuft).not.toHaveBeenCalled();
	});

	it('Review W2: Unmount mitten im Haken räumt den Timer auf und führt genau einmal aus', async () => {
		const onaktion = vi.fn();
		const onlaeuft = vi.fn();
		const { unmount } = await render(ErfolgKnopf, {
			ansage: 'Gemeldet',
			dauer: 300,
			pruefen: () => true,
			onlaeuft,
			onaktion,
			children: text('Ich kann')
		});
		await knopf().click();
		expect(onlaeuft).toHaveBeenLastCalledWith(true);
		expect(onaktion).not.toHaveBeenCalled();
		unmount();
		expect(onaktion).toHaveBeenCalledTimes(1);
		expect(onlaeuft).toHaveBeenLastCalledWith(false);
		await new Promise((r) => setTimeout(r, 450));
		expect(onaktion).toHaveBeenCalledTimes(1);
	});

	it('Review W2: gesperrt (Nachbar zeigt seinen Haken) – Tipp zählt nicht', async () => {
		const onaktion = vi.fn();
		await render(ErfolgKnopf, {
			ansage: 'Gemeldet',
			gesperrt: true,
			onaktion,
			children: text('Ich kann')
		});
		expect(knopf().element().getAttribute('aria-disabled')).toBe('true');
		// aria-disabled: Playwright klickt nicht, also direkt am Element.
		(knopf().element() as HTMLElement).click();
		expect(onaktion).not.toHaveBeenCalled();
	});

	it('Review K6: verschwindet der Knopf, kommt der Fokus auf das Ziel statt auf body', async () => {
		const ziel = document.createElement('h2');
		ziel.tabIndex = -1;
		ziel.textContent = 'Bitte erledigen';
		document.body.append(ziel);
		const { unmount } = await render(ErfolgKnopf, {
			ansage: 'Erledigt',
			fokusZiel: () => ziel,
			onaktion: () => unmount(),
			children: text('Ich kann')
		});
		(knopf().element() as HTMLElement).focus();
		await knopf().click();
		await expect.poll(() => document.activeElement).toBe(ziel);
		ziel.remove();
	});

	it('weniger Bewegung: Haken sofort ohne Übergang, kürzer', async () => {
		const echt = window.matchMedia.bind(window);
		vi.spyOn(window, 'matchMedia').mockImplementation((q: string) =>
			q.includes('reduced-motion') ? ({ matches: true } as MediaQueryList) : echt(q)
		);
		const onaktion = vi.fn();
		await render(ErfolgKnopf, {
			ansage: 'Gemeldet',
			dauer: 5000,
			onaktion,
			children: text('Ich kann')
		});
		await knopf().click();
		expect(knopf().element().classList.contains('erfolgt')).toBe(true);
		// Höchstens 0,5 s statt 5 s.
		await expect.poll(() => onaktion.mock.calls.length, { timeout: 1500 }).toBe(1);
	});
});
