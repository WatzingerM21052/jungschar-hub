import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import type { Kind } from '#lib/verwaltung/modell.ts';
import Anwesenheit from './Anwesenheit.svelte';

/*
 * Rework P12a (Brief §11.3) und D5 (Designbild §5.4, Spez. 2026-11-17 §2):
 * Zähler mit Balken, „Alle da“ und „Zurücksetzen“ mit Rückgängig, Suche ab 12
 * Kindern (bei aktiver Suche gelten die Knöpfe nur für die Treffer und sagen
 * das), Filter-Pillen ab 6, Kacheln als Schalter (`aria-pressed`), zuerst
 * zwölf, A–Z ab 40, Foto nur bei wirksamer Einwilligung. Katrin leitet die
 * Füchse (9 Kinder). Zusätzliche Kinder legt der Test selbst an.
 */
const fuechse = () => demo.gruppen.find((g) => g.id === 'fuechse')!;
const knopf = (name: string | RegExp) => page.getByRole('button', { name });
const kachel = (name: string) => page.getByRole('button', { name, exact: true });
const angehakt = () => document.querySelectorAll('button[aria-pressed="true"]').length;
const kacheln = () => document.querySelectorAll('button[aria-pressed]').length;
const BILD = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';

const NAMEN = [
	'Quirin',
	'Quentin',
	'Yvonne',
	'Aurelia',
	'Bruno',
	'Cäcilia',
	'Dario',
	'Elsa',
	'Fritz',
	'Greta',
	'Hannes',
	'Ilse',
	'Kilian',
	'Luise',
	'Moritz',
	'Nele',
	'Oskar',
	'Pia',
	'Rosa',
	'Severin',
	'Theo',
	'Ursel',
	'Valentin',
	'Agnes',
	'Xaver',
	'Zita',
	'Albin',
	'Berta',
	'Corbin',
	'Dora',
	'Egon'
];

/** Füchse mit erfundenen Kindern nach dem Muster von Lena auffüllen. */
function auffuellen(anzahl: number) {
	const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
	for (let i = 0; i < anzahl; i++) {
		const kind = JSON.parse(JSON.stringify(lena)) as Kind;
		demo.kinder.push({ ...kind, id: `k-test-${i}`, vorname: NAMEN[i], nachname: 'Test' });
	}
}

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung');
	meldungen.liste = [];
});

