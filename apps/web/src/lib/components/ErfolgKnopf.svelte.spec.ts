import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import '#lib/design/tokens.css';
import { alleMeldungenSchliessen, meldungen } from '#lib/meldung.svelte.ts';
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
			dauer: 2000,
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
		const haken = k.querySelector('path.haken')!;
		expect(haken.getAttribute('d')).toBe('M20 6 9 17l-5-5');
		const nachher = k.getBoundingClientRect();
		expect([nachher.width, nachher.height]).toEqual([vorher.width, vorher.height]);
		expect(getComputedStyle(k).transform).toBe('none');
		// Noch nicht ausgeführt, ein zweiter Tipp zählt nicht.
		k.click();
		expect(onaktion).not.toHaveBeenCalled();
		await expect.poll(() => onaktion.mock.calls.length, { timeout: 8000 }).toBe(1);
		expect(k.classList.contains('erfolgt')).toBe(false);
	});

	it('`absenden`: Erfolg erst nach dem Ja des Servers, ein Nein steht als Text da', async () => {
		const onaktion = vi.fn();
		let antworten: (text: string | undefined) => void = () => {};
		const absenden = vi.fn(() => new Promise<string | undefined>((ja) => (antworten = ja)));
		const props = { absenden, onaktion, children: text('Ich kann') };
		const r = await render(ErfolgKnopf, props);
		await knopf().click();
		await expect.element(knopf()).toHaveAttribute('aria-disabled', 'true');
		expect(onaktion).not.toHaveBeenCalled();
		antworten('Das geht nicht mehr.');
		await expect.poll(() => meldungen.liste.map((m) => m.text)).toContain('Das geht nicht mehr.');
		expect(onaktion).not.toHaveBeenCalled();
		await knopf().click();
		antworten(undefined);
		await expect.poll(() => onaktion.mock.calls.length).toBe(1);

		// Geht es gar nicht, fragt der Knopf den Server nicht und meldet keinen Erfolg.
		await r.rerender({ ...props, pruefen: () => false });
		await knopf().click();
		expect(absenden).toHaveBeenCalledTimes(2);
		expect(onaktion).toHaveBeenCalledTimes(1);
		alleMeldungenSchliessen();
	});

	it('neutraler Ton (z. B. Zurückziehen)', async () => {
		await render(ErfolgKnopf, {
			ton: 'neutral',
			ansage: 'Zurückgezogen',
			// Lang genug, dass der Haken auch auf einem ausgelasteten Rechner noch steht.
			dauer: 2000,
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
			dauer: 2000,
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
		await new Promise((r) => setTimeout(r, 2200));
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
			onaktion: () => {
				unmount();
			},
			children: text('Ich kann')
		});
		(knopf().element() as HTMLElement).focus();
		await knopf().click();
		await expect.poll(() => document.activeElement).toBe(ziel);
		ziel.remove();
	});

	it('setzt die Aktion den Fokus selbst (auch nach await), bleibt er dort statt auf dem Ersatzziel', async () => {
		const ziel = document.createElement('h2');
		ziel.tabIndex = -1;
		const eigenes = document.createElement('h2');
		eigenes.tabIndex = -1;
		document.body.append(ziel, eigenes);
		const { unmount } = await render(ErfolgKnopf, {
			art: 'feiern',
			dauer: 50,
			fokusZiel: () => ziel,
			onaktion: async () => {
				unmount();
				await Promise.resolve();
				eigenes.focus();
			},
			children: text('Ich kann')
		});
		(knopf().element() as HTMLElement).focus();
		await knopf().click();
		await expect.poll(() => document.activeElement).toBe(eigenes);
		await new Promise((r) => setTimeout(r, 100));
		expect(document.activeElement).toBe(eigenes);
		ziel.remove();
		eigenes.remove();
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

	/* Haken app-weit (28.11.): je Handlung eine eigene, passende Rückmeldung. */
	describe('Arten der Rückmeldung', () => {
		const rm = () => knopf().element().querySelector('.rm') as HTMLElement;

		it('speichern (Standard): grüne Fläche mit Haken, kein Flieger, kein Konfetti', async () => {
			await render(ErfolgKnopf, { dauer: 5000, onaktion: vi.fn(), children: text('Ich kann') });
			await knopf().click();
			const k = knopf().element();
			expect(k.classList.contains('erfolg-speichern')).toBe(true);
			expect(rm().classList.contains('aktiv')).toBe(true);
			expect(rm().querySelector('.haken')).not.toBeNull();
			expect(rm().querySelector('.flieger, .deckel, .stern')).toBeNull();
			// Standard-Ansage je Art, wenn die Seite keine nennt.
			expect(document.querySelector('[aria-live="polite"]')!.textContent).toBe('Gespeichert');
		});

		it.each([
			['absagen', '.links'],
			['ablehnen', '.stempel'],
			['zurueckziehen', '.flieger'],
			['verlassen', '.geht'],
			['loeschen', '.deckel'],
			['daheim', '.tuer']
		] as const)('%s: grau statt Grün oder Rot, eigene Szene, kein Haken', async (art, merkmal) => {
			await render(ErfolgKnopf, {
				variante: 'gefahr',
				art,
				dauer: 5000,
				onaktion: vi.fn(),
				children: text('Ich kann')
			});
			const k = knopf().element() as HTMLElement;
			await knopf().click();
			expect(k.classList.contains('erfolg-neutral')).toBe(true);
			expect(rm().classList.contains('neutral')).toBe(true);
			expect(rm().querySelector(merkmal)).not.toBeNull();
			expect(rm().querySelector('.haken')).toBeNull();
		});

		it('senden: Papierflieger fliegt zu einer Person, die einen Haken bekommt; Knopf bewegt sich nicht', async () => {
			await render(ErfolgKnopf, {
				variante: 'haupt',
				art: 'senden',
				dauer: 5000,
				onaktion: vi.fn(),
				children: text('Ich kann')
			});
			const k = knopf().element() as HTMLElement;
			await knopf().click();
			expect(k.classList.contains('erfolg-senden')).toBe(true);
			const flieger = rm().querySelector('.flaeche .flieger');
			expect(flieger).not.toBeNull();
			// Der Flug läuft (Animation gesetzt, nicht „none“).
			expect(getComputedStyle(flieger!).animationName).not.toBe('none');
			// Die Fläche schneidet den Flieger ab, er bleibt im Knopf.
			expect(getComputedStyle(rm().querySelector('.flaeche')!).overflow).toBe('hidden');
			expect(rm().querySelectorAll('.person')).toHaveLength(1);
			expect(rm().querySelector('.abzeichen')).not.toBeNull();
			expect(getComputedStyle(k).transform).toBe('none');
			expect(document.querySelector('[aria-live="polite"]')!.textContent).toBe('Gesendet');
		});

		it.each([
			['loeschen', '.blatt', '.deckel', 'Gelöscht'],
			['verteilen', '.flieger.viele', '.person', 'Verschickt'],
			['aufnehmen', '.neu', '.dabei', 'Aufgenommen'],
			['feiern', '.stern', '.funke', 'Geschafft']
		] as const)(
			'%s: eigene Szene in der Knopffläche, Größe bleibt, nur solange es läuft',
			async (art, a, b, ansage) => {
				const onaktion = vi.fn();
				await render(ErfolgKnopf, {
					variante: 'haupt',
					art,
					dauer: 2000,
					onaktion,
					children: text('Ich kann')
				});
				const k = knopf().element() as HTMLElement;
				const vorher = k.getBoundingClientRect();
				expect(k.querySelector('.buehne')).toBeNull();
				await knopf().click();
				expect(k.querySelector(`.flaeche ${a}`)).not.toBeNull();
				expect(k.querySelector(`.flaeche ${b}`)).not.toBeNull();
				const nachher = k.getBoundingClientRect();
				expect([nachher.width, nachher.height]).toEqual([vorher.width, vorher.height]);
				expect(getComputedStyle(k).transform).toBe('none');
				expect(getComputedStyle(rm().querySelector('.flaeche')!).overflow).toBe('hidden');
				expect(document.querySelector('[aria-live="polite"]')!.textContent).toBe(ansage);
				await expect.poll(() => onaktion.mock.calls.length, { timeout: 8000 }).toBe(1);
				expect(k.querySelector('.buehne')).toBeNull();
			}
		);

		it('Löschen ist grau', async () => {
			await render(ErfolgKnopf, {
				art: 'loeschen',
				// Lang genug, dass auch ein langsamer Rechner den Zustand noch sieht.
				dauer: 5000,
				onaktion: vi.fn(),
				children: text('Ich kann')
			});
			await knopf().click();
			expect(knopf().element().classList.contains('erfolg-neutral')).toBe(true);
		});

		it('weniger Bewegung: kein Flieger und kein Konfetti, nur der fertige Zustand', async () => {
			const echt = window.matchMedia.bind(window);
			vi.spyOn(window, 'matchMedia').mockImplementation((q: string) =>
				q.includes('reduced-motion') ? ({ matches: true } as MediaQueryList) : echt(q)
			);
			const onaktion = vi.fn();
			await render(ErfolgKnopf, {
				art: 'feiern',
				dauer: 5000,
				onaktion,
				children: text('Ich kann')
			});
			await knopf().click();
			expect(knopf().element().classList.contains('erfolgt')).toBe(true);
			await expect.poll(() => onaktion.mock.calls.length, { timeout: 1500 }).toBe(1);
		});

		it('eigene Klasse der Seite bleibt, die Erfolgs-Klassen gehen nicht verloren', async () => {
			await render(ErfolgKnopf, {
				class: 'unten',
				dauer: 5000,
				onaktion: vi.fn(),
				children: text('Ich kann')
			});
			await knopf().click();
			const k = knopf().element();
			expect(k.classList.contains('unten')).toBe(true);
			expect(k.classList.contains('erfolg-knopf')).toBe(true);
			expect(k.classList.contains('erfolgt')).toBe(true);
		});

		it('type="submit": kein natives Absenden, Enter im Feld läuft über die Rückmeldung', async () => {
			const form = document.createElement('form');
			const absenden = vi.fn((e: Event) => e.preventDefault());
			form.addEventListener('submit', absenden);
			form.innerHTML = '<input aria-label="Name" /><input aria-label="Ort" />';
			document.body.append(form);
			const onaktion = vi.fn();
			try {
				await render(ErfolgKnopf, {
					target: form,
					props: {
						type: 'submit',
						art: 'senden',
						dauer: 2000,
						onaktion,
						children: text('Ich kann')
					}
				});
				const feld = form.querySelector('input')!;
				feld.focus();
				await userEvent.keyboard('{Enter}');
				expect(knopf().element().classList.contains('erfolgt')).toBe(true);
				expect(absenden).not.toHaveBeenCalled();
				await expect.poll(() => onaktion.mock.calls.length, { timeout: 8000 }).toBe(1);
				expect(absenden).not.toHaveBeenCalled();
			} finally {
				form.remove();
			}
		});

		it('zuerst: Aktion sofort (Zwischenablage), Haken danach, kein zweites Ausführen', async () => {
			const onaktion = vi.fn();
			const { unmount } = await render(ErfolgKnopf, {
				zuerst: true,
				ansage: 'Kopiert',
				dauer: 2000,
				onaktion,
				children: text('Ich kann')
			});
			await knopf().click();
			expect(onaktion).toHaveBeenCalledTimes(1);
			expect(knopf().element().classList.contains('erfolgt')).toBe(true);
			unmount();
			await new Promise((r) => setTimeout(r, 2200));
			expect(onaktion).toHaveBeenCalledTimes(1);
		});
	});
});
