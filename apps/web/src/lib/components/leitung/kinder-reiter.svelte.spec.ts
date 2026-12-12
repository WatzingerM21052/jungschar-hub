import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { waehle } from '#lib/klappwahl-test.ts';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import type { Kind } from '#lib/verwaltung/modell.ts';
import KinderReiter from './KinderReiter.svelte';

/*
 * Paket 7b (Entwurf R4, User 4.12. „jede Größe passt“): Liste mit Marken und
 * Anteil seit 1. Sept., Filter mit Anzahl, Sortierung, Steckbrief (am PC
 * daneben, am Handy als Blatt). Ab 13 Kinder Suche, ab 40 A–Z, nie mehr als
 * 60 Zeilen. Allergien nur mit gültiger Einwilligung, nie die Notfallkarte.
 * Katrin leitet die Füchse (9 Kinder), Stichtag 4.12.2026.
 */
const HEUTE = '2026-12-04';
const fuechse = () => demo.gruppen.find((g) => g.id === 'fuechse')!;
const zeilen = () => document.querySelectorAll('button.zeile');
const zeile = (name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) });
const zeigen = () => render(KinderReiter, { gruppe: fuechse(), heute: HEUTE });

function auffuellen(anzahl: number, vorname: (i: number) => string) {
	const vorlage = JSON.stringify(demo.kinder.find((k) => k.id === 'k-lena')!);
	const start = demo.kinder.length;
	for (let i = 0; i < anzahl; i++) {
		const kind = JSON.parse(vorlage) as Kind;
		demo.kinder.push({
			...kind,
			id: `k-test-${start + i}`,
			vorname: vorname(i),
			nachname: `Test${i}`
		});
	}
}

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(new Date(`${HEUTE}T10:00`));
	demoZuruecksetzen();
	anmelden('leitung');
});
afterEach(() => vi.useRealTimers());

describe('Kinder: Liste', () => {
	it('9 Kinder A–Z, ohne Suche, Filter mit Anzahl, Allergie nur als Marke (K8)', async () => {
		zeigen();
		await expect.element(page.getByText('9 Kinder', { exact: true })).toBeVisible();
		expect(zeilen()).toHaveLength(9);
		expect(page.getByRole('searchbox').elements()).toHaveLength(0);
		const namen = [...zeilen()].map((z) => z.querySelector('.name')?.textContent);
		expect(namen).toEqual([...namen].sort((a, b) => a!.localeCompare(b!, 'de')));
		await expect.element(page.getByRole('radio', { name: 'Alle · 9' })).toBeChecked();
		await expect.element(page.getByRole('radio', { name: /^Allergien · \d$/ })).toBeVisible();
		expect(zeile('Ben').element().textContent).toContain('Allergie');
		// Welche Allergie, steht erst im Steckbrief (Prüfliste K8).
		expect(zeile('Ben').element().textContent).not.toContain('Gluten');
		await zeile('Ben').click();
		await expect
			.element(page.getByRole('link', { name: /Allergie: Gluten/ }))
			.toHaveAttribute('href', expect.stringMatching(/\/leitung\/gruppe\/.+#notfall$/));
	});

	it('ohne gültige Einwilligung in Gesundheitsdaten keine Allergie, auch nicht im Filter', async () => {
		const ben = demo.kinder.find((k) => k.vorname === 'Ben')!;
		ben.einwilligung.gesundheit = undefined;
		zeigen();
		await expect.element(zeile('Ben')).toBeVisible();
		expect(zeile('Ben').element().textContent).not.toContain('Allergie');
		const allergien = page.getByRole('radio', { name: /^Allergien/ });
		const vorher = demo.kinder.filter(
			(k) => k.gruppen.includes('fuechse') && k.notfall.allergene.length && k.id !== ben.id
		).length;
		await expect.element(allergien).toHaveAccessibleName(`Allergien · ${vorher}`);
	});

	it('Filter „Allergien“ zeigt nur Kinder mit Allergie', async () => {
		zeigen();
		const allergien = page.getByRole('radio', { name: /^Allergien/ });
		await allergien.click();
		const n = demo.kinder.filter(
			(k) => k.gruppen.includes('fuechse') && k.notfall.allergene.length
		).length;
		expect(zeilen()).toHaveLength(n);
		for (const z of zeilen()) expect(z.querySelector('.marke.warnung')).not.toBeNull();
	});

	it('Sortierung nach Alter: die Ältesten zuerst', async () => {
		zeigen();
		await waehle(page.getByRole('combobox', { name: 'Sortieren' }), 'Alter');
		const ids = [...zeilen()].map((z) => z.querySelector('.name')!.textContent!);
		const geb = ids.map(
			(n) =>
				demo.kinder.find((k) => k.gruppen.includes('fuechse') && n.startsWith(k.vorname))!
					.geburtsdatum!
		);
		expect(geb).toEqual([...geb].sort());
	});

	it('Anteil seit 1. Sept. als Ring, Steckbrief mit „x von y“', async () => {
		zeigen();
		await zeile('Anna B').click();
		await expect.element(page.getByRole('heading', { level: 2, name: 'Anna B.' })).toBeVisible();
		await expect.element(page.getByText('1 von 2', { exact: true })).toBeVisible();
		expect(document.querySelector('button.zeile')?.textContent).toContain('50 %');
	});
});

describe('Kinder: Steckbrief', () => {
	it('verlinkt Stammblatt und Notfallkarte, zeigt aber nie deren Inhalt', async () => {
		const ben = demo.kinder.find((k) => k.vorname === 'Ben')!;
		ben.notfall.medikamente = 'Geheimsaft 5 ml';
		ben.notfall.hinweis = 'Nur im Notfall lesen';
		zeigen();
		await zeile('Ben').click();
		await expect.element(page.getByRole('heading', { level: 2, name: 'Ben' })).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: 'Stammblatt öffnen' }))
			.toHaveAttribute('href', expect.stringContaining(`/leitung/gruppe/${ben.id}`));
		await expect
			.element(page.getByRole('link', { name: 'Notfallkarte' }))
			.toHaveAttribute(
				'href',
				expect.stringMatching(new RegExp(`/leitung/gruppe/${ben.id}#notfall$`))
			);
		expect(document.body.textContent).not.toContain('Geheimsaft');
		expect(document.body.textContent).not.toContain('Nur im Notfall lesen');
		// Kein voller Nachname außerhalb des Stammblatts.
		expect(document.body.textContent).not.toContain(ben.nachname);
	});

	it('viele Abzeichen: höchstens sechs, dann „+ N weitere“', async () => {
		const ben = demo.kinder.find((k) => k.vorname === 'Ben')!;
		demo.abzeichen[ben.id] = Array.from({ length: 9 }, (_, i) => ({
			id: 'rallye',
			datum: `2026-0${(i % 9) + 1}-01`
		}));
		zeigen();
		await zeile('Ben').click();
		await expect.element(page.getByText('+ 3 weitere im Stammblatt')).toBeVisible();
		expect(document.querySelectorAll('.medaillen li')).toHaveLength(6);
	});
});

