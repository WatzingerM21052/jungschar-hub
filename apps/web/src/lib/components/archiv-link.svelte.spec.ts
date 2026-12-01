import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import { archivBereichAus } from '#lib/archiv.ts';
import SeitenKopf from './SeitenKopf.svelte';

/*
 * Designplan 29.11.: Statt der Archiv-Leiste unten steht im Seitenkopf nur
 * ein leises Uhr-Symbol, das ins Archiv mit vorgewähltem Bereich führt.
 */
describe('Archiv-Symbol im Seitenkopf', () => {
	it('führt mit Bereich ins Archiv, hat einen Namen und 44 px Klickfläche', async () => {
		const { container } = await render(SeitenKopf, { titel: 'Fundbüro', archiv: 'fundbuero' });
		const link = container.querySelector<HTMLAnchorElement>('a.archiv-link')!;
		expect(link.getAttribute('href')).toMatch(/\/archiv\?bereich=fundbuero$/);
		expect(link.getAttribute('aria-label')).toBe('Archiv: Fundbüro');
		expect(link.textContent?.trim()).toBe('');
		const r = link.getBoundingClientRect();
		expect(r.width).toBeGreaterThanOrEqual(44);
		expect(r.height).toBeGreaterThanOrEqual(44);
		// Das Symbol steht in der Titelzeile, nicht bei den Aktionen rechts.
		expect(link.closest('.titelzeile')?.querySelector('h1')?.textContent).toBe('Fundbüro');
	});

	it('ohne Bereich kein Symbol', async () => {
		const { container } = await render(SeitenKopf, { titel: 'Galerie' });
		expect(container.querySelector('a.archiv-link')).toBeNull();
	});
});

describe('archivBereichAus', () => {
	it('nimmt bekannte Bereiche, sonst Termine', () => {
		expect(archivBereichAus('galerie')).toBe('galerie');
		expect(archivBereichAus('infos')).toBe('infos');
		expect(archivBereichAus('quatsch')).toBe('termine');
		expect(archivBereichAus(null)).toBe('termine');
	});
});
