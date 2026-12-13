import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { startGruppenstunden } from '#lib/demo/gruppenstunden.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen, meldungRueckgaengig } from '#lib/meldung.svelte.ts';
import Liste from './+page.svelte';
import Detail from './[id]/+page.svelte';
import SpielSeite from '../spiele/[id]/+page.svelte';

/* Gruppenstunden und Basteln (Ausbau 13.12.). */
const karten = () => [...document.querySelectorAll('.karte h2')].map((h) => h.textContent?.trim());

describe('Gruppenstunden: Liste', () => {
	beforeEach(() => demoZuruecksetzen());

	it('zeigt alle Ideen und filtert über die Suche', async () => {
		anmelden('eltern');
		await render(Liste);
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Gruppenstunden');
		expect(karten().length).toBe(startGruppenstunden.length);
		await page.getByRole('searchbox').fill('krippe');
		await expect.poll(karten).toEqual(['Rund um die Krippe']);
		await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
		await expect.poll(() => karten().length).toBe(startGruppenstunden.length);
	});

	it('nur die Leitung sieht „Idee anlegen“', async () => {
		anmelden('eltern');
		const { unmount } = await render(Liste);
		await expect
			.element(page.getByRole('button', { name: /Idee anlegen/ }))
			.not.toBeInTheDocument();
		unmount();
		anmelden('leitung');
		await render(Liste);
		await expect.element(page.getByRole('button', { name: /Idee anlegen/ })).toBeVisible();
	});
});

describe('Gruppenstunden: Detail', () => {
	beforeEach(() => demoZuruecksetzen());
	const g = startGruppenstunden.find((x) => x.id === 'gs-ostern')!;
	const props = { data: { id: g.id }, params: { id: g.id } } as never;

	it('zeigt Ablauf mit Minuten, verlinkte Spiele und Darauf achten', async () => {
		anmelden('eltern');
		await render(Detail, props);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent(g.titel);
		await expect.element(page.getByRole('region', { name: 'Darauf achten' })).toBeVisible();
		const zeiten = [...document.querySelectorAll('.phasen .zeit')].map((z) =>
			z.textContent?.trim()
		);
		expect(zeiten).toEqual(['0–40 Min', '40–70 Min', '70–90 Min']);
		await expect
			.element(page.getByRole('link', { name: /Eierpecken/ }))
			.toHaveAttribute('href', expect.stringContaining('/spiele/eierpecken'));
		await expect.element(page.getByRole('button', { name: 'Gruppenstunde drucken' })).toBeVisible();
	});

	it('Material abhaken ergibt „Alles da.“', async () => {
		anmelden('eltern');
		await render(Detail, props);
		for (const m of g.material) await page.getByRole('checkbox', { name: m }).click();
		await expect.element(page.getByRole('status')).toHaveTextContent('Alles da.');
	});

	it('unbekannte Idee zeigt einen freundlichen Leerzustand', async () => {
		anmelden('eltern');
		await render(Detail, { data: { id: 'weg' }, params: { id: 'weg' } } as never);
		await expect.element(page.getByText('Diese Idee gibt es nicht (mehr)')).toBeVisible();
	});

	it('Leitung löscht mit Rückfrage, Rückgängig holt die Idee zurück', async () => {
		anmelden('leitung');
		await render(Liste);
		const anzahl = demo.gruppenstunden.length;
		await page.getByRole('button', { name: 'Weitere Aktionen: Rund um die Krippe' }).click();
		await page.getByRole('button', { name: 'Idee löschen' }).click();
		await page.getByRole('button', { name: 'Ja, löschen' }).click();
		await expect.poll(() => demo.gruppenstunden.length).toBe(anzahl - 1);
		const m = meldungen.liste.find((x) => x.text.includes('Rund um die Krippe'))!;
		expect(m.rueckgaengig).toBeTypeOf('function');
		meldungRueckgaengig(m.id);
		expect(demo.gruppenstunden.some((x) => x.id === 'gs-krippe')).toBe(true);
	});
});

describe('Spielseite: „Kommt vor in“', () => {
	beforeEach(() => demoZuruecksetzen());

	it('verlinkt die Gruppenstunden, in denen das Spiel vorkommt', async () => {
		anmelden('eltern');
		await render(SpielSeite, { data: { id: 'eierpecken' }, params: { id: 'eierpecken' } } as never);
		const bereich = page.getByRole('region', { name: 'Kommt vor in' });
		await expect.element(bereich).toBeVisible();
		await expect
			.element(bereich.getByRole('link', { name: /Vom Dunkel ins Licht/ }))
			.toHaveAttribute('href', expect.stringContaining('/gruppenstunden/gs-ostern'));
	});
});
