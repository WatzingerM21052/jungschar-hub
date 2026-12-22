import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import { modusSetzen, modusZuruecksetzen } from '#lib/darstellung/modus.svelte.ts';
import { festeZeitSetzen } from '#lib/darstellung/uhr.svelte.ts';
import { HIMMEL } from '#lib/tageszeit.ts';
import Tageshimmel from './Tageshimmel.svelte';

/*
 * Tageshimmel (P9f2c Teil B): Landschaft fix, Himmel nach Uhrzeit. Rein
 * dekorativ, ohne Klickziele, ohne Bewegung, nicht im Druck.
 */
const um = (stunde: number, minute = 0) => new Date(2026, 10, 22, stunde, minute);

afterEach(() => {
	festeZeitSetzen(null);
	modusZuruecksetzen();
});

describe('Tageshimmel', () => {
	it('ist Dekoration: aria-hidden, ohne Links, Knöpfe oder Text', async () => {
		const { container } = await render(Tageshimmel, { jetzt: um(10) });
		const himmel = container.querySelector('.tageshimmel')!;
		expect(himmel.getAttribute('aria-hidden')).toBe('true');
		expect(himmel.querySelector('a, button, [tabindex]')).toBeNull();
		expect(himmel.textContent?.trim()).toBe('');
		expect(getComputedStyle(himmel).pointerEvents).toBe('none');
		expect(getComputedStyle(himmel).position).toBe('fixed');
	});

	it.each([
		[7, 'morgen'],
		[10, 'vormittag'],
		[15, 'nachmittag'],
		[19, 'abend'],
		[23, 'nacht']
	] as const)('%i Uhr: Himmel „%s“ mit dessen Farben', async (stunde, zeit) => {
		const { container } = await render(Tageshimmel, { jetzt: um(stunde) });
		const himmel = container.querySelector('.tageshimmel')!;
		expect(himmel.getAttribute('data-tageszeit')).toBe(zeit);
		const stopps = [...himmel.querySelectorAll('.himmel stop')].map((s) =>
			s.getAttribute('stop-color')
		);
		expect(stopps).toEqual(HIMMEL[zeit].himmel.map(([, f]) => f));
	});

	it('Sterne und Mond nur nachts, Wolken nur am Tag', async () => {
		const nacht = await render(Tageshimmel, { jetzt: um(22, 30) });
		expect(nacht.container.querySelectorAll('.oben circle').length).toBeGreaterThan(8);
		expect(nacht.container.querySelector('.oben .wolken')).toBeNull();
		expect(nacht.container.querySelector('mask')).not.toBeNull();
		nacht.unmount();
		const tag = await render(Tageshimmel, { jetzt: um(10) });
		expect(tag.container.querySelector('.oben .wolken')).not.toBeNull();
		expect(tag.container.querySelector('mask')).toBeNull();
	});

	it('die Landschaft bleibt gleich, nur ihre Farben wechseln', async () => {
		const formen = async (stunde: number) => {
			const r = await render(Tageshimmel, { jetzt: um(stunde) });
			const d = [...r.container.querySelectorAll('.land path')].map((p) => p.getAttribute('d'));
			r.unmount();
			return d;
		};
		expect(await formen(7)).toEqual(await formen(23));
	});

	it('folgt der fest gewählten Tageszeit, auch beim Umschalten; `jetzt` behält Vorrang', async () => {
		const zeit = (c: Element) => c.querySelector<HTMLElement>('.tageshimmel')!.dataset.tageszeit;
		// Fest auf Hell: „Nach Tageszeit“ wäre nachts dunkel, dann gilt die Nachtfassung.
		modusSetzen('hell');
		festeZeitSetzen('morgen');
		const frei = await render(Tageshimmel);
		expect(zeit(frei.container)).toBe('morgen');
		festeZeitSetzen('abend');
		await expect.poll(() => zeit(frei.container)).toBe('abend');
		const vorgegeben = await render(Tageshimmel, { jetzt: um(10) });
		expect(zeit(vorgegeben.container)).toBe('vormittag');
	});
});
