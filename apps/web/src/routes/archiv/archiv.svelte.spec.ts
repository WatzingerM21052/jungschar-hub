import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Designs der Archivseite: Zeitstrahl (Standard seit 13.12.), Jahrbuch,
 * Karteikasten, dazu Reiter, Aktenschrank und Kacheln (6.12.).
 */
describe('Archiv: Designs', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		designsZuruecksetzen();
		// Leitung: sieht vergangene Termine aller eigenen Gruppen (Demo-Stichtag).
		anmelden('leitung');
	});
	afterEach(() => designsZuruecksetzen());

	it('Zeitstrahl (Standard): alle Bereiche an, nach Monaten, Bereich ausblenden', async () => {
		await render(Seite);
		const filter = page.getByRole('group', { name: 'Bereiche zeigen' });
		const termine = filter.getByRole('button', { name: /^Termine/ });
		await expect.element(termine).toHaveAttribute('aria-pressed', 'true');
		await expect.element(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
		const vorher = document.querySelectorAll('.zeitstrahl li').length;
		expect(vorher).toBeGreaterThan(0);
		await termine.click();
		await expect.element(termine).toHaveAttribute('aria-pressed', 'false');
		await expect
			.poll(() => document.querySelectorAll('.zeitstrahl li').length)
			.toBeLessThan(vorher);
		await page.getByRole('button', { name: 'Alle zeigen' }).click();
		await expect.element(termine).toHaveAttribute('aria-pressed', 'true');
	});

	it('Zeitstrahl: Suche filtert, ohne Treffer „Nichts gefunden.“', async () => {
		await render(Seite);
		const suche = page.getByRole('searchbox', { name: 'Archiv durchsuchen' });
		await suche.fill('gibt es sicher nicht');
		await expect.element(page.getByRole('status')).toHaveTextContent('Nichts gefunden.');
	});

	it('Zeitstrahl: 500 gelöschte Termine (Leitung) zeigen höchstens 60 je Seite', async () => {
		const vorlage = demo.termine.find((t) => t.gruppe === 'minis')!;
		for (let n = 0; n < 500; n++)
			demo.termineGeloescht.push({
				termin: { ...vorlage, id: `geloescht-${n}`, start: vorlage.start },
				am: vorlage.start,
				vonId: 'x'
			});
		await render(Seite);
		expect(document.querySelectorAll('.zeitstrahl li').length).toBeLessThanOrEqual(60);
		await expect.element(page.getByRole('button', { name: 'Nächste Seite' })).toBeVisible();
	});

	it('Reiter: Umschalter mit allen Bereichen', async () => {
		designSetzen('archiv', 'reiter');
		await render(Seite);
		await expect.element(page.getByRole('radio', { name: 'Termine' })).toBeChecked();
	});

	for (const form of ['schrank', 'kacheln'] as const) {
		it(`${form}: Bereich wählen zeigt dessen Archiv, gedrückt markiert`, async () => {
			designSetzen('archiv', form);
			await render(Seite);
			const gruppe = page.getByRole('group', { name: 'Bereich des Archivs' });
			const termine = gruppe.getByRole('button', { name: /^Termine/ });
			await expect.element(termine).toHaveAttribute('aria-pressed', 'true');
			const fund = gruppe.getByRole('button', { name: /^Fundbüro/ });
			await fund.click();
			await expect.element(fund).toHaveAttribute('aria-pressed', 'true');
			await expect.element(termine).toHaveAttribute('aria-pressed', 'false');
			expect(page.getByRole('radio', { name: 'Termine' }).elements()).toHaveLength(0);
		});
	}

	for (const form of ['jahrbuch', 'kartei'] as const) {
		it(`${form}: „Alles“ zuerst, Register wählt einen Bereich`, async () => {
			designSetzen('archiv', form);
			await render(Seite);
			const gruppe = page.getByRole('group', { name: 'Bereich des Archivs' });
			const alles = gruppe.getByRole('button', { name: 'Alles' });
			await expect.element(alles).toHaveAttribute('aria-pressed', 'true');
			const termine = gruppe.getByRole('button', { name: /Termine/ });
			await termine.click();
			await expect.element(termine).toHaveAttribute('aria-pressed', 'true');
			await expect.element(alles).toHaveAttribute('aria-pressed', 'false');
			expect(document.body.textContent).toContain('Mini-Probe');
		});
	}
});