describe('Anwesenheit: Zähler, Sammelknöpfe und Suche', () => {
	it('Knöpfe oben, Zähler, „Zurücksetzen“ erst nach einem Haken', async () => {
		render(Anwesenheit, { gruppe: fuechse() });
		await expect.element(page.getByText('0 von 9 da')).toBeVisible();
		await expect.element(knopf('Zurücksetzen')).toBeDisabled();
		await knopf('Alle da').click();
		await expect.element(page.getByText('9 von 9 da')).toBeVisible();
		await expect.element(knopf('Alle da')).toBeDisabled();
		// Alle da: Zähler grün mit Haken (User 28.11.).
		expect(document.querySelector('.zaehler.alle svg')).not.toBeNull();
		await knopf('Zurücksetzen').click();
		await expect.element(page.getByText('0 von 9 da')).toBeVisible();
		expect(document.querySelector('.zaehler.alle')).toBeNull();
		expect(angehakt()).toBe(0);
		// Unter 12 Kindern keine Suche.
		expect(page.getByRole('searchbox').elements()).toHaveLength(0);
	});

	it('„Alle da“ und „Zurücksetzen“ mit Rückgängig', async () => {
		render(Anwesenheit, { gruppe: fuechse() });
		await knopf('Alle da').click();
		await expect.element(page.getByText('9 von 9 da')).toBeVisible();
		meldungen.liste.at(-1)!.rueckgaengig!();
		await expect.element(page.getByText('0 von 9 da')).toBeVisible();

		await kachel('Lena').click();
		await knopf('Zurücksetzen').click();
		await expect.element(page.getByText('0 von 9 da')).toBeVisible();
		meldungen.liste.at(-1)!.rueckgaengig!();
		await expect.element(page.getByText('1 von 9 da')).toBeVisible();
		await expect.element(kachel('Lena')).toHaveAttribute('aria-pressed', 'true');
	});

	it('ab 12 Kindern: Suche, Knöpfe nennen und betreffen nur die Treffer', async () => {
		auffuellen(3);
		render(Anwesenheit, { gruppe: fuechse() });
		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('qu');
		await expect.element(knopf('Alle 2 Treffer da')).toBeVisible();
		await knopf('Alle 2 Treffer da').click();
		// Der Zähler bleibt bei der ganzen Gruppe.
		await expect.element(page.getByText('2 von 12 da')).toBeVisible();

		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('yvo');
		await expect.element(knopf('1 Treffer da')).toBeVisible();
		await expect.element(knopf('1 Treffer zurücksetzen')).toBeDisabled();

		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('');
		await knopf('Zurücksetzen').click();
		await expect.element(page.getByText('0 von 12 da')).toBeVisible();
	});

	it('ohne Treffer ein Satz statt eines leeren Rasters', async () => {
		auffuellen(3);
		render(Anwesenheit, { gruppe: fuechse() });
		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('zzz');
		await expect.element(page.getByText('Kein Kind passt zu „zzz“.')).toBeVisible();
		await expect.element(knopf(/Treffer da$/)).toBeDisabled();
	});

	it('ohne Recht „Anwesenheit“ nur lesen: keine Knöpfe, keine Suche, Status als Wort', async () => {
		auffuellen(3);
		demo.personen.find((p) => p.id === 'p-katrin')!.eingeschraenkt = ['anwesenheit'];
		render(Anwesenheit, { gruppe: fuechse() });
		await expect.element(page.getByText('0 von 12 da')).toBeVisible();
		expect(page.getByRole('button').elements()).toHaveLength(0);
		expect(page.getByRole('searchbox').elements()).toHaveLength(0);
		await expect.element(page.getByText('nicht da', { exact: true }).first()).toBeVisible();
	});
});

