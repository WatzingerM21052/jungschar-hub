import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { waehle } from '#lib/klappwahl-test.ts';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { aktionen } from '#lib/demo/aktionen.ts';
import { aktionVorbei } from '#lib/demo/archiv.svelte.ts';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

// Gewählte Kartenform steht im localStorage: nach jedem Test zurück auf Standard.
afterEach(() => designsZuruecksetzen());

/*
 * Aktionen als Eintrittskarten (User 5.12., Entwurf B) mit Suche, Filter,
 * Sortierung und Archiv-Hinweis („falls mal 1000 Einträge werden“).
 */
describe('Aktionen-Seite', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		designsZuruecksetzen();
		anmelden('leitung');
	});

	it('zeigt jede aktuelle Aktion als Karte mit Abriss (Datum und Frist)', async () => {
		const { container } = await render(Seite);
		const aktuell = aktionen.filter((a) => !aktionVorbei(a));
		const karten = container.querySelectorAll('.ticket');
		expect(karten.length).toBe(aktuell.length);
		const lager = [...karten].find((k) => k.textContent!.includes('Jungscharlager 2027'))!;
		expect(lager.querySelector('.abriss .gross')!.textContent).toBe('12.–18.');
		expect(lager.querySelector('.abriss .frist')!.textContent).toContain('31. März');
		expect(lager.querySelector('.status')!.textContent).toContain('Anmeldung offen');
		expect(lager.querySelector('.status svg')).not.toBeNull();
	});

	it('Suche grenzt ein, „Filter zurücksetzen“ holt alles zurück', async () => {
		const { container } = await render(Seite);
		const vorher = container.querySelectorAll('.ticket').length;
		await userEvent.fill(
			page.getByRole('searchbox', { name: 'Aktionen durchsuchen' }),
			'mühlviertel'
		);
		await expect.poll(() => container.querySelectorAll('.ticket').length).toBe(1);
		expect(container.querySelector('.anzahl')!.textContent!.replace(/\s+/g, ' ')).toMatch(
			/1 von \d+ Aktion/
		);
		await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
		await expect.poll(() => container.querySelectorAll('.ticket').length).toBe(vorher);
	});

	it('nichts gefunden → leere Seite mit „Alle zeigen“', async () => {
		const { container } = await render(Seite);
		await userEvent.fill(page.getByRole('searchbox', { name: 'Aktionen durchsuchen' }), 'xyz');
		await expect.element(page.getByText('Keine Aktion passt')).toBeVisible();
		await page.getByRole('button', { name: 'Alle zeigen' }).click();
		await expect.poll(() => container.querySelectorAll('.ticket').length).toBeGreaterThan(0);
	});

	it('Filter „Anmeldung beendet“ und kein „Angemeldet“ für die Leitung', async () => {
		const { container } = await render(Seite);
		const zeigen = page.getByRole('combobox', { name: 'Zeigen' });
		const liste = document.getElementById(zeigen.element().getAttribute('aria-controls')!)!;
		expect(
			[...liste.querySelectorAll('[role=option]')].map((o) => o.textContent?.trim())
		).not.toContain('Angemeldet');
		await waehle(zeigen, 'Anmeldung beendet');
		await expect
			.poll(() =>
				[...container.querySelectorAll('.ticket')].every((k) => k.classList.contains('beendet'))
			)
			.toBe(true);
		// Nach Anmeldeschluss das Ergebnis statt „frei“ (User 6.12.).
		for (const k of container.querySelectorAll('.ticket.beendet')) {
			const text = k.querySelector('.plaetze .frei')?.textContent ?? '';
			expect(text).not.toContain('frei');
			expect(text).toMatch(/\d+ von \d+/);
		}
	});

	it('Familien können nach eigenen Anmeldungen filtern', async () => {
		anmelden('eltern');
		await render(Seite);
		const zeigen = page.getByRole('combobox', { name: 'Zeigen' });
		const liste = document.getElementById(zeigen.element().getAttribute('aria-controls')!)!;
		expect(
			[...liste.querySelectorAll('[role=option]')].map((o) => o.textContent?.trim())
		).toContain('Angemeldet');
	});
});

/* Designs (User 6.12.): A „Bühne“ und C „Programmheft“ aus den Einstellungen. */
describe('Aktionen-Seite: andere Kartenformen', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		designsZuruecksetzen();
		anmelden('leitung');
	});

	it('Bühne: Kalenderblatt mit Monat, Tagen und Jahr, Plätze wie bei der Eintrittskarte', async () => {
		designSetzen('aktionen', 'buehne');
		const { container } = await render(Seite);
		expect(container.querySelectorAll('.ticket')).toHaveLength(0);
		const lager = [...container.querySelectorAll('.karte.buehne')].find((k) =>
			k.textContent!.includes('Jungscharlager 2027')
		)!;
		expect(lager.querySelector('.blatt .monat')!.textContent).toBe('JULI');
		expect(lager.querySelector('.blatt .tag')!.textContent).toBe('12.–18.');
		expect(lager.querySelector('.blatt')!.getAttribute('aria-label')).toBe(
			aktionen.find((a) => a.titel === 'Jungscharlager 2027')!.zeitraum
		);
		expect(lager.textContent).toMatch(/Plätze frei/);
		await expect.element(page.getByRole('link', { name: /Jungscharlager 2027/ })).toBeVisible();
	});

	it('Programmheft: Datum oben, Status mit Plätzen, „Ansehen“; beendet kurz', async () => {
		designSetzen('aktionen', 'heft');
		const { container } = await render(Seite);
		const karten = [...container.querySelectorAll('.karte.heft')];
		expect(karten.length).toBe(aktionen.filter((a) => !aktionVorbei(a)).length);
		const lager = karten.find((k) => k.textContent!.includes('Jungscharlager 2027'))!;
		expect(lager.querySelector('.datum')!.textContent).toMatch(/JULI 2027/);
		expect(lager.querySelector('.pille')!.textContent).toMatch(/Anmeldung offen · \d+ Plätze frei/);
		expect(lager.textContent).toContain('Ansehen');
		const beendet = karten.find((k) => k.classList.contains('beendet'));
		if (beendet) expect(beendet.querySelector('.pille')!.textContent).toMatch(/^Beendet · /);
	});
});
