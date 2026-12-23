import type { Component } from 'svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { familie } from '#lib/demo/familie.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { wortschatz } from '#lib/wortschatz.ts';
import Entdecken from './entdecken/+page.svelte';
import MeinBereich from './mein-bereich/+page.svelte';
import Leitungsraum from './leitung/+page.svelte';
import Organisation from './organisation/+page.svelte';

/*
 * Kategorieübersichten (Rework P3, Spez. §5): je Unterpunkt eine Karte mit
 * Hinweis und, wo vorhandene Selektoren eine Zahl liefern, einer Vorschau.
 */
const kartenNamen = () =>
	page
		.getByRole('main')
		.getByRole('link')
		.elements()
		.map((a) => a.querySelector('strong')?.textContent ?? '');

/** Seite in einem eigenen `main` zeigen, wie im AppRahmen (für `getByRole('main')`). */
function zeigen(Seite: Component) {
	for (const alt of document.querySelectorAll('main')) alt.remove();
	render(Seite, { target: document.body.appendChild(document.createElement('main')) });
}

describe('Kategorieübersichten (Rework P3)', () => {
	beforeEach(() => demoZuruecksetzen());
	afterEach(() => designsZuruecksetzen());

	it('/entdecken als Eltern: Galerie, Ideenkiste, Fundbüro mit Zahl, dazu das Archiv', async () => {
		anmelden('eltern');
		zeigen(Entdecken);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Entdecken');
		expect(kartenNamen()).toEqual(['Galerie', 'Ideenkiste', 'Fundbüro', 'Archiv']);
		for (const name of ['Galerie', 'Ideenkiste', 'Fundbüro'])
			expect(
				page.getByRole('link', { name: new RegExp(`^${name}`) }).element().textContent
			).toMatch(/\d/);
	});

	it('/mein-bereich als Eltern: Kinderzahl, Neuigkeiten, Abenteuer-Pass', async () => {
		anmelden('eltern');
		zeigen(MeinBereich);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Mein Bereich');
		expect(kartenNamen()).toEqual(['Meine Kinder', 'Neuigkeiten', wortschatz.abenteuerPass.name]);
		const n = familie.kinder.length;
		await expect.element(page.getByRole('link', { name: /^Meine Kinder/ })).toBeVisible();
		expect(page.getByRole('link', { name: /^Meine Kinder/ }).element().textContent).toContain(
			`${n} ${n === 1 ? 'Kind' : 'Kinder'}`
		);
	});

	it('/mein-bereich als Katrin (GL + Mutter): zählt ihre Kinder (Ben → 1 Kind)', async () => {
		anmelden('leitung');
		zeigen(MeinBereich);
		await expect.element(page.getByRole('link', { name: /^Meine Kinder/ })).toBeVisible();
		expect(page.getByRole('link', { name: /^Meine Kinder/ }).element().textContent).toMatch(
			/\b1 Kind\b/
		);
	});

	it('/mein-bereich als Jugend: eine Karte „Meine Daten“', async () => {
		anmelden('jugend');
		zeigen(MeinBereich);
		expect(kartenNamen()).toEqual(['Meine Daten']);
	});

	it('/mein-bereich als Theresa (Leitung ohne Eltern-Konto): leerer Zustand', async () => {
		anmelden('verantwortlich');
		zeigen(MeinBereich);
		await expect.element(page.getByText('Hier gibt es für dein Konto nichts.')).toBeVisible();
		expect(kartenNamen()).toEqual([]);
	});

	it('/organisation als Eltern: keine Karten, Hinweis für die Leitung', async () => {
		anmelden('eltern');
		zeigen(Organisation);
		await expect.element(page.getByText('Diese Übersicht ist für die Leitung.')).toBeVisible();
		expect(
			page
				.getByRole('main')
				.getByRole('link', { name: /^Gruppe(?!n)/ })
				.elements()
		).toHaveLength(0);
	});

	// User 30.11.: „Planen“ ist im Kalender aufgegangen, kein eigenes Werkzeug mehr.
	it('/organisation als Theresa: alle Werkzeuge mit Vorschau, seit F1 mit Elternbriefen', async () => {
		anmelden('verantwortlich');
		zeigen(Organisation);
		expect(kartenNamen()).toEqual([
			'Gruppe',
			'Elternbriefe',
			wortschatz.minisDienstplan.name,
			'Anmeldungen & Küche',
			'Verwaltung'
		]);
	});

	it('/organisation als Theresa: Verwaltung zählt wie die Karte im Leitungsraum (Fix-Runde 1, I1)', async () => {
		anmelden('verantwortlich');
		/** Erste Zahl im Text der Verwaltungskarte, 0 bei „Keine offenen Anfragen“. */
		const zahl = (text: string | null) =>
			Number(/(\d+) (offene )?Anfrage/.exec(text ?? '')?.[1] ?? 0);
		designSetzen('leitungsraum', 'klassisch');
		zeigen(Leitungsraum);
		const bereiche = page.getByRole('region', { name: 'Deine Bereiche' });
		await expect.element(bereiche.getByRole('link', { name: /^Verwaltung/ })).toBeVisible();
		const imRaum = zahl(bereiche.getByRole('link', { name: /^Verwaltung/ }).element().textContent);
		zeigen(Organisation);
		await expect.element(page.getByRole('link', { name: /^Verwaltung/ })).toBeVisible();
		const inOrg = zahl(page.getByRole('link', { name: /^Verwaltung/ }).element().textContent);
		expect(inOrg).toBe(imRaum);
		expect(imRaum).toBeGreaterThan(0);
	});

	it('/organisation als Markus (nur Minis): nur der Minis-Dienstplan', async () => {
		anmelden('minis');
		zeigen(Organisation);
		expect(kartenNamen()).toEqual([wortschatz.minisDienstplan.name]);
	});
});
