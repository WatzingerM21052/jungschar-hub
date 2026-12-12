import { beforeEach, describe, expect, it } from 'vitest';
import { waehle } from '#lib/klappwahl-test.ts';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoStichtag } from '#lib/demo/termine.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { tagPlus } from '#lib/leitung.ts';
import Seite from './+page.svelte';

/*
 * Kalender (Rework P8, Spez. §4): Liste mit „Heute“/„Morgen“, Monatsansicht
 * beginnt im Monat des Stichtags mit heute gewählt, „Heute“ führt zurück,
 * höchstens vier Punkte je Tag.
 */
const heute = demoStichtag(tagSchluessel(new Date()));
const monatsName = (tag: string) =>
	new Intl.DateTimeFormat('de-AT', { month: 'long', year: 'numeric' }).format(
		new Date(tag + 'T12:00')
	);
const tagTitel = (tag: string) =>
	new Intl.DateTimeFormat('de-AT', { weekday: 'long', day: 'numeric', month: 'long' }).format(
		new Date(tag + 'T12:00')
	);

function testTermine(tag: string, anzahl: number) {
	for (let i = 0; i < anzahl; i++)
		demo.termine.push({
			id: `test-${tag}-${i}`,
			start: `${tag}T${String(8 + i).padStart(2, '0')}:00`,
			titel: `Testtermin ${i + 1}`,
			ort: 'Pfarrheim',
			gruppe: 'pfarre'
		});
}
const monat = async () => {
	await page.getByRole('radio', { name: 'Monat' }).click();
	await expect.element(page.getByRole('grid')).toBeVisible();
};
const gewaehlt = () =>
	[...document.querySelectorAll('[role="gridcell"][aria-selected="true"]')].map((el) =>
		el.getAttribute('aria-label')
	);

describe('Kalender: Liste', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('eltern');
	});

	it('Termine von heute und morgen tragen „Heute“ und „Morgen“ vor dem Datum', async () => {
		testTermine(heute, 1);
		testTermine(tagPlus(heute, 1), 1);
		render(Seite, {} as never);
		await expect.element(page.getByText('Testtermin 1').first()).toBeVisible();
		const ueberschriften = [...document.querySelectorAll('.tage h2')].map((h) =>
			h.textContent!.replace(/\s+/g, ' ').trim()
		);
		expect(ueberschriften[0]).toBe(`Heute · ${tagTitel(heute)}`);
		expect(ueberschriften[1]).toBe(`Morgen · ${tagTitel(tagPlus(heute, 1))}`);
		expect(ueberschriften.slice(2).some((u) => /Heute|Morgen/.test(u))).toBe(false);
	});

	it('die Liste beginnt heute: Vergangenes steht nicht da', async () => {
		testTermine(tagPlus(heute, -1), 1);
		render(Seite, {} as never);
		await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible();
		expect(document.body.textContent).not.toContain('Testtermin 1');
	});
});

