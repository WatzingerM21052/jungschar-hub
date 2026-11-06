import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { papierHochladen } from '#lib/demo/papierAktionen.svelte.ts';
import {
	codeEinloesen,
	demo,
	demoZuruecksetzen,
	einladungErneuern
} from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Stammblatt der Familie (Paket 4) nach Rechten (Spez. §4.3). Sophie (15)
 * gehört zur Familie Mayr, nicht zum Testkonto Berger: Darum prüft dieser
 * Komponententest statt eines E2E-Tests, was die Eltern bei „Nur
 * Zustimmungen“ sehen. Am PC, damit alle Abschnitte offen im Dokument stehen.
 */
const sophie = () => demo.kinder.find((k) => k.id === 'k-sophie')!;
const ueberschriften = () =>
	[...document.querySelectorAll('h2, summary .titel')].map((e) => e.textContent?.trim());

describe('Mein Kind: Sophie (15) mit eigenem Konto', () => {
	beforeEach(async () => {
		demoZuruecksetzen();
		await page.viewport(1440, 900);
	});
	afterEach(() => page.viewport(414, 896));

	it('Eltern bei „Nur Zustimmungen“: nur der Hinweis, Erlaubnisse und Einwilligungen', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-mayr';
		sophie().sichtbarFuerEltern = 'zustimmungen';

		await render(Seite, { data: { kindId: 'k-sophie' } } as never);

		await expect
			.element(page.getByText(/Sophie hat entschieden, dass ihr nur Zustimmungen seht./))
			.toBeVisible();
		const titel = ueberschriften();
		expect(titel).toContain('Erlaubnisse');
		expect(titel).toContain('Einwilligungen und Rechte');
		for (const fehlt of ['Stammdaten', 'Notfallkarte', 'Abholung', 'Hinweis für die Leitung'])
			expect(titel).not.toContain(fehlt);
		expect(document.getElementById('notfall')).toBeNull();
		expect(document.body.textContent).not.toContain('Claudia Mayr');
		// Erlaubnisse und die Einwilligungen der Eltern bleiben bei den Eltern.
		await expect
			.element(page.getByRole('button', { name: 'Erlaubnisse bearbeiten' }))
			.toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Gesundheitsdaten widerrufen' }))
			.toBeVisible();
	});

	it('Eltern bei „Alles“: das ganze Stammblatt', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-mayr';

		await render(Seite, { data: { kindId: 'k-sophie' } } as never);

		const titel = ueberschriften();
		for (const da of ['Stammdaten', 'Erlaubnisse', 'Notfallkarte', 'Einwilligungen und Rechte'])
			expect(titel).toContain(da);
		expect(document.body.textContent).not.toContain('nur Zustimmungen seht');
		await expect.element(page.getByText('Claudia Mayr (Mama)')).toBeVisible();
	});

	it('Sophie selbst: „Was sehen deine Eltern?“, Erlaubnisse nur lesen, eigene Foto-Zustimmung', async () => {
		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';

		await render(Seite, { data: { kindId: 'k-sophie' } } as never);

		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Meine Daten');
		await expect
			.element(page.getByRole('radiogroup', { name: 'Was sehen deine Eltern?' }))
			.toBeVisible();
		expect(document.body.textContent).toContain('Die Erlaubnisse geben deine Eltern.');
		expect(document.querySelector('button[aria-label="Erlaubnisse bearbeiten"]')).toBeNull();
		expect(document.querySelector('button[aria-label="Gesundheitsdaten widerrufen"]')).toBeNull();
		// Design-Runde D2: die eigene Foto-Seite über den Dialog „Fotos“.
		await expect.element(page.getByRole('button', { name: 'Fotos ändern' })).toBeVisible();

		await page.getByRole('radio', { name: 'Nur Zustimmungen' }).click();
		expect(sophie().sichtbarFuerEltern).toBe('zustimmungen');
	});

	it('Fremdes Kind: „gehört nicht zu deinem Konto“', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';

		await render(Seite, { data: { kindId: 'k-sophie' } } as never);

		await expect.element(page.getByText('Dieses Kind gehört nicht zu deinem Konto.')).toBeVisible();
	});
});

