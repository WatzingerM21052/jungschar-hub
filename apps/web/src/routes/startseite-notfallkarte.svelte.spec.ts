import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Seitenleiste from '#lib/components/Seitenleiste.svelte';
import { aktionen } from '#lib/demo/aktionen.ts';
import { demoStichtag } from '#lib/demo/termine.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { tagPlus } from '#lib/leitung.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Design-Runde D1: „Notfallkarte von Jonas ausfüllen“ steht ganz vorne in
 * „Bitte erledigen“ und ist dringend markiert (Zustandskette 7). Jonas hat in
 * den Startdaten keine Gesundheits-Einwilligung, Lena schon. Dazu das neue
 * Zelt-Icon für „Aktionen“ in der Navigation.
 */
describe('Startseite: Notfallkarte-Aufgabe', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Kette 7: Jonas ohne Gesundheits-Einwilligung: Aufgabe ganz vorne, dringend', async () => {
		anmelden('eltern');
		render(Seite, {} as never);
		const erledigen = page.getByRole('region', { name: /Bitte erledigen/ });
		await expect.element(erledigen.getByRole('link').first()).toBeVisible();
		const erste = erledigen.getByRole('link').elements()[0];
		expect(erste.textContent).toContain('Notfallkarte von Jonas ausfüllen');
		expect(erste.classList.contains('dringend')).toBe(true);
		expect(erste.getAttribute('href')).toMatch(/\/mehr\/kinder\/k-jonas$/);
		expect(document.body.textContent).not.toContain('Notfallkarte von Lena ausfüllen');
	});

	it('mit gültiger Einwilligung keine Notfallkarte-Aufgabe', async () => {
		anmelden('eltern');
		demo.kinder.find((k) => k.id === 'k-jonas')!.einwilligung.gesundheit = { am: '2026-09-01' };
		render(Seite, {} as never);
		await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible();
		expect(document.body.textContent).not.toContain('Notfallkarte von Jonas ausfüllen');
	});
});

describe('Navigation: Zelt-Icon für Aktionen', () => {
	beforeEach(() => demoZuruecksetzen());

	it('„Aktionen“ zeigt das Zelt (Boden, Eingang, Wimpel), nicht mehr das Dreieck mit Mittelstrich', async () => {
		anmelden('eltern');
		render(Seitenleiste);
		const link = page.getByRole('link', { name: /^Aktionen/ }).first();
		await expect.element(link).toBeInTheDocument();
		const d = link.element().querySelector('svg path')!.getAttribute('d')!;
		expect(d).not.toBe('M3 20L12 4l9 16zM12 4v16');
		expect(d).toMatch(/^M2 20h20/); // Boden über die ganze Breite
		expect(d).toContain('M12 8V3l4 1.5-4 1.5'); // Mast mit Wimpel
	});
});

describe('Startseite: Freiwillig nur mit noch nicht angemeldeten Kindern (Review D1)', () => {
	const heute = demoStichtag(tagSchluessel(new Date()));
	const lager = aktionen.find((a) => a.id === 'lager-2027')!;
	function testAktion(schlussInTagen: number, fuer?: string[]) {
		aktionen.push({
			...structuredClone(lager),
			id: 'test-aktion',
			titel: 'Testaktion',
			anmeldeschluss: tagPlus(heute, schlussInTagen)
		});
		if (fuer)
			demo.termine.push({
				id: 'test-termin',
				start: `${tagPlus(heute, 20)}T10:00`,
				titel: 'Testaktion',
				ort: 'Pfarrheim',
				gruppe: 'aktion',
				fuer,
				aktionId: 'test-aktion'
			});
	}
	const freiwillig = async () => {
		await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible();
		return document.querySelector('[aria-labelledby="freiwillig-titel"]')?.textContent ?? '';
	};
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('eltern');
	});
	afterEach(() => {
		aktionen.splice(
			aktionen.findIndex((a) => a.id === 'test-aktion'),
			1
		);
	});

	it('offen, keiner angemeldet: steht da', async () => {
		testAktion(5);
		render(Seite, {} as never);
		expect(await freiwillig()).toContain('Testaktion');
	});

	it('offen, nur Lena angemeldet: steht da (Jonas fehlt noch)', async () => {
		testAktion(5, ['k-lena']);
		render(Seite, {} as never);
		expect(await freiwillig()).toContain('Testaktion');
	});

	it('offen, alle eigenen Kinder angemeldet: steht nicht da', async () => {
		testAktion(5, ['k-lena', 'k-jonas']);
		render(Seite, {} as never);
		expect(await freiwillig()).not.toContain('Testaktion');
	});

	it('Anmeldung beendet: steht nicht da', async () => {
		testAktion(-1);
		render(Seite, {} as never);
		expect(await freiwillig()).not.toContain('Testaktion');
	});
});
