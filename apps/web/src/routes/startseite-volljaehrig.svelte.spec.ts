import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Startseite der Familie (Paket 5b Task 7): Für ein eigenes, volljähriges
 * Kind ohne eigenes Konto steht eine Karte. Hannah Leitner (geb. 10.03.2008)
 * gehört zur Familie Leitner, die im E2E keinen Anmeldeknopf hat, darum als
 * Komponententest. Hannah ist für jeden Stichtag der Testversion volljährig.
 */
const KARTE =
	'Hannah ist jetzt volljährig. Bitte meldet euch bei der Jungschar-Leitung, damit Hannah ein eigenes Konto bekommt.';

describe('Startseite: Hinweis Volljährigkeit', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Familie Leitner sieht die Karte zu Hannah', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-leitner';
		render(Seite, {} as never);
		await expect.element(page.getByText(KARTE)).toBeVisible();
	});

	it('Familie Berger (keine volljährigen Kinder) sieht keine Karte', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		render(Seite, {} as never);
		await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible();
		expect(document.body.textContent).not.toContain('ist jetzt volljährig');
	});

	it('mit eigenem Konto ist Hannah nicht mehr gemeint: keine Karte', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-leitner';
		demo.kinder.find((k) => k.id === 'k-hannah')!.selbst = 'k-hannah-selbst';
		render(Seite, {} as never);
		await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible();
		expect(document.body.textContent).not.toContain('ist jetzt volljährig');
	});
});