describe('Mein Kind: Elias (19) ohne Elternkonto, erstes Ausfüllen', () => {
	beforeEach(async () => {
		demoZuruecksetzen();
		await page.viewport(1440, 900);
	});
	afterEach(() => page.viewport(414, 896));

	/**
	 * Follow-up D (Task 3 Review): entscheidet ein Mitglied ab 18 allein, gilt
	 * die eigene Seite, nicht die der Eltern. Design-Runde D2, Review I-3
	 * (Entscheidung des Projektinitiators): Beim ersten Ausfüllen gibt es keinen
	 * eigenen Foto-Schalter mehr, die Zeile „Fotos“ öffnet denselben Dialog.
	 */
	it('erstes Ausfüllen: kein Foto-Schalter, „Fotos · Ändern“ öffnet den Dialog für die eigene Seite', async () => {
		demo.rolle = 'jugend';
		demo.kontoId = 'k-elias';
		const elias = demo.kinder.find((k) => k.id === 'k-elias')!;
		elias.einwilligung = {};

		await render(Seite, { data: { kindId: 'k-elias' } } as never);

		const karte = page.getByRole('region', { name: 'Kurz zum Datenschutz' });
		await expect.element(karte.getByText('Keine Fotos', { exact: true })).toBeVisible();
		expect(karte.getByRole('switch', { name: /^Fotos/ }).elements()).toHaveLength(0);

		await karte.getByRole('button', { name: 'Fotos ändern' }).click();
		const dialog = page.getByRole('dialog', { name: 'Fotos von dir' });
		await dialog.getByRole('switch', { name: /^Darf bei Aktionen/ }).click();
		await dialog.getByRole('switch', { name: /^Fotos in der Galerie für Familien/ }).click();
		await dialog.getByRole('button', { name: 'Übernehmen' }).click();
		await expect.element(karte.getByText('Galerie', { exact: true })).toBeVisible();

		expect(elias.einwilligung.fotoSeiten?.eltern).toBeUndefined();
		expect(Object.keys(elias.einwilligung.fotoSeiten?.selbst?.punkte ?? {})).toEqual(['F1', 'F2']);
	});

	/** Re-Review D2: zu jedem Zeitpunkt genau eine Foto-Zeile mit „Ändern“, auf der ganzen Seite. */
	it.each([
		[1440, 900],
		[390, 844]
	])(
		'erstes Ausfüllen bei %i px: genau ein „Fotos ändern“, danach eins im Stammblatt',
		async (b, h) => {
			await page.viewport(b, h);
			demo.rolle = 'jugend';
			demo.kontoId = 'k-elias';
			const elias = demo.kinder.find((k) => k.id === 'k-elias')!;
			elias.einwilligung = {};

			await render(Seite, { data: { kindId: 'k-elias' } } as never);
			const knoepfe = page.getByRole('button', { name: 'Fotos ändern' });
			await expect.element(knoepfe.first()).toBeVisible();
			expect(knoepfe.elements()).toHaveLength(1);
			expect(document.querySelectorAll('[aria-label="Fotos ändern"]')).toHaveLength(1);

			await page.getByRole('switch', { name: /^Datenschutzinfo gelesen/ }).click();
			await page.getByRole('button', { name: 'Bestätigen' }).click();
			await expect
				.element(page.getByRole('region', { name: 'Kurz zum Datenschutz' }))
				.not.toBeInTheDocument();
			// Am Handy ist der Abschnitt zugeklappt: dann steht die Zeile (noch) nicht im Dokument.
			expect(document.querySelectorAll('[aria-label="Fotos ändern"]').length).toBeLessThanOrEqual(
				1
			);
			if (b >= 960)
				expect(document.querySelectorAll('[aria-label="Fotos ändern"]')).toHaveLength(1);
		}
	);
});

/*
 * Löschanfrage der Familie Eder für Max (Paket 5a Task 5, Spez. §5): Solange
 * sie offen ist, gibt es das Angebot, den Abenteuer-Pass zu sichern. Lehnen
 * die Verantwortlichen ab, sehen die Eltern Datum und Begründung.
 */
describe('Mein Kind: Max (Familie Eder), Löschanfrage', () => {
	const max = () => demo.kinder.find((k) => k.id === 'k-max')!;

	beforeEach(async () => {
		demoZuruecksetzen();
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-eder';
		await page.viewport(1440, 900);
	});
	afterEach(() => page.viewport(414, 896));

	it('offene Anfrage: „Abenteuer-Pass vorher sichern“ führt zum Pass', async () => {
		await render(Seite, { data: { kindId: 'k-max' } } as never);

		await expect.element(page.getByText(/Löschung beantragt am 10\.09\.2026/)).toBeVisible();
		const link = page.getByRole('link', { name: 'Abenteuer-Pass vorher sichern' });
		await expect.element(link).toBeVisible();
		expect(link.element().getAttribute('href')).toMatch(/\/mehr\/pass$/);
		expect(document.body.textContent).not.toContain('wurde nicht umgesetzt');
	});

	it('abgelehnt: Datum des Antrags und Begründung, kein Pass-Link mehr', async () => {
		demo.loeschanfragen = [];
		max().loeschAblehnung = {
			am: '2026-10-22',
			vonName: 'Theresa',
			begruendung: 'Max ist für das Lager angemeldet.',
			antragVom: '2026-09-10'
		};

		await render(Seite, { data: { kindId: 'k-max' } } as never);

		await expect
			.element(
				page.getByText(
					'Eure Löschanfrage vom 10.09.2026 wurde nicht umgesetzt. Begründung: Max ist für das Lager angemeldet. Bei Fragen meldet euch bei der Jungschar-Leitung. Ihr könnt euch auch bei der Datenschutzbehörde beschweren oder gerichtlich dagegen vorgehen.'
				)
			)
			.toBeVisible();
		expect(
			page.getByRole('link', { name: 'Abenteuer-Pass vorher sichern' }).elements()
		).toHaveLength(0);
		await expect.element(page.getByRole('button', { name: 'Löschung beantragen' })).toBeVisible();
	});
});

