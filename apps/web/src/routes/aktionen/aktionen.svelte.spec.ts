import { beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { aktionen } from '#lib/demo/aktionen.ts';
import { aktionVorbei } from '#lib/demo/archiv.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Aktionen als Eintrittskarten (User 5.12., Entwurf B) mit Suche, Filter,
 * Sortierung und Archiv-Hinweis („falls mal 1000 Einträge werden“).
 */
describe('Aktionen-Seite', () => {
	beforeEach(() => {
		demoZuruecksetzen();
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
		expect([...(zeigen.element() as HTMLSelectElement).options].map((o) => o.value)).not.toContain(
			'angemeldet'
		);
		await zeigen.selectOptions('beendet');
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
		expect([...(zeigen.element() as HTMLSelectElement).options].map((o) => o.value)).toContain(
			'angemeldet'
		);
	});
});
