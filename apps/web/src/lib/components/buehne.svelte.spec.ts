import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import '#lib/design/tokens.css';
import Buehne from './Buehne.svelte';

/*
 * Bühne (D1, Spez. §2.1): das eine, das auf einer Seite jetzt zählt. Eine
 * `<section>` mit echter Überschrift (nie h1), keine Live-Region, die
 * Vignette ist Dekoration.
 */
const knoepfe = createRawSnippet(() => ({
	render: () => '<button type="button">Ich kann nicht</button>'
}));

describe('Bühne', () => {
	it('Überschrift h2, Section benannt über den Titel, kein role="status"', async () => {
		const { container } = await render(Buehne, {
			ueber: 'Du bist dran',
			titel: '22.–28. November',
			text: 'in 6 Tagen'
		});
		const section = container.querySelector('section')!;
		const h2 = section.querySelector('h2')!;
		expect(h2.textContent).toBe('22.–28. November');
		expect(section.getAttribute('aria-labelledby')).toBe(h2.id);
		expect(h2.id).not.toBe('');
		expect(container.querySelector('[role="status"], [aria-live]')).toBeNull();
		expect(container.querySelector('h1')).toBeNull();
		expect(section.textContent).toContain('Du bist dran');
		expect(section.textContent).toContain('in 6 Tagen');
	});

	it('Icon vor der Überzeile: Dekoration, das Wort trägt die Aussage', async () => {
		const { container } = await render(Buehne, {
			ueber: 'Geschafft',
			ueberIcon: 'circle-check',
			titel: 'Deine Dienstwoche'
		});
		const ueber = container.querySelector('.ueber')!;
		const icon = ueber.querySelector('svg')!;
		expect(icon).not.toBeNull();
		expect(icon.closest('[aria-hidden="true"]')).not.toBeNull();
		expect(ueber.textContent!.trim()).toBe('Geschafft');
		// Ohne `ueberIcon` kein Icon.
		const ohne = await render(Buehne, { ueber: 'Du bist dran', titel: 'X' });
		expect(ohne.container.querySelector('.ueber svg')).toBeNull();
	});

	it('Überschrift h3, wenn gewünscht', async () => {
		const { container } = await render(Buehne, { titel: 'Lager', ueberschrift: 'h3' });
		expect(container.querySelector('h3')!.textContent).toBe('Lager');
		expect(container.querySelector('h2')).toBeNull();
	});

	it('Vignette mit alt="" und ohne Verzerrung; klein 64 px', async () => {
		const { container } = await render(Buehne, {
			titel: 'Lager',
			bild: 'bilder/vignetten/leuchter.svg',
			bildGroesse: 'klein'
		});
		const bild = container.querySelector('img')!;
		expect(bild.getAttribute('alt')).toBe('');
		expect(bild.getAttribute('src')).toContain('bilder/vignetten/leuchter.svg');
		expect(getComputedStyle(bild).objectFit).toBe('contain');
		expect(bild.getBoundingClientRect().width).toBe(64);
	});

	it('ohne Bild kein img; Aktionen unten, kein Schatten', async () => {
		const { container } = await render(Buehne, { titel: 'Lager', aktionen: knoepfe });
		expect(container.querySelector('img')).toBeNull();
		const section = container.querySelector('section')!;
		expect(section.querySelector('.aktionen button')!.textContent).toBe('Ich kann nicht');
		expect(getComputedStyle(section).boxShadow).toBe('none');
	});

	it('Ton „hervor“ (D3): gelbe Hinweis-Fläche mit 2 px Petrol-Rand, Standard ohne Rand', async () => {
		const farbe = (wert: string) => {
			const probe = document.createElement('i');
			probe.style.color = wert;
			document.body.append(probe);
			const ergebnis = getComputedStyle(probe).color;
			probe.remove();
			return ergebnis;
		};
		const { container, unmount } = await render(Buehne, {
			ueber: 'Diese Woche bist du dran',
			titel: 'heute 9:30',
			ton: 'hervor'
		});
		const hervor = getComputedStyle(container.querySelector('section')!);
		expect(hervor.backgroundColor).toBe(farbe('var(--hinweis-flaeche)'));
		expect(hervor.borderTopWidth).toBe('2px');
		expect(hervor.borderTopStyle).toBe('solid');
		expect(hervor.borderTopColor).toBe(farbe('var(--akzent)'));
		await unmount();
		const { container: ruhig } = await render(Buehne, { titel: 'Lager' });
		const standard = getComputedStyle(ruhig.querySelector('section')!);
		expect(standard.backgroundColor).toBe(farbe('var(--akzent-hell)'));
		expect(standard.borderTopStyle).toBe('none');
	});
});