/*
 * Paket 5b Task 5 (Zustandskette Z1): Hat die Leitung eine Papier-Erklärung
 * hochgeladen und kommt danach ein Elternteil dazu, sehen die Eltern
 * „✓ Papier, {Datum}“. Widerrufen geht wie bisher und löst die Papier-Quelle ab.
 */
describe('Mein Kind: Zustimmung aus Papier', () => {
	const noah = () => demo.kinder.find((k) => k.id === 'k-noah')!;
	const datei = { name: 'erklaerung.pdf', typ: 'application/pdf', groesse: 1000 };

	beforeEach(async () => {
		demoZuruecksetzen();
		await page.viewport(1440, 900);
		demo.rolle = 'leitung';
		demo.ichId = 'p-sarah';
		expect(
			papierHochladen('k-noah', 'gesundheit', '2026-09-20', datei, '2026-10-01')
		).not.toBeNull();
		// Danach löst ein Elternteil eine echte Einladung ein (wie in Z1), ohne
		// den Zustand von Hand nachzustellen (Gesamt-Review F4).
		const code = einladungErneuern('k-noah', '2026-10-01')!;
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		expect(codeEinloesen(code, '2026-10-01')).toEqual({ art: 'einladung', kindId: 'k-noah' });
		expect(noah().eltern).toEqual(['k-familie-berger']);
		expect(noah().ohneElternKonto).toBeUndefined();
	});
	afterEach(() => page.viewport(414, 896));

	it('Eltern sehen „✓ Papier, {Datum}“ und können widerrufen', async () => {
		await render(Seite, { data: { kindId: 'k-noah' } } as never);
		await expect.element(page.getByText('Papier, 20.09.2026', { exact: true })).toBeVisible();

		await page.getByRole('button', { name: 'Gesundheitsdaten widerrufen' }).click();
		await page
			.getByRole('dialog', { name: 'Gesundheitsdaten widerrufen?' })
			.getByRole('button', { name: 'Widerrufen' })
			.click();
		await expect
			.element(page.getByText('Papier, 20.09.2026', { exact: true }))
			.not.toBeInTheDocument();
		expect(noah().einwilligung.papier?.gesundheit).toBeUndefined();
	});
});

/* Paket 5d: „Eltern informiert halten“ gibt es nur für volljährige Mitglieder selbst. */
describe('„Meine Daten“: Abschnitt nur für volljährige Mitglieder selbst', () => {
	beforeEach(async () => {
		demoZuruecksetzen();
		await page.viewport(1440, 900);
	});
	afterEach(() => page.viewport(414, 896));

	it('Elias sieht „Eltern informiert halten“', async () => {
		demo.rolle = 'jugend';
		demo.kontoId = 'k-elias';
		await render(Seite, { data: { kindId: 'k-elias' } } as never);
		await expect
			.element(page.getByRole('heading', { name: 'Eltern informiert halten' }))
			.toBeVisible();
	});

	it('Sophie (15) mit eigenem Konto sieht ihn nicht', async () => {
		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';
		await render(Seite, { data: { kindId: 'k-sophie' } } as never);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Meine Daten');
		expect(document.body.textContent).not.toContain('Eltern informiert halten');
	});

	it('M1: ein Konto mit Kontoart "jugend" sieht ihn nicht, auch wenn das Kind testweise volljährig ist', async () => {
		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';
		sophie().geburtsdatum = '2000-01-01'; // testweise volljährig, Kontoart bleibt 'jugend'
		await render(Seite, { data: { kindId: 'k-sophie' } } as never);
		expect(document.body.textContent).not.toContain('Eltern informiert halten');
	});

	it('gekoppelte Familie Pichler kommt nicht auf die volle Seite von Elias', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-pichler';
		await render(Seite, { data: { kindId: 'k-elias' } } as never);
		await expect.element(page.getByText('Dieses Kind gehört nicht zu deinem Konto.')).toBeVisible();
	});
});
