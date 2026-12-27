import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { goto } from '$app/navigation';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen, meldungRueckgaengig } from '#lib/meldung.svelte.ts';
import Uebersicht from './+page.svelte';
import Sammlung from './[id]/+page.svelte';

vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

/* E2c: Sammlungen als zweiter Reiter der Rezepte. */
const s = (id: string) => demo.rezeptSammlungen.find((x) => x.id === id);

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung');
	vi.mocked(goto).mockClear();
});

describe('Sammlungen (E2c)', () => {
	it('Übersicht mit Zahl, neue Sammlung anlegen führt hinein', async () => {
		render(Uebersicht);
		await expect.element(page.getByRole('link', { name: /Fleischlos.*4 Rezepte/ })).toBeVisible();
		await page.getByRole('button', { name: 'Neue Sammlung' }).click();
		await userEvent.fill(page.getByRole('textbox', { name: 'Name' }), 'Schnell am Abend');
		await page.getByRole('button', { name: 'Anlegen' }).click();
		await expect.poll(() => s('schnell-am-abend')?.name).toBe('Schnell am Abend');
		expect(goto).toHaveBeenCalledWith(
			expect.stringMatching(/\/leitung\/rezepte\/sammlungen\/schnell-am-abend$/)
		);
	});

	it('Rezepte wählen mit Suche, herausnehmen mit Rückgängig', async () => {
		render(Sammlung, { data: { id: 'fleischlos' } } as never);
		await page.getByRole('button', { name: 'Rezepte wählen' }).click();
		await userEvent.fill(page.getByRole('searchbox', { name: /durchsuchen/ }), 'Jause');
		await page.getByRole('checkbox', { name: /Wanderjause/ }).click();
		await page.getByRole('button', { name: 'Übernehmen' }).click();
		await expect.poll(() => s('fleischlos')!.rezepte.at(-1)).toBe('jause');
		await page.getByRole('button', { name: /Weitere Aktionen: Gemüsecurry/ }).click();
		await page.getByRole('button', { name: 'Aus der Sammlung nehmen' }).click();
		await expect.poll(() => s('fleischlos')!.rezepte).not.toContain('curry');
		meldungRueckgaengig(meldungen.liste.at(-1)!.id);
		expect(s('fleischlos')!.rezepte).toContain('curry');
	});

	it('Große Sammlung: 60 je Seite, Suche über alle Seiten', async () => {
		const vorlage = demo.rezepte[0];
		const neue = Array.from({ length: 130 }, (_, i) => ({
			...JSON.parse(JSON.stringify(vorlage)),
			id: `probe-${i}`,
			name: `Probe ${i + 1}`,
			zutaten: []
		}));
		demo.rezepte.push(...neue);
		s('fleischlos')!.rezepte = neue.map((r) => r.id);
		render(Sammlung, { data: { id: 'fleischlos' } } as never);
		const karten = () => [...document.querySelectorAll('ul.rezepte')].at(-1)!.children.length;
		await expect.poll(karten).toBe(60);
		await page.getByRole('button', { name: 'Nächste Seite' }).click();
		await expect.element(page.getByText('61–120 von 130')).toBeVisible();
		await userEvent.fill(page.getByRole('searchbox', { name: /Sammlung suchen/ }), 'Probe 130');
		await expect.poll(karten).toBe(1);
	});

	it('Löschen mit Bestätigung, Rezepte bleiben', async () => {
		render(Sammlung, { data: { id: 'fleischlos' } } as never);
		const n = demo.rezepte.length;
		await page.getByRole('button', { name: /Weitere Aktionen: Fleischlos/ }).click();
		await page.getByRole('button', { name: 'Sammlung löschen' }).click();
		await page.getByRole('button', { name: 'Löschen' }).click();
		await expect.poll(() => s('fleischlos')).toBeUndefined();
		expect(demo.rezepte).toHaveLength(n);
	});

	it('Unbekannte Sammlung: Hinweis statt Fehler', async () => {
		render(Sammlung, { data: { id: 'weg' } } as never);
		await expect.element(page.getByText(/gibt es nicht \(mehr\)/)).toBeVisible();
	});
});
