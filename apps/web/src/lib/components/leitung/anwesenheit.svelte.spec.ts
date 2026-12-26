import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { waehle } from '#lib/klappwahl-test.ts';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { demoQuelle } from '#lib/demo/gruppenQuelle.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import type { Kind } from '#lib/verwaltung/modell.ts';
import Anwesenheit from './Anwesenheit.svelte';

/*
 * Rework P12a (Brief §11.3) und Paket 7 (Entwurf „Runde 4“, User 4.12.):
 * Zähler, „Alle da“ und „Zurücksetzen“ mit Rückgängig, Sitzkreis bis 18
 * Kinder, ab 19 Reihen mit Suche (bei aktiver Suche gelten die Knöpfe nur für
 * die Treffer und sagen das), A–Z ab 40, Kissen als Schalter (`aria-pressed`),
 * kein „Mehr anzeigen“, Foto nur bei wirksamer Einwilligung. Arbeitsjahr mit
 * Bezug, gezählt nur Stunden mit Eintrag. Katrin leitet die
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
function auffuellen(anzahl: number, vorname = (i: number) => NAMEN[i % NAMEN.length]) {
	const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
	const vorlage = JSON.stringify(lena);
	const start = demo.kinder.length;
	for (let i = 0; i < anzahl; i++) {
		const kind = JSON.parse(vorlage) as Kind;
		demo.kinder.push({
			...kind,
			id: `k-test-${start + i}`,
			vorname: vorname(i),
			nachname: i < NAMEN.length ? 'Test' : `Test${i}`
		});
	}
}

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung');
	meldungen.liste = [];
});

describe('Anwesenheit: Zähler, Sammelknöpfe und Suche', () => {
	it('Knöpfe oben, Zähler, „Zurücksetzen“ erst nach einem Haken', async () => {
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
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
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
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

	it('ab 19 Kindern: Suche, Knöpfe nennen und betreffen nur die Treffer', async () => {
		auffuellen(10);
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('qu');
		await expect.element(knopf('Alle 2 Treffer da')).toBeVisible();
		await knopf('Alle 2 Treffer da').click();
		// Der Zähler bleibt bei der ganzen Gruppe.
		await expect.element(page.getByText('2 von 19 da')).toBeVisible();

		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('yvo');
		await expect.element(knopf('1 Treffer da')).toBeVisible();
		await expect.element(knopf('1 Treffer zurücksetzen')).toBeDisabled();

		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('');
		await knopf('Zurücksetzen').click();
		await expect.element(page.getByText('0 von 19 da')).toBeVisible();
	});

	it('ohne Treffer ein Satz statt leerer Reihen', async () => {
		auffuellen(10);
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('zzz');
		await expect.element(page.getByText('Kein Kind passt zu „zzz“.')).toBeVisible();
		await expect.element(knopf(/Treffer da$/)).toBeDisabled();
	});

	it('ohne Recht „Anwesenheit“ nur lesen: keine Knöpfe, keine Suche, Status als Wort', async () => {
		auffuellen(3);
		demo.personen.find((p) => p.id === 'p-katrin')!.eingeschraenkt = ['anwesenheit'];
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await expect.element(page.getByText('0 von 12 da')).toBeVisible();
		expect(page.getByRole('button').elements()).toHaveLength(0);
		expect(page.getByRole('searchbox').elements()).toHaveLength(0);
		await expect.element(page.getByText('nicht da', { exact: true }).first()).toBeVisible();
	});
});

describe('Anwesenheit: Kacheln und Filter', () => {
	it('Kachel ist ein Schalter: aria-pressed wechselt und speichert sofort', async () => {
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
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

	it('wer fehlt, steht als Name in der Heute-Karte', async () => {
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await knopf('Alle da').click();
		await kachel('Ben').click();
		await kachel('Lena').click();
		const heute = page.getByRole('region', { name: 'Heute' });
		await expect.element(heute.getByText('Fehlen')).toBeVisible();
		await expect.element(heute.getByText('Ben', { exact: true })).toBeVisible();
		await expect.element(heute.getByText('Lena', { exact: true })).toBeVisible();
	});

	it('bis 18 Kinder alle im Sitzkreis ohne Suche', async () => {
		auffuellen(9);
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await expect.element(page.getByText('0 von 18 da')).toBeVisible();
		expect(kacheln()).toBe(18);
		expect(document.querySelector('.teppich')).not.toBeNull();
		expect(page.getByRole('searchbox').elements()).toHaveLength(0);
	});

	it('18 Kissen überlappen sich auch am Handy (343 px Teppich) nicht', async () => {
		auffuellen(9);
		document.body.style.width = '343px';
		try {
			render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
			await expect.element(page.getByText('0 von 18 da')).toBeVisible();
			const r = [...document.querySelectorAll('.kreis .kissen')].map((k) =>
				k.getBoundingClientRect()
			);
			expect(r).toHaveLength(18);
			for (let i = 0; i < r.length; i++)
				for (let j = i + 1; j < r.length; j++) {
					const ueber =
						r[i].left < r[j].right - 1 &&
						r[j].left < r[i].right - 1 &&
						r[i].top < r[j].bottom - 1 &&
						r[j].top < r[i].bottom - 1;
					expect(ueber, `Kissen ${i} und ${j}`).toBe(false);
				}
		} finally {
			document.body.style.width = '';
		}
	});

	it('ab 19 Kindern alle in Reihen mit Suche, kein „Mehr anzeigen“', async () => {
		auffuellen(10);
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await expect.element(page.getByText('0 von 19 da')).toBeVisible();
		// Kein „Mehr anzeigen“: beim Abhaken ist kein Kind versteckt.
		expect(kacheln()).toBe(19);
		expect(document.querySelector('.teppich')).toBeNull();
		await expect.element(page.getByRole('searchbox', { name: 'Kind suchen' })).toBeVisible();
	});

	it('A–Z erst ab 40 Kindern; Buchstaben ohne Kind sind gesperrt, ein Tipp springt hin', async () => {
		auffuellen(30);
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await expect.element(page.getByText('0 von 39 da')).toBeVisible();
		expect(
			page.getByRole('navigation', { name: 'Nach Anfangsbuchstabe zeigen' }).elements()
		).toHaveLength(0);
	});

	it('A–Z ab 40 Kindern als Filter: „Alle“ bis 60, ein Buchstabe zeigt nur seine Kinder', async () => {
		auffuellen(31);
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		const leiste = page.getByRole('navigation', { name: 'Nach Anfangsbuchstabe zeigen' });
		await expect.element(leiste).toBeVisible();
		// Kein Kind beginnt mit W, Cäcilia steht bei C.
		await expect.element(leiste.getByRole('button', { name: 'W', exact: true })).toBeDisabled();
		await expect.element(leiste.getByRole('button', { name: 'C', exact: true })).toBeEnabled();
		expect(kacheln()).toBe(40);
		await leiste.getByRole('button', { name: 'Z', exact: true }).click();
		expect(kacheln()).toBe(1);
		await expect.element(kachel('Zita')).toBeVisible();
		// „Alle da“ betrifft dann nur diesen Buchstaben und sagt das.
		await knopf('1 mit „Z“ da').click();
		await expect.element(page.getByText('1 von 40 da')).toBeVisible();
		await leiste.getByRole('button', { name: 'Alle', exact: true }).click();
		expect(kacheln()).toBe(40);
	});

	it('über 60 Kindern nie mehr als 60 Kissen: ein Buchstabe, sonst blättern', async () => {
		auffuellen(140, (i) => `Quax${i}`);
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await expect.element(page.getByText('0 von 149 da')).toBeVisible();
		const leiste = page.getByRole('navigation', { name: 'Nach Anfangsbuchstabe zeigen' });
		// Kein „Alle“ mehr; ohne Wahl gilt der erste Buchstabe mit Kindern (A).
		expect(leiste.getByRole('button', { name: 'Alle', exact: true }).elements()).toHaveLength(0);
		await expect
			.element(leiste.getByRole('button', { name: 'A', exact: true }))
			.toHaveAttribute('aria-current', 'true');
		await leiste.getByRole('button', { name: 'Q', exact: true }).click();
		expect(kacheln()).toBe(60);
		await expect.element(page.getByText('1–60 von 140')).toBeVisible();
		await knopf('Nächste Seite').click();
		await expect.element(page.getByText('61–120 von 140')).toBeVisible();
		await knopf('Nächste Seite').click();
		expect(kacheln()).toBe(20);
		await expect.element(knopf('Nächste Seite')).toBeDisabled();
		// Die Suche findet jedes Kind direkt.
		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('quax137');
		expect(kacheln()).toBe(1);
	});

	it('auch 5 000 Kinder: schnell da, höchstens 60 Kissen, Suche hilft', async () => {
		auffuellen(5000, (i) => `Kind${i}`);
		const start = performance.now();
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await expect.element(page.getByText('0 von 5009 da')).toBeVisible();
		expect(performance.now() - start).toBeLessThan(5000);
		expect(kacheln()).toBeLessThanOrEqual(60);
		await page.getByRole('searchbox', { name: 'Kind suchen' }).fill('kind4711');
		expect(kacheln()).toBe(1);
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
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await expect.element(kachel('Lena')).toBeVisible();
		expect(lenasFoto()?.getAttribute('src')).toBe(BILD);
		// Ohne Foto: Anfangsbuchstabe.
		expect(kachel('Ben').element().querySelector('img')).toBeNull();
	});

	it('ohne Einwilligung kein Foto, nur der Anfangsbuchstabe', async () => {
		lenaMitFoto(false);
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await expect.element(kachel('Lena')).toBeVisible();
		expect(lenasFoto()).toBeNull();
		expect(kachel('Lena').element().textContent).toContain('L');
	});

	it('Verantwortliche ohne eigene Gruppe sehen kein Foto', async () => {
		lenaMitFoto(true);
		demo.ichId = 'p-theresa';
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await expect.element(kachel('Lena')).toBeVisible();
		expect(lenasFoto()).toBeNull();
	});
});

describe('Anwesenheit: Gruppenstunden und Arbeitsjahr', () => {
	/*
	 * Fester Stichtag 4.12.2026: Füchse-Stunden seit 1. Sept. bis heute, mit
	 * Eintrag nur 23.10. (7 da) und 20.11. (8 da), 9 Kinder.
	 */
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2026-12-04T10:00'));
	});
	afterEach(() => vi.useRealTimers());

	it('Zahlen nennen ihren Bezug; nur Stunden mit Eintrag zählen', async () => {
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		const jahr = page.getByRole('region', { name: 'Arbeitsjahr 2026/27' });
		await expect.element(jahr.getByText('83 %')).toBeVisible();
		await expect
			.element(jahr.getByText('Ø 8 von 9 da · 2 Gruppenstunden seit 1. Sept.'))
			.toBeVisible();
	});

	it('abgesagte Stunden zählen nicht und stehen nicht zur Wahl', async () => {
		demo.abgesagt.push('f-1023');
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		const jahr = page.getByRole('region', { name: 'Arbeitsjahr 2026/27' });
		await expect
			.element(jahr.getByText('Ø 8 von 9 da · 1 Gruppenstunde seit 1. Sept.'))
			.toBeVisible();
		await expect.element(jahr.getByText(/fiel aus/).first()).toBeInTheDocument();
		expect(page.getByRole('radio', { name: /23\. Okt/ }).elements()).toHaveLength(0);
	});

	it('die jüngste offene Stunde ist vorgewählt, ältere über das Auswahlfeld', async () => {
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await expect.element(page.getByRole('radio', { name: /4\. Dez.* offen/ })).toBeChecked();
		const aeltere = page.getByRole('combobox', { name: 'Ältere Gruppenstunde' });
		await waehle(aeltere, /23\. Okt/);
		await expect.element(page.getByText('7 von 9 da')).toBeVisible();
	});

	it('wer drei erfasste Stunden in Folge fehlt, steht im freundlichen Hinweis', async () => {
		const alle = demo.kinder.filter((k) => k.gruppen.includes('fuechse')).map((k) => k.id);
		demo.anwesenheit['f-1127'] = alle.filter((id) => id !== 'k-anna-k');
		demo.anwesenheit['f-1204'] = alle.filter((id) => id !== 'k-anna-k');
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await expect.element(page.getByRole('link', { name: /Stammblatt von Anna K/ })).toBeVisible();
		expect(page.getByRole('link', { name: /Stammblatt von/ }).elements()).toHaveLength(1);
	});

	it('viele „länger nicht da“: drei sichtbar, aufgeklappt in Seiten zu zehn', async () => {
		auffuellen(10);
		const alle = demo.kinder.filter((k) => k.gruppen.includes('fuechse')).map((k) => k.id);
		// Erfasst, aber jeweils nur Lena da: alle anderen fehlen 4× in Folge.
		for (const id of ['f-1023', 'f-1120', 'f-1127', 'f-1204']) demo.anwesenheit[id] = ['k-lena'];
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		const links = () => page.getByRole('link', { name: /Stammblatt von/ }).elements();
		await expect.element(knopf(`Alle ${alle.length - 1} anzeigen`)).toBeVisible();
		expect(links()).toHaveLength(3);
		await knopf(`Alle ${alle.length - 1} anzeigen`).click();
		expect(links()).toHaveLength(10);
		await expect.element(page.getByText(`1–10 von ${alle.length - 1}`)).toBeVisible();
		await knopf('Nächste Seite').click();
		expect(links()).toHaveLength(alle.length - 11);
		await knopf('Weniger anzeigen').click();
		expect(links()).toHaveLength(3);
	});
});

