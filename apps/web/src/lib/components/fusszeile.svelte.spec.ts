import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import { themeSetzen, themeZuruecksetzen } from '#lib/darstellung/themes.svelte.ts';
import { jahreszeitSetzen } from '#lib/darstellung/jahreszeit.svelte.ts';
import Fusszeile from './Fusszeile.svelte';

/*
 * Fußzeilen-Kulisse je Theme (6.12.): Der Wald behält die gezeichnete
 * Wiesenkulisse, die übrigen Themes zeigen einen Ausschnitt ihrer Welt mit
 * derselben Szene wie die Startseite.
 */
describe('Fußzeile: Kulisse je Theme', () => {
	// Sonst hinge das Bild vom heutigen Datum ab.
	beforeEach(() => jahreszeitSetzen('sommer'));
	afterEach(() => {
		themeZuruecksetzen();
		jahreszeitSetzen('auto');
	});

	it('ohne `szene` gar keine Kulisse', async () => {
		themeSetzen('alm');
		const { container } = await render(Fusszeile, {});
		expect(container.querySelector('.kulisse')).toBeNull();
	});

	it('Wald: die gezeichnete Wiesenkulisse (inline-SVG), keine Bilder der Welten', async () => {
		const { container } = await render(Fusszeile, { szene: true });
		const k = container.querySelector('.kulisse')!;
		expect(k.querySelector('svg')).not.toBeNull();
		expect(k.querySelector('.ebene')).toBeNull();
	});

	it('Alm: Waldrand, Lagerplatz und Szene der Alm, dekorativ', async () => {
		themeSetzen('alm');
		const { container } = await render(Fusszeile, { szene: true });
		const k = container.querySelector<HTMLElement>('.kulisse')!;
		expect(k.getAttribute('aria-hidden')).toBe('true');
		expect(getComputedStyle(k).pointerEvents).toBe('none');
		const bilder = [...k.querySelectorAll<HTMLElement>('.ebene')].map(
			(e) => e.style.backgroundImage
		);
		expect(bilder[0]).toMatch(/landschaft\/alm\/ebene-wald\.svg/);
		expect(bilder[1]).toMatch(/landschaft\/alm\/ebene-lager\.svg/);
		await expect.poll(() => k.querySelectorAll('.ebene.szene').length).toBeGreaterThan(0);
		expect(k.querySelector<HTMLElement>('.ebene.szene')!.style.backgroundImage).toMatch(
			/landschaft\/alm\/szene-[a-z]+-[a-z]+\.svg/
		);
	});

	it('zeigt im Winter die verschneite Fassung der Welt', async () => {
		themeSetzen('alm');
		jahreszeitSetzen('winter');
		const { container } = await render(Fusszeile, { szene: true });
		expect(container.querySelector<HTMLElement>('.kulisse .ebene')!.style.backgroundImage).toMatch(
			/landschaft\/winter\/alm\/ebene-wald\.svg/
		);
	});

	it('zeigt dieselbe Szene, die die Startseite zuletzt gezogen hat', async () => {
		themeSetzen('klar');
		const zeit = document.documentElement.dataset.tageszeit ?? 'vormittag';
		document.documentElement.dataset.tageszeit = 'nacht';
		localStorage.setItem(
			'jh.szene.klar.nacht',
			JSON.stringify({ rest: [], zuletzt: 'nachtwanderung' })
		);
		const { container } = await render(Fusszeile, { szene: true });
		const k = container.querySelector<HTMLElement>('.kulisse')!;
		await expect
			.poll(() => k.querySelector<HTMLElement>('.ebene.szene')?.style.backgroundImage ?? '')
			.toMatch(/klar\/szene-nacht-nachtwanderung\.svg/);
		// Nachts leuchten die Taschenlampen der Szene.
		expect(k.querySelector<HTMLElement>('.leuchten.szene')?.style.backgroundImage).toMatch(
			/szene-nacht-nachtwanderung-licht\.svg/
		);
		// Es wurde keine neue Karte gezogen.
		expect(JSON.parse(localStorage.getItem('jh.szene.klar.nacht')!).zuletzt).toBe('nachtwanderung');
		localStorage.removeItem('jh.szene.klar.nacht');
		document.documentElement.dataset.tageszeit = zeit;
	});
});
