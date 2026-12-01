import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import '#lib/design/tokens.css';
import Zeile from './Zeile.svelte';

/*
 * Zeile in einer Karte (D1, Spez. §2.4): mit `href` ein Link, mit `onclick`
 * ein Knopf, sonst ein `<div>`. Der Pfeil ist ein Icon, kein Textzeichen.
 * Mit `hinten` gibt es keinen Pfeil, und die Zeile ist nicht als Ganzes
 * klickbar, damit keine Knöpfe in Links stecken.
 */
const knopfHinten = createRawSnippet(() => ({
	render: () => '<button type="button">Zusagen</button>'
}));

describe('Zeile', () => {
	it('mit href: ein Link mit Titel, Unterzeile und Pfeil-Icon', async () => {
		const { container } = await render(Zeile, {
			titel: 'Wann ich nicht kann',
			text: 'Noch kein Zeitraum eingetragen',
			href: '/minis'
		});
		const link = container.querySelector('a')!;
		expect(link.getAttribute('href')).toBe('/minis');
		expect(link.textContent).toContain('Wann ich nicht kann');
		expect(link.textContent).toContain('Noch kein Zeitraum eingetragen');
		const pfeil = link.querySelector('svg.icon')!;
		expect(pfeil.getAttribute('aria-hidden')).toBe('true');
		expect(link.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
	});

	it('mit onclick: ein Knopf mit Pfeil, der auslöst', async () => {
		const klick = vi.fn();
		const { container } = await render(Zeile, { titel: 'Vergangene Wochen', onclick: klick });
		const knopf = container.querySelector('button')!;
		expect(knopf.getAttribute('type')).toBe('button');
		expect(knopf.querySelector('svg.icon')).not.toBeNull();
		knopf.click();
		expect(klick).toHaveBeenCalledOnce();
	});

	it('ohne beides: ein div ohne Pfeil', async () => {
		const { container } = await render(Zeile, { titel: 'Pfarrheim' });
		expect(container.querySelector('a, button')).toBeNull();
		expect(container.querySelector('div.zeile')).not.toBeNull();
		expect(container.querySelector('svg.icon')).toBeNull();
	});

	it('mit hinten: kein Pfeil, die Zeile ist kein Link, nur der Titel', async () => {
		const { container } = await render(Zeile, {
			titel: 'Gruppenstunde',
			href: '/kalender',
			hinten: knopfHinten
		});
		const zeile = container.querySelector<HTMLElement>('.zeile')!;
		expect(zeile.tagName).toBe('DIV');
		expect(container.querySelector('svg.icon')).toBeNull();
		// Der Knopf steckt in keinem Link.
		const knopf = container.querySelector('button')!;
		expect(knopf.closest('a')).toBeNull();
		expect(container.querySelector('a')!.textContent!.trim()).toBe('Gruppenstunde');
	});

	it('Hover ändert nur den Hintergrund, kein transform', async () => {
		const { container } = await render(Zeile, { titel: 'Plan', href: '/minis' });
		const link = container.querySelector('a')!;
		await page.getByRole('link', { name: 'Plan' }).hover();
		expect(getComputedStyle(link).transform).toBe('none');
		const probe = document.createElement('i');
		probe.style.color = 'var(--hintergrund)';
		document.body.append(probe);
		const ziel = getComputedStyle(probe).color;
		probe.remove();
		// Die Farbe blendet in 0,15 s über.
		await expect.poll(() => getComputedStyle(link).backgroundColor).toBe(ziel);
	});

	it('aufgeklappt (D3): aria-expanded am Knopf, Pfeil nach unten bzw. oben', async () => {
		const pfad = (el: Element) => el.querySelector('svg.icon path')!.getAttribute('d');
		const { container, rerender } = await render(Zeile, {
			titel: 'Vergangene Wochen',
			text: '3 Dienstwochen',
			onclick: () => {},
			aufgeklappt: false
		});
		const knopf = container.querySelector('button')!;
		expect(knopf.getAttribute('aria-expanded')).toBe('false');
		const zu = pfad(knopf);
		// Seit 28.11. dreht sich derselbe Pfeil (KlappPfeil) statt zu wechseln.
		expect(knopf.querySelector('.klapp-pfeil.runter:not(.offen)')).not.toBeNull();
		await rerender({ aufgeklappt: true });
		expect(knopf.getAttribute('aria-expanded')).toBe('true');
		expect(knopf.querySelector('.klapp-pfeil.runter.offen')).not.toBeNull();
		// Ohne `aufgeklappt` bleibt es ein normaler Knopf mit Pfeil nach rechts.
		await rerender({ aufgeklappt: undefined });
		expect(knopf.hasAttribute('aria-expanded')).toBe(false);
		expect(knopf.querySelector('.klapp-pfeil')).toBeNull();
		expect(pfad(knopf)).not.toBe(zu);
	});
});