/* Designs (User 6.12.): Garderobe und Lagerfeuer, Abhaken bleibt gleich. */
describe('Anwesenheit: Designs', () => {
	afterEach(() => designsZuruecksetzen());

	it('Garderobe: Schilder an Haken, Tippen hakt ab', async () => {
		designSetzen('anwesenheit', 'garderobe');
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await expect.element(kachel('Lena')).toBeVisible();
		expect(document.querySelector('.garderobe .schilder')).not.toBeNull();
		expect(document.querySelector('.teppich')).toBeNull();
		await kachel('Lena').click();
		await expect.element(kachel('Lena')).toHaveAttribute('aria-pressed', 'true');
		await expect.element(page.getByText('1 von 9 da')).toBeVisible();
	});

	it('Garderobe auch bei großen Gruppen, mit Suche und höchstens 60 Schildern', async () => {
		designSetzen('anwesenheit', 'garderobe');
		auffuellen(100);
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await expect.element(page.getByRole('searchbox')).toBeVisible();
		expect(document.querySelectorAll('.schilder > li').length).toBeLessThanOrEqual(60);
	});

	it('Lagerfeuer: Kreis bei Nacht mit Feuer, darüber 18 Kinder Reihen', async () => {
		designSetzen('anwesenheit', 'feuer');
		render(Anwesenheit, { quelle: demoQuelle({ gruppe: fuechse() }) });
		await expect.element(kachel('Lena')).toBeVisible();
		expect(document.querySelector('.teppich.feuer .flamme')).not.toBeNull();
		expect(kacheln()).toBe(9);
	});
});
