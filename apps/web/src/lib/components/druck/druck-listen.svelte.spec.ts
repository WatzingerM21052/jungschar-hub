import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { START_REZEPTE } from '#lib/demo/rezepte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { druckBeobachten } from '#lib/drucken.svelte.ts';
import { DRUCK_SCHLUESSEL, druckWahlSetzen } from '#lib/druckwahl.svelte.ts';
import { gesundheitGueltig } from '#lib/verwaltung/einwilligung.ts';
import NotfallblattKnopf from '../leitung/NotfallblattKnopf.svelte';
import AnmeldungenSeite from '../../../routes/leitung/aktionen/+page.svelte';
import PassSeite from '../../../routes/mehr/pass/+page.svelte';
import RezeptDruck from './RezeptDruck.svelte';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(() => Promise.resolve()),
	beforeNavigate: vi.fn(),
	afterNavigate: vi.fn()
}));

/* Druckblätter Teil 2 (H8, 23.12.): Listen, Notfallblatt, Rezept und Pass. */
const HEUTE = '2026-12-23';
const blatt = () => document.querySelector<HTMLElement>('.druckblatt');
const vorDruck = () => window.dispatchEvent(new Event('beforeprint'));
const nachDruck = () => window.dispatchEvent(new Event('afterprint'));
const karten = () => demo.protokoll.filter((e) => e.aktion === 'notfallkarte-geoeffnet').length;
let aufraeumen: () => void;

beforeEach(() => {
	demoZuruecksetzen();
	druckWahlSetzen({ farbe: 'sw', stunde: 'ablauf' });
	aufraeumen = druckBeobachten();
});
afterEach(() => {
	nachDruck();
	aufraeumen();
	vi.restoreAllMocks();
	localStorage.removeItem(DRUCK_SCHLUESSEL);
});

describe('Notfallblatt', () => {
	it('nie mit Strg+P, nur nach Bestätigung, je Karte ein Eintrag im Protokoll', async () => {
		anmelden('leitung');
		const kinder = demo.kinder.filter((k) => k.status === 'aktiv').slice(0, 8);
		// Eines ohne Einwilligung: steht drauf, aber ohne Angaben.
		const ohne = kinder[0];
		ohne.einwilligung.gesundheit = undefined;
		ohne.notfall.hinweis = 'Darf nicht aufs Papier';
		const mit = kinder.filter((k) => gesundheitGueltig(k.einwilligung, HEUTE));
		expect(mit.length).toBeGreaterThan(0);
		const vorher = karten();
		let text = '';
		vi.spyOn(window, 'print').mockImplementation(() => {
			vorDruck();
			text = blatt()?.textContent ?? '';
			nachDruck();
		});
		await render(NotfallblattKnopf, { titel: 'Gruppe Test', kinder, stichtag: HEUTE });
		vorDruck();
		expect(blatt()).toBeNull();
		nachDruck();

		await page.getByRole('button', { name: 'Notfallblatt' }).click();
		const dialog = page.getByRole('dialog', { name: 'Notfallblatt drucken?' });
		await dialog.getByRole('button', { name: 'Abbrechen' }).click();
		expect(karten()).toBe(vorher);

		await page.getByRole('button', { name: 'Notfallblatt' }).click();
		await dialog.getByRole('button', { name: 'Drucken' }).click();
		await expect.poll(() => text).toContain('Gruppe Test');
		for (const k of kinder) expect(text).toContain(`${k.vorname} ${k.nachname}`);
		for (const k of mit) for (const p of k.notfall.kontakte) expect(text).toContain(p.telefon);
		expect(text).toContain('Keine Notfallkarte');
		expect(text).not.toContain('Darf nicht aufs Papier');
		expect(karten() - vorher).toBe(mit.length);
		// Danach ist das Blatt wieder weg, auch für Strg+P.
		await expect.poll(blatt).toBeNull();
		vorDruck();
		expect(blatt()).toBeNull();
	});
});

describe('Teilnehmerliste', () => {
	it('druckt alle, auch wenn gefiltert ist, und nie Gesundheitsdaten', async () => {
		anmelden('leitung');
		await render(AnmeldungenSeite);
		await page.getByRole('searchbox', { name: 'Anmeldeliste durchsuchen' }).fill('Anna');
		vorDruck();
		expect(blatt()!.querySelectorAll('tbody tr').length).toBeGreaterThan(5);
		expect(blatt()!.querySelector('tbody')!.textContent).not.toMatch(
			/Allerg|Gluten|Milch|vegetarisch|vegan|\d{4}/
		);
	});
});

describe('Rezept', () => {
	it('rechnet die Mengen auf die Personenzahl um und nennt die Allergene', async () => {
		const r = START_REZEPTE.find((x) => x.id === 'bolognese')!;
		const { rerender } = await render(RezeptDruck, { rezept: r, personen: 10, bunt: false });
		vorDruck();
		const erste = () => blatt()!.querySelector('.zutaten b')!.textContent;
		const zehn = erste();
		expect(blatt()!.textContent).toContain('Allergene:');
		await rerender({ personen: 40 });
		await expect.poll(erste).not.toBe(zehn);
		expect(blatt()!.textContent).toMatch(/Für 40\s+Personen/);
	});
});

describe('Abenteuer-Pass', () => {
	it('zeigt vorher Anzahl und Seiten, „Alles auf einer Seite“ ist ein Blatt', async () => {
		anmelden('grossfamilie');
		let seiten = 0;
		vi.spyOn(window, 'print').mockImplementation(() => {
			vorDruck();
			seiten = document.querySelectorAll('.passblatt').length;
			nachDruck();
		});
		await render(PassSeite);
		await page.getByRole('combobox', { name: 'Pass von' }).click();
		await page.getByRole('option', { name: 'Leonie' }).click();
		await page.getByRole('button', { name: 'Drucken' }).click();
		const dialog = page.getByRole('dialog', { name: 'Drucken' });
		await expect
			.poll(() => dialog.getByRole('combobox', { name: 'Zeitraum' }).element().textContent)
			.toMatch(/Jungscharjahr\s\d{4}\/\d{2}/);
		await dialog.getByRole('combobox', { name: 'Zeitraum' }).click();
		await page.getByRole('option', { name: 'Alle Jahre' }).click();
		await expect.element(dialog.getByText(/^126 Erlebnisse, \d+ Seiten$/)).toBeVisible();
		await dialog.getByRole('radio', { name: /Alles auf einer Seite/ }).click();
		await expect.element(dialog.getByText('126 Erlebnisse, 1 Seite')).toBeVisible();
		await dialog.getByRole('button', { name: 'Drucken' }).click();
		await expect.poll(() => seiten).toBe(1);
	});
});
