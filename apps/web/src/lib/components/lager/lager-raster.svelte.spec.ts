import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import LagerRaster from './LagerRaster.svelte';
import { lagerPruefen, startLagerplaene, type Lagerplan } from '#lib/demo/lagerplan.ts';
import { lagerSammlung } from '#lib/demo/lagerplanAktionen.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';

/* Raster neu gestaltet (19.12.): Tag + Übersicht, auch bei 14 Tagen ohne Seitwärts-Scrollen. */
function vierzehnTage(): Lagerplan {
	const plan = structuredClone(startLagerplaene['lager-2027']);
	const zweite = structuredClone(plan.tage).map((t) => {
		const d = new Date(`${t.datum}T12:00`);
		d.setDate(d.getDate() + 7);
		return { ...t, datum: d.toISOString().slice(0, 10) };
	});
	plan.tage = [...plan.tage, ...zweite];
	return plan;
}
const zeigen = (plan: Lagerplan, onblock = () => {}) =>
	render(LagerRaster, {
		plan,
		sammlung: lagerSammlung(),
		hinweise: lagerPruefen(plan, { alterVon: 8, alterBis: 13 }, lagerSammlung()),
		bearbeitbar: true,
		onblock,
		ontag: () => {}
	});
const passt = () => {
	const r = document.querySelector('.lager-raster')!;
	return [...r.querySelectorAll('table, .tag-ansicht')].every(
		(e) => (e as HTMLElement).offsetParent === null || e.scrollWidth <= e.clientWidth + 1
	);
};

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung');
});

describe('Lagerraster', () => {
	it('Tagesleiste mit Stand je Tag, Pfeile blättern', async () => {
		await page.viewport(1280, 900);
		await zeigen(startLagerplaene['lager-2027']);
		expect(page.getByRole('tab').all().length).toBe(7);
		await expect.element(page.getByRole('heading', { name: /Montag.*Anreise/ })).toBeVisible();
		await page.getByRole('button', { name: 'Nächster Tag' }).click();
		await expect.element(page.getByRole('heading', { name: /Dienstag.*Piratentag/ })).toBeVisible();
		await page.getByRole('button', { name: 'Voriger Tag' }).click();
		await page.getByRole('button', { name: 'Voriger Tag' }).click();
		await expect.element(page.getByRole('heading', { name: /Sonntag.*Abreise/ })).toBeVisible();
		expect(
			document.querySelector(
				'#' + CSS.escape(document.querySelector('[role=tab]')!.getAttribute('aria-describedby')!)
			)?.textContent
		).toBe('3 von 3 geplant');
	});

	it('14 Tage: Übersicht passt am PC und am Handy, ohne seitliches Scrollen', async () => {
		let geoeffnet = '';
		await page.viewport(1280, 900);
		await zeigen(vierzehnTage(), ((t: number, b: string) => (geoeffnet = `${t}/${b}`)) as never);
		await page.getByText('Übersicht').click();
		await expect.element(page.getByRole('table')).toBeVisible();
		expect(document.querySelectorAll('.breit thead th').length).toBe(15);
		expect(passt()).toBe(true);
		await page.getByRole('button', { name: /^Fr 23\.: Vormittag.*noch offen/ }).click();
		expect(geoeffnet).toBe('11/vormittag');
		await page.viewport(390, 844);
		await expect.element(page.getByRole('table')).toBeVisible();
		expect(document.querySelectorAll('.schmal tbody tr').length).toBe(14);
		expect(passt()).toBe(true);
		await page.getByRole('button', { name: /^Mi\., 21\. Juli: .*Tag öffnen/ }).click();
		await expect.element(page.getByRole('heading', { name: /Mittwoch, 21\. Juli/ })).toBeVisible();
		expect(passt()).toBe(true);
	});
});