describe('Anwesenheit: Kacheln und Filter', () => {
	it('Kachel ist ein Schalter: aria-pressed wechselt und speichert sofort', async () => {
		render(Anwesenheit, { gruppe: fuechse() });
		const vorher = { ...demo.anwesenheit };
		await expect.element(kachel('Lena')).toHaveAttribute('aria-pressed', 'false');
		await kachel('Lena').click();
		await expect.element(kachel('Lena')).toHaveAttribute('aria-pressed', 'true');
		await expect.element(page.getByText('1 von 9 da')).toBeVisible();
		await expect.element(page.getByText('1 da · 8 nicht da')).toBeVisible();
		await expect.element(page.getByText('Gespeichert')).toBeVisible();
		const geaendert = Object.keys(demo.anwesenheit).find(
			(id) => demo.anwesenheit[id].includes('k-lena') && !vorher[id]?.includes('k-lena')
		);
		expect(geaendert).toBeDefined();
		await kachel('Lena').click();
		await expect.element(kachel('Lena')).toHaveAttribute('aria-pressed', 'false');
		expect(demo.anwesenheit[geaendert!]).not.toContain('k-lena');
	});

	it('Filter-Pillen mit Zahlen; unter „Nicht da“ bleibt eine angetippte Kachel stehen', async () => {
		render(Anwesenheit, { gruppe: fuechse() });
		await kachel('Lena').click();
		await expect.element(page.getByRole('radio', { name: 'Alle 9' })).toBeChecked();
		await expect.element(page.getByRole('radio', { name: 'Da 1' })).toBeVisible();
		await page.getByRole('radio', { name: 'Nicht da 8' }).click();
		expect(kacheln()).toBe(8);
		await kachel('Ben').click();
		// Ben ist jetzt da, bleibt aber stehen, bis der Filter wechselt.
		await expect.element(kachel('Ben')).toHaveAttribute('aria-pressed', 'true');
		expect(kacheln()).toBe(8);
		await page.getByRole('radio', { name: 'Da 2' }).click();
		expect(kacheln()).toBe(2);
		await page.getByRole('radio', { name: 'Nicht da 7' }).click();
		expect(kacheln()).toBe(7);
	});

	it('zuerst zwölf, dann „weitere anzeigen“; Suche und Filter zeigen alle Treffer', async () => {
		auffuellen(21);
		render(Anwesenheit, { gruppe: fuechse() });
		await expect.element(page.getByText('0 von 30 da')).toBeVisible();
		expect(kacheln()).toBe(12);
		await knopf('12 weitere anzeigen (noch 18)').click();
		expect(kacheln()).toBe(24);
		await knopf('6 weitere anzeigen').click();
		expect(kacheln()).toBe(30);
		expect(knopf(/weitere anzeigen/).elements()).toHaveLength(0);

		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('e');
		const mitE = demo.kinder.filter(
			(k) => k.gruppen.includes('fuechse') && k.vorname.toLowerCase().includes('e')
		).length;
		expect(mitE).toBeGreaterThan(12);
		expect(kacheln()).toBe(mitE);
		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('');
		await page.getByRole('radio', { name: 'Nicht da 30' }).click();
		expect(kacheln()).toBe(30);
	});

	it('A–Z erst ab 40 Kindern; Buchstaben ohne Kind sind gesperrt, ein Tipp springt hin', async () => {
		auffuellen(30);
		render(Anwesenheit, { gruppe: fuechse() });
		await expect.element(page.getByText('0 von 39 da')).toBeVisible();
		expect(
			page.getByRole('navigation', { name: 'Zum Buchstaben springen' }).elements()
		).toHaveLength(0);
	});

	it('A–Z ab 40 Kindern', async () => {
		auffuellen(31);
		render(Anwesenheit, { gruppe: fuechse() });
		const leiste = page.getByRole('navigation', { name: 'Zum Buchstaben springen' });
		await expect.element(leiste).toBeVisible();
		// Kein Kind beginnt mit W, Cäcilia steht bei C.
		await expect.element(leiste.getByRole('button', { name: 'W', exact: true })).toBeDisabled();
		await expect.element(leiste.getByRole('button', { name: 'C', exact: true })).toBeEnabled();
		expect(kacheln()).toBe(12);
		await leiste.getByRole('button', { name: 'Z', exact: true }).click();
		expect(kacheln()).toBe(40);
		await expect.element(kachel('Zita')).toHaveFocus();
	});
});

describe('Anwesenheit: Foto zum Erkennen', () => {
	function lenaMitFoto(einwilligung: boolean) {
		const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
		lena.erkennungsFoto = { bild: BILD, am: '2026-10-01' };
		if (einwilligung) lena.einwilligung.erkennung = { eltern: { am: '2026-10-01' } };
	}
	const lenasFoto = () =>
		document.getElementById(kachel('Lena').element().id)?.querySelector('img') ?? null;

	it('mit wirksamer Einwilligung sieht die eigene Gruppenleitung das Foto', async () => {
		lenaMitFoto(true);
		render(Anwesenheit, { gruppe: fuechse() });
		await expect.element(kachel('Lena')).toBeVisible();
		expect(lenasFoto()?.getAttribute('src')).toBe(BILD);
		// Ohne Foto: Anfangsbuchstabe.
		expect(kachel('Ben').element().querySelector('img')).toBeNull();
	});

	it('ohne Einwilligung kein Foto, nur der Anfangsbuchstabe', async () => {
		lenaMitFoto(false);
		render(Anwesenheit, { gruppe: fuechse() });
		await expect.element(kachel('Lena')).toBeVisible();
		expect(lenasFoto()).toBeNull();
		expect(kachel('Lena').element().textContent).toContain('L');
	});

	it('Verantwortliche ohne eigene Gruppe sehen kein Foto', async () => {
		lenaMitFoto(true);
		demo.ichId = 'p-theresa';
		render(Anwesenheit, { gruppe: fuechse() });
		await expect.element(kachel('Lena')).toBeVisible();
		expect(lenasFoto()).toBeNull();
	});
});