describe('Kalender: Monatsansicht', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('eltern');
	});

	it('beginnt im Monat des Stichtags, heute ist gewählt, kein Knopf „Heute“', async () => {
		testTermine(heute, 2);
		render(Seite, {} as never);
		await monat();
		await expect
			.element(page.getByRole('heading', { level: 2, name: monatsName(heute) }))
			.toBeVisible();
		expect(gewaehlt()).toHaveLength(1);
		expect(gewaehlt()[0]).toContain(tagTitel(heute));
		// Die Termine von heute stehen gleich da.
		await expect.element(page.getByText('Testtermin 2')).toBeVisible();
		expect(document.querySelector('.heute-knopf')).toBeNull();
	});

	it('vergangene Tage sind ausgegraut, heute und später nicht (Wunschliste 30.11.)', async () => {
		render(Seite, {} as never);
		await monat();
		await expect
			.element(page.getByRole('heading', { level: 2, name: monatsName(heute) }))
			.toBeVisible();
		const felder = [...document.querySelectorAll<HTMLButtonElement>('.tagfeld')];
		const heuteFeld = felder.find((f) => f.classList.contains('heute'))!;
		expect(heuteFeld.classList.contains('vorbei')).toBe(false);
		const index = felder.indexOf(heuteFeld);
		felder.slice(0, index).forEach((f) => expect(f.classList.contains('vorbei')).toBe(true));
		felder.slice(index).forEach((f) => expect(f.classList.contains('vorbei')).toBe(false));
	});

	it('Blättern wählt den Tag ab und zeigt „Heute“, der Knopf führt zurück', async () => {
		render(Seite, {} as never);
		await monat();
		await page.getByRole('button', { name: 'Nächster Monat' }).click();
		await expect
			.element(page.getByText('Tippe auf einen Tag, um seine Termine zu sehen.'))
			.toBeVisible();
		expect(gewaehlt()).toHaveLength(0);
		const zurueck = page.getByRole('button', { name: 'Zum heutigen Tag' });
		await expect.element(zurueck).toBeVisible();
		await zurueck.click();
		await expect
			.element(page.getByRole('heading', { level: 2, name: monatsName(heute) }))
			.toBeVisible();
		expect(gewaehlt()[0]).toContain(tagTitel(heute));
		expect(document.querySelector('.heute-knopf')).toBeNull();
	});

	it('Blättern: Wochen gleiten aus der Blätterrichtung herein, beim ersten Anzeigen nicht', async () => {
		render(Seite, {} as never);
		await monat();
		expect(document.querySelectorAll('.woche.von-rechts, .woche.von-links')).toHaveLength(0);
		await page.getByRole('button', { name: 'Nächster Monat' }).click();
		await expect
			.poll(() => document.querySelectorAll('.woche.von-rechts').length)
			.toBeGreaterThan(3);
		await page.getByRole('button', { name: 'Voriger Monat' }).click();
		await expect
			.poll(() => document.querySelectorAll('.woche.von-links').length)
			.toBeGreaterThan(3);
	});

	it('höchstens vier Punkte je Tag, der Rest als Zahl; die Anzahl steht im Namen des Tags', async () => {
		// Vorhandene Termine dieses Tags zählen mit.
		const vorher = demo.termine.filter((t) => t.start.startsWith(heute)).length;
		testTermine(heute, 6 - Math.min(vorher, 5));
		const gesamt = demo.termine.filter((t) => t.start.startsWith(heute)).length;
		render(Seite, {} as never);
		await monat();
		const feld = document.querySelector('[role="gridcell"][aria-selected="true"]')!;
		expect(feld.getAttribute('aria-label')).toContain(`${gesamt} Termine`);
		expect(feld.querySelectorAll('.punkte i')).toHaveLength(4);
		expect(feld.querySelector('.punkte .mehr')!.textContent).toBe(`+${gesamt - 4}`);
	});

	it('ein anderer Tag lässt sich wählen, genau einer ist gewählt', async () => {
		render(Seite, {} as never);
		await monat();
		// Der 15. liegt in jedem Monat im Raster und ist nie heute und zugleich ein anderer Tag.
		const ziel = heute.slice(0, 8) + (heute.endsWith('-15') ? '16' : '15');
		await page.getByRole('gridcell', { name: new RegExp('^' + tagTitel(ziel)) }).click();
		await expect.poll(() => gewaehlt().length).toBe(1);
		expect(gewaehlt()[0]).toContain(tagTitel(ziel));
	});
});

/*
 * Feinschliff 13.11.: „Termine von“ gibt es auch für Familien (Auswahl aus den
 * Gruppen ihrer Termine), und die Liste zeigt zuerst zehn Tage.
 */
describe('Kalender: Termine von und gekappte Liste', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('eltern');
	});
	const zeilen = () => [...document.querySelectorAll('.tage li.zeile')];
	const tage = () => document.querySelectorAll('.tage section').length;

	it('Eltern filtern nach Gruppe, die Auswahl nennt nur Gruppen ihrer Termine', async () => {
		await render(Seite);
		const feld = page.getByLabelText('Termine von');
		await expect.element(feld).toBeVisible();
		const liste = document.getElementById(feld.element().getAttribute('aria-controls')!)!;
		const optionen = [...liste.querySelectorAll('[role=option]')].map((o) => o.textContent?.trim());
		expect(optionen[0]).toBe('Alle');
		expect(optionen).toContain('Minis: Dienste und Proben');
		expect(optionen).not.toContain('Gruppe Adler');

		await waehle(feld, 'Minis: Dienste und Proben');
		await expect.poll(() => zeilen().length).toBeGreaterThan(0);
		expect(zeilen().every((z) => z.classList.contains('gruppe-minis'))).toBe(true);
	});

	it('zeigt zuerst zehn Tage, der Knopf holt weitere', async () => {
		for (let i = 1; i <= 25; i++) testTermine(tagPlus(heute, i), 1);
		await render(Seite);
		expect(tage()).toBe(10);
		await page.getByRole('button', { name: /Weitere Termine anzeigen/ }).click();
		await expect.poll(() => tage()).toBe(20);
	});
});
