import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import KindMarke from './KindMarke.svelte';
import Namensmarke from './Namensmarke.svelte';

/*
 * Namensmarke (D1, Spez. §2.3): Kreis mit Anfangsbuchstaben und Vorname.
 * Den Kreis teilt sie mit `KindMarke`. Ein Foto erscheint nur, wenn der
 * Aufrufer es setzt (in D1 nirgends).
 */
describe('Namensmarke', () => {
	it('Anfangsbuchstabe im Kreis, Vorname daneben', async () => {
		const { container } = await render(Namensmarke, { vorname: 'emil' });
		const kreis = container.querySelector<HTMLElement>('.kreis')!;
		expect(kreis.textContent!.trim()).toBe('E');
		expect(kreis.getAttribute('aria-hidden')).toBe('true');
		expect(container.querySelector('.name')!.textContent).toBe('emil');
		expect(container.querySelector('img')).toBeNull();
		// Standardgröße 28 px
		expect(kreis.getBoundingClientRect().width).toBe(28);
	});

	it('obermini (P9f2b): Stern als Dekoration, „Obermini“ für Screenreader', async () => {
		const { container } = await render(Namensmarke, { vorname: 'Katharina', obermini: true });
		const stern = container.querySelector<HTMLElement>('.stern')!;
		expect(stern.getAttribute('aria-hidden')).toBe('true');
		expect(stern.querySelector('svg')).not.toBeNull();
		expect(container.querySelector('.namensmarke')!.textContent!.trim()).toMatch(
			/Katharina, Obermini$/
		);
		const ohne = await render(Namensmarke, { vorname: 'Julia' });
		expect(ohne.container.querySelector('.stern')).toBeNull();
	});

	it('ohne Namen: der Vorname bleibt für Screenreader', async () => {
		const { container } = await render(Namensmarke, { vorname: 'Ida', mitName: false });
		expect(container.querySelector('.name')).toBeNull();
		const vorlesen = container.querySelector('.unsichtbar')!;
		expect(vorlesen.textContent).toBe('Ida');
	});

	it('Foto nur bei gesetztem Prop, dekorativ und ohne Verzerrung', async () => {
		const { container } = await render(Namensmarke, {
			vorname: 'Mila',
			foto: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=',
			groesse: 40
		});
		const bild = container.querySelector('img')!;
		expect(bild.getAttribute('alt')).toBe('');
		expect(getComputedStyle(bild).objectFit).toBe('cover');
		expect(container.querySelector('.kreis')!.textContent!.trim()).toBe('');
	});

	it('Farbe und Größe aus den Props', async () => {
		const { container } = await render(Namensmarke, {
			vorname: 'Paul',
			farbe: 'var(--farbe-kind-2)',
			groesse: 36
		});
		const kreis = container.querySelector<HTMLElement>('.kreis')!;
		expect(kreis.getBoundingClientRect().width).toBe(36);
		const probe = document.createElement('i');
		probe.style.color = 'var(--farbe-kind-2)';
		document.body.append(probe);
		expect(getComputedStyle(kreis).backgroundColor).toBe(getComputedStyle(probe).color);
		probe.remove();
	});
});

describe('KindMarke nutzt denselben Kreis, Schnittstelle bleibt', () => {
	it('Klasse „kind“, verborgen, Titel und nur die Initiale', async () => {
		const { container } = await render(KindMarke, {
			kind: { id: 'k', vorname: 'Lena', nachname: 'B', farbe: '#6a3d9a', gruppen: [] },
			groesse: 30
		});
		const kreis = container.querySelector<HTMLElement>('span')!;
		expect(kreis.classList.contains('kind')).toBe(true);
		expect(kreis.classList.contains('kreis')).toBe(true);
		expect(kreis.getAttribute('aria-hidden')).toBe('true');
		expect(kreis.title).toBe('Lena');
		expect(kreis.textContent).toBe('L');
		expect(kreis.getBoundingClientRect().width).toBe(30);
	});
});
