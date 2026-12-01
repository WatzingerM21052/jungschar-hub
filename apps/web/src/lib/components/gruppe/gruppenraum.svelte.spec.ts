import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Gruppenraum from './Gruppenraum.svelte';

/*
 * Überblick der Gruppe (Entwurf „Gruppe A“, User 30.11.), fester Stichtag
 * 29.11.2026 als Leitung Katrin (Füchse): Zeitstreifen, nächste Stunde,
 * Punkte der letzten Gruppenstunden, „Gerade wichtig“ nur bei Bedarf.
 */
const HEUTE = '2026-11-29';
const fuechse = () => demo.gruppen.find((g) => g.id === 'fuechse')!;

describe('Gruppenraum-Überblick', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-katrin';
	});

	it('Zeitstreifen: 14 Tage, heute markiert, Termin öffnet die Details', async () => {
		render(Gruppenraum, { gruppe: fuechse(), heute: HEUTE, onteil: () => {} });
		const tage = page.getByRole('list', { name: 'Die nächsten 14 Tage' });
		await expect.element(tage).toBeVisible();
		expect(tage.getByRole('listitem').elements()).toHaveLength(14);
		expect(tage.getByRole('listitem').first().element().getAttribute('aria-current')).toBe('date');
		// Titel ohne Gruppennamen in der schmalen Spalte.
		await tage
			.getByRole('button', { name: /^Gruppenstunde/ })
			.first()
			.click();
		await expect.element(page.getByRole('dialog', { name: 'Gruppenstunde Füchse' })).toBeVisible();
	});

	it('nächste Gruppenstunde und Punkte je Kind mit Vorlese-Text', async () => {
		render(Gruppenraum, { gruppe: fuechse(), heute: HEUTE, onteil: () => {} });
		await expect.element(page.getByText('Nächste Gruppenstunde')).toBeVisible();
		const lena = page.getByRole('link', { name: /Lena/ });
		await expect.element(lena).toBeVisible();
		expect(lena.element().textContent).toMatch(/war bei 2 von 2 Gruppenstunden/);
		// Anna B. war nur am 20.11. da (Startdaten, User 30.11.).
		const anna = page.getByRole('link', { name: /Anna B\./ });
		expect(anna.element().textContent).toMatch(/war bei 1 von 2 Gruppenstunden/);
	});

	it('„Gerade wichtig“: fehlende Anwesenheit und Anfragen führen zum passenden Teil', async () => {
		const teil = vi.fn();
		render(Gruppenraum, { gruppe: fuechse(), heute: HEUTE, offenAufnehmen: 2, onteil: teil });
		const wichtig = page.getByRole('region', { name: 'Gerade wichtig' });
		await wichtig.getByRole('button', { name: /Anwesenheit fehlt/ }).click();
		expect(teil).toHaveBeenCalledWith('anwesenheit');
		await wichtig.getByRole('button', { name: /2 Anfragen/ }).click();
		expect(teil).toHaveBeenCalledWith('aufnehmen');
	});

	it('ohne Anlass gibt es „Gerade wichtig“ nicht', async () => {
		demo.anwesenheit['f-1127'] = [];
		demo.kinder = demo.kinder.map((k) => ({ ...k, geburtsdatum: '2016-06-01' }));
		render(Gruppenraum, { gruppe: fuechse(), heute: HEUTE, onteil: () => {} });
		await expect.element(page.getByText('Unsere Kinder')).toBeVisible();
		expect(page.getByRole('region', { name: 'Gerade wichtig' }).elements()).toHaveLength(0);
	});
});