describe('Kinder: jede Größe passt', () => {
	it('ohne Kinder ein Leerzustand', async () => {
		for (const k of demo.kinder) k.gruppen = k.gruppen.filter((g) => g !== 'fuechse');
		zeigen();
		await expect.element(page.getByText('Noch keine Kinder in der Gruppe')).toBeVisible();
	});

	it('ab 13 Kindern eine Suche', async () => {
		auffuellen(4, (i) => `Zora${i}`);
		zeigen();
		const suche = page.getByRole('searchbox', { name: 'Kind suchen' });
		await suche.fill('zora2');
		expect(zeilen()).toHaveLength(1);
		await suche.fill('xyz');
		await expect.element(page.getByText('Kein Kind passt zu „xyz“.')).toBeVisible();
	});

	it('ab 40 A–Z als Filter, über 60 Blättern statt langer Liste', async () => {
		auffuellen(140, () => 'Quax');
		zeigen();
		const az = page.getByRole('navigation', { name: 'Nach Anfangsbuchstabe zeigen' });
		await expect.element(az).toBeVisible();
		// Über 60: ohne „Alle“, der erste Buchstabe mit Kindern ist gewählt.
		expect(az.getByRole('button', { name: 'Alle' }).elements()).toHaveLength(0);
		await az.getByRole('button', { name: 'Q', exact: true }).click();
		expect(zeilen()).toHaveLength(60);
		await expect.element(page.getByText('1–60 von 140')).toBeVisible();
		await page.getByRole('button', { name: 'Nächste Seite' }).click();
		await expect.element(page.getByText('61–120 von 140')).toBeVisible();
	});

	it('auch 5 000 Kinder: schnell da, höchstens 60 Zeilen, Suche findet eines', async () => {
		auffuellen(5000, (i) => `Kind${i}`);
		const start = performance.now();
		zeigen();
		await expect.element(page.getByRole('searchbox', { name: 'Kind suchen' })).toBeVisible();
		expect(performance.now() - start).toBeLessThan(5000);
		expect(zeilen().length).toBeLessThanOrEqual(60);
		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('kind4711');
		expect(zeilen()).toHaveLength(1);
	});
});

/* Designs (User 6.12.): Steckbriefe und Jahrgang, Liste und Steckbrief bleiben. */
describe('Kinder: Designs', () => {
	afterEach(() => designsZuruecksetzen());

	it('Steckbriefe: Karten im Raster, Antippen öffnet den Steckbrief', async () => {
		designSetzen('gruppenkinder', 'steckbriefe');
		zeigen();
		await expect.element(zeile('Ben')).toBeVisible();
		expect(document.querySelectorAll('.karten-raster button.zeile')).toHaveLength(9);
		await zeile('Ben').click();
		await expect.element(page.getByRole('heading', { level: 2, name: 'Ben' })).toBeVisible();
	});

	it('Jahrgang: Überschriften älteste zuerst, alle Kinder genau einmal', async () => {
		designSetzen('gruppenkinder', 'jahrgang');
		zeigen();
		await expect.element(zeile('Ben')).toBeVisible();
		const titel = [...document.querySelectorAll('.jahrgang')].map((h) => h.textContent ?? '');
		expect(titel.length).toBeGreaterThan(1);
		const jahre = titel.map((t) => t.match(/\d{4}/)?.[0] ?? '9999');
		expect(jahre).toEqual([...jahre].sort());
		expect(zeilen()).toHaveLength(9);
	});
});
