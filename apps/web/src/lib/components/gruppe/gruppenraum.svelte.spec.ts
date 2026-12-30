import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demoQuelle } from '#lib/demo/gruppenQuelle.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Gruppenraum from './Gruppenraum.svelte';

/*
 * Überblick der Gruppe als Lagebild (Entwurf 5.12.), fester Stichtag
 * 29.11.2026 als Leitung Katrin (Füchse): Stundenkarte mit Tagesleiste,
 * „Gerade wichtig“ nur bei Bedarf, Kacheln als Wegweiser, „Zuletzt in der
 * Gruppe“. Keine Kinderliste mehr (steht im Reiter „Kinder“).
 */
const HEUTE = '2026-11-29';
const fuechse = () => demo.gruppen.find((g) => g.id === 'fuechse')!;
const zeigen = (extra: Record<string, unknown> = {}) =>
	render(Gruppenraum, {
		quelle: demoQuelle({ gruppe: fuechse() }),
		heute: HEUTE,
		onteil: () => {},
		...extra
	});

describe('Gruppenraum-Überblick', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-katrin';
	});

	it('Tagesleiste: 14 Tage, heute markiert, Termin öffnet die Details', async () => {
		zeigen();
		const tage = page.getByRole('list', { name: 'Die nächsten 14 Tage' });
		await expect.element(tage).toBeVisible();
		expect(tage.getByRole('listitem').elements()).toHaveLength(14);
		expect(tage.getByRole('listitem').first().element().getAttribute('aria-current')).toBe('date');
		// Titel ohne Gruppennamen im Knopf-Namen.
		await tage
			.getByRole('button', { name: /^Gruppenstunde um/ })
			.first()
			.click();
		await expect.element(page.getByRole('dialog', { name: 'Gruppenstunde Füchse' })).toBeVisible();
	});

	it('Stundenkarte nennt die nächste Gruppenstunde; keine Kinderliste mehr', async () => {
		zeigen();
		await expect
			.element(page.getByRole('heading', { name: /^Nächste Gruppenstunde · in \d+ Tagen/ }))
			.toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Gruppenstunde Füchse' })).toBeVisible();
		expect(page.getByText('Unsere Kinder').elements()).toHaveLength(0);
		expect(page.getByRole('link', { name: /Lena/ }).elements()).toHaveLength(0);
	});

	it('Kacheln führen in die Reiter; Anwesenheit als Schnitt mit Balken', async () => {
		const teil = vi.fn();
		zeigen({ onteil: teil });
		const blick = page.getByRole('region', { name: 'Die Gruppe auf einen Blick' });
		const anwesenheit = blick.getByRole('button', { name: /^Anwesenheit/ });
		expect(anwesenheit.element().textContent).toMatch(/im Schnitt/);
		await expect
			.element(anwesenheit.getByRole('img', { name: /^Letzte 2 Gruppenstunden:/ }))
			.toBeVisible();
		await anwesenheit.click();
		expect(teil).toHaveBeenCalledWith('anwesenheit');
		await blick.getByRole('button', { name: /^Kinder/ }).click();
		expect(teil).toHaveBeenCalledWith('kinder');
		await blick.getByRole('button', { name: /^Abzeichen/ }).click();
		expect(teil).toHaveBeenCalledWith('abzeichen');
		// Ohne Verwalten-Recht gibt es keine Kachel „Aufnehmen“.
		expect(blick.getByRole('button', { name: /^Aufnehmen/ }).elements()).toHaveLength(0);
	});

	it('die Kachel „Material“ öffnet die Kiste dieser Gruppe', async () => {
		zeigen();
		await page.getByRole('button', { name: /^Material/ }).click();
		const dialog = page.getByRole('dialog', { name: 'Materialkiste' });
		await expect
			.element(dialog.getByRole('combobox', { name: 'Welche Kiste' }))
			.toHaveTextContent('Gruppe Füchse');
	});

	it('„Gerade wichtig“ und Kachel „Aufnehmen“ führen zum passenden Teil', async () => {
		const teil = vi.fn();
		zeigen({ aufnehmen: { neu: 1, wechsel: 1 }, onteil: teil });
		const wichtig = page.getByRole('region', { name: 'Gerade wichtig' });
		await wichtig.getByRole('button', { name: /Anwesenheit fehlt/ }).click();
		expect(teil).toHaveBeenCalledWith('anwesenheit');
		await wichtig.getByRole('button', { name: /2 Anfragen/ }).click();
		expect(teil).toHaveBeenCalledWith('aufnehmen');
		const kachel = page
			.getByRole('region', { name: 'Die Gruppe auf einen Blick' })
			.getByRole('button', { name: /^Aufnehmen/ });
		expect(kachel.element().textContent).toMatch(/1 neu.*1 Wechsel/);
	});

	it('ohne Anlass gibt es „Gerade wichtig“ nicht', async () => {
		demo.anwesenheit['f-1127'] = [];
		demo.kinder = demo.kinder.map((k) => ({ ...k, geburtsdatum: '2016-06-01' }));
		zeigen();
		await expect
			.element(page.getByRole('region', { name: 'Die Gruppe auf einen Blick' }))
			.toBeVisible();
		expect(page.getByRole('region', { name: 'Gerade wichtig' }).elements()).toHaveLength(0);
	});

	it('„Zuletzt in der Gruppe“: höchstens drei Ereignisse, neuestes zuerst', async () => {
		zeigen();
		const zuletzt = page.getByRole('region', { name: 'Zuletzt in der Gruppe' });
		await expect.element(zuletzt).toBeVisible();
		const zeilen = zuletzt.getByRole('listitem').elements();
		expect(zeilen.length).toBeGreaterThan(0);
		expect(zeilen.length).toBeLessThanOrEqual(3);
		expect(zeilen[0].textContent).toMatch(/Anwesenheit eingetragen|an \d+ Kind|aufgenommen/);
	});
});
