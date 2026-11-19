import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import type { ExtraSicht, ProbeSicht } from '#lib/demo/minisExtras.svelte.ts';
import type { ExtraDienst } from '#lib/minis/extras.ts';
import ExtraKarte from './ExtraKarte.svelte';
import ProbenTeil from './ProbenTeil.svelte';

/*
 * Bausteine der Familienansicht für Extra-Dienste und Proben (Rework P9f2a,
 * Spez. §2). Die Daten kommen als Props, die Rechte prüft die Seite.
 */
const sicht = (mehr: Partial<ExtraDienst> = {}): ExtraSicht => ({
	termin: {
		id: 't1',
		start: '2030-05-04T14:00',
		titel: 'Begräbnis',
		ort: 'Pfarrkirche',
		gruppe: 'minis',
		extra: true
	},
	extra: {
		terminId: 't1',
		art: 'begraebnis',
		gesucht: 2,
		notiz: 'Bitte 13:45 in der Sakristei.',
		meldungen: [],
		...mehr
	},
	abgesagt: false
});
const namen: Record<string, string> = { 'k-elias': 'Elias', 'k-lena': 'Lena' };
const name = (id: string) => namen[id] ?? 'Unbekannt';
const glocke = () => document.querySelector('img[src*="altarglocke"]');

describe('ExtraKarte (P9f2a §2.1)', () => {
	it('zeigt Titel, Zeit, Ort, Stand mit Wort, Notiz, Altarglocke und „Ich kann“', async () => {
		const onmelden = vi.fn();
		await render(ExtraKarte, {
			sicht: sicht(),
			minis: ['k-elias'],
			name,
			darf: () => true,
			onmelden,
			onzurueckziehen: vi.fn()
		});
		await expect.element(page.getByRole('heading', { name: 'Begräbnis' })).toBeVisible();
		await expect.element(page.getByText('14:00 · Pfarrkirche')).toBeVisible();
		await expect.element(page.getByText('noch 2 von 2 gesucht')).toBeVisible();
		await expect.element(page.getByText('Bitte 13:45 in der Sakristei.')).toBeVisible();
		expect(glocke()).not.toBeNull();
		// Ein Kind: ein gefüllter Knopf (Designbild §2).
		const knopf = page.getByRole('button', { name: /^Ich kann/ });
		expect(knopf.element().classList.contains('haupt')).toBe(true);
		await knopf.click();
		expect(onmelden).toHaveBeenCalledWith('k-elias');
	});

	it('gemeldet: wartet auf Bestätigung + Zurückziehen; bestätigt: Du bist dabei, kein Bild', async () => {
		const onzurueckziehen = vi.fn();
		const r = await render(ExtraKarte, {
			sicht: sicht({ meldungen: [{ miniId: 'k-elias', bestaetigt: false }] }),
			minis: ['k-elias'],
			name,
			darf: () => false,
			onmelden: vi.fn(),
			onzurueckziehen
		});
		await expect.element(page.getByText('wartet auf Bestätigung')).toBeVisible();
		expect(page.getByRole('button', { name: /^Ich kann/ }).elements()).toHaveLength(0);
		await page.getByRole('button', { name: /^Zurückziehen/ }).click();
		expect(onzurueckziehen).toHaveBeenCalledWith('k-elias');

		await r.rerender({ sicht: sicht({ meldungen: [{ miniId: 'k-elias', bestaetigt: true }] }) });
		await expect.element(page.getByText('Du bist dabei')).toBeVisible();
		expect(page.getByRole('button', { name: /^Zurückziehen/ }).elements()).toHaveLength(0);
		expect(glocke()).toBeNull();
	});

	it('besetzt: Marke „besetzt“, kein Bild', async () => {
		await render(ExtraKarte, {
			sicht: sicht({
				gesucht: 1,
				meldungen: [{ miniId: 'k-elias', bestaetigt: true }]
			}),
			minis: ['k-elias'],
			name,
			darf: () => false,
			onmelden: vi.fn(),
			onzurueckziehen: vi.fn()
		});
		await expect.element(page.getByText('besetzt', { exact: true })).toBeVisible();
		expect(glocke()).toBeNull();
	});

	it('mehrere eigene Minis: je Kind ein Knopf „Ich kann: Elias“, alle als Umriss', async () => {
		const onmelden = vi.fn();
		const r = await render(ExtraKarte, {
			sicht: sicht(),
			minis: ['k-elias', 'k-lena'],
			name,
			darf: () => true,
			onmelden,
			onzurueckziehen: vi.fn()
		});
		const knopf = page.getByRole('button', { name: /^Ich kann: Elias/ });
		await expect.element(knopf).toBeVisible();
		await expect.element(page.getByRole('button', { name: /^Ich kann: Lena/ })).toBeVisible();
		expect(document.querySelectorAll('.haupt')).toHaveLength(0);
		await knopf.click();
		expect(onmelden).toHaveBeenCalledWith('k-elias');

		// Lena ist schon dabei: nur noch ein Knopf, dieser wieder gefüllt.
		await r.rerender({ sicht: sicht({ meldungen: [{ miniId: 'k-lena', bestaetigt: true }] }) });
		await expect.element(page.getByText('Lena ist dabei')).toBeVisible();
		expect(knopf.element().classList.contains('haupt')).toBe(true);
	});

	it('verhindert: „Elias kann an dem Tag nicht“ statt Knopf', async () => {
		await render(ExtraKarte, {
			sicht: sicht(),
			minis: ['k-elias'],
			name,
			darf: () => false,
			verhindert: () => true,
			onmelden: vi.fn(),
			onzurueckziehen: vi.fn()
		});
		await expect.element(page.getByText('Elias kann an dem Tag nicht')).toBeVisible();
		expect(page.getByRole('button').elements()).toHaveLength(0);
	});

	it('besetzt: nicht gemeldetes, nicht verhindertes Kind ohne Zeile; gemeldet → „Schon besetzt“ + Zurückziehen', async () => {
		const onzurueckziehen = vi.fn();
		const r = await render(ExtraKarte, {
			sicht: sicht({ gesucht: 1, meldungen: [{ miniId: 'k-elias', bestaetigt: true }] }),
			minis: ['k-elias', 'k-lena'],
			name,
			darf: () => false,
			verhindert: () => false,
			onmelden: vi.fn(),
			onzurueckziehen
		});
		await expect.element(page.getByText('Elias ist dabei')).toBeVisible();
		expect(document.body.textContent).not.toContain('Lena');

		// Lena ist gemeldet, der Dienst inzwischen durch andere besetzt (Review M8).
		await r.rerender({
			sicht: sicht({
				gesucht: 1,
				meldungen: [
					{ miniId: 'k-marie', bestaetigt: true },
					{ miniId: 'k-lena', bestaetigt: false }
				]
			})
		});
		await expect.element(page.getByText('Schon besetzt')).toBeVisible();
		expect(page.getByText('wartet auf Bestätigung').elements()).toHaveLength(0);
		await page.getByRole('button', { name: /^Zurückziehen: Meldung von Lena/ }).click();
		expect(onzurueckziehen).toHaveBeenCalledWith('k-lena');
		expect(document.body.textContent).not.toContain('Elias kann');
	});

	it('Eltern (fuerKind): auch bei einem Kind mit Namen (W2)', async () => {
		const r = await render(ExtraKarte, {
			sicht: sicht(),
			minis: ['k-elias'],
			name,
			darf: () => true,
			fuerKind: true,
			onmelden: vi.fn(),
			onzurueckziehen: vi.fn()
		});
		await expect.element(page.getByRole('button', { name: /^Ich kann: Elias/ })).toBeVisible();
		await r.rerender({ sicht: sicht({ meldungen: [{ miniId: 'k-elias', bestaetigt: true }] }) });
		await expect.element(page.getByText('Elias ist dabei')).toBeVisible();
	});

	it('Anhang ohne Datei im Tab: „Anhang nicht mehr verfügbar“ statt Link', async () => {
		await render(ExtraKarte, {
			sicht: sicht({ anhang: { name: 'parte.pdf', typ: 'application/pdf', groesse: 1000 } }),
			minis: ['k-elias'],
			name,
			darf: () => true,
			onmelden: vi.fn(),
			onzurueckziehen: vi.fn()
		});
		await expect.element(page.getByText('Anhang nicht mehr verfügbar')).toBeVisible();
		expect(page.getByRole('link').elements()).toHaveLength(0);
	});
});

describe('ProbenTeil (P9f2a §2.2)', () => {
	const probe = (mehr: Partial<ProbeSicht> = {}): ProbeSicht => ({
		termin: {
			id: 'p1',
			start: '2030-05-04T10:00',
			titel: 'Minis-Probe',
			ort: 'Pfarrkirche',
			gruppe: 'minis',
			probe: 'probe'
		},
		art: 'probe',
		abgesagt: false,
		...mehr
	});
	const gedrueckt = (name: string) =>
		page.getByRole('button', { name, exact: true }).element().getAttribute('aria-pressed');

	it('Etikett, je Kind Kommt/Kommt nicht mit aria-pressed, „Bitte antworten“ ohne Antwort', async () => {
		const onantwort = vi.fn();
		await render(ProbenTeil, {
			proben: [probe()],
			minis: ['k-elias'],
			name: () => 'Elias',
			antwort: () => undefined,
			onantwort
		});
		await expect
			.element(page.getByRole('heading', { name: 'Proben & Mini-Stunden' }))
			.toBeVisible();
		await expect.element(page.getByText('Minis-Probe')).toBeVisible();
		await expect.element(page.getByText('10:00 · Pfarrkirche')).toBeVisible();
		await expect.element(page.getByText('Probe', { exact: true })).toBeVisible();
		await expect.element(page.getByText('Bitte antworten')).toBeVisible();
		await expect
			.element(page.getByRole('group', { name: 'Elias: kommt zur Probe?' }))
			.toBeVisible();
		expect(gedrueckt('Kommt')).toBe('false');
		expect(gedrueckt('Kommt nicht')).toBe('false');
		await page.getByRole('button', { name: 'Kommt', exact: true }).click();
		expect(onantwort).toHaveBeenCalledWith('p1', 'k-elias', true);
	});

	it('mit Antwort: gedrückter Knopf, kein „Bitte antworten“; abgesagt: Marke „abgesagt“, keine Knöpfe', async () => {
		const onantwort = vi.fn();
		const r = await render(ProbenTeil, {
			proben: [probe()],
			minis: ['k-elias'],
			name: () => 'Elias',
			antwort: () => false,
			onantwort
		});
		await expect.element(page.getByRole('button', { name: 'Kommt nicht' })).toBeVisible();
		expect(gedrueckt('Kommt nicht')).toBe('true');
		expect(gedrueckt('Kommt')).toBe('false');
		expect(page.getByText('Bitte antworten').elements()).toHaveLength(0);
		// Die gewählte Antwort noch einmal tippen ändert nichts.
		await page.getByRole('button', { name: 'Kommt nicht' }).click();
		expect(onantwort).not.toHaveBeenCalled();

		await r.rerender({ proben: [probe({ abgesagt: true })] });
		await expect.element(page.getByText('abgesagt', { exact: true })).toBeVisible();
		expect(page.getByRole('button').elements()).toHaveLength(0);
	});

	it('mehrere Kinder: je Kind eine Gruppe mit Namen, Mini-Stunde mit eigenem Wort', async () => {
		const namen: Record<string, string> = { 'k-elias': 'Elias', 'k-lena': 'Lena' };
		await render(ProbenTeil, {
			proben: [probe({ art: 'ministunde' })],
			minis: ['k-elias', 'k-lena'],
			name: (id: string) => namen[id],
			antwort: (_t: string, id: string) => (id === 'k-elias' ? true : undefined),
			onantwort: vi.fn()
		});
		await expect
			.element(page.getByRole('group', { name: 'Elias: kommt zur Mini-Stunde?' }))
			.toBeVisible();
		await expect
			.element(page.getByRole('group', { name: 'Lena: kommt zur Mini-Stunde?' }))
			.toBeVisible();
		await expect.element(page.getByText('Mini-Stunde', { exact: true })).toBeVisible();
		expect(page.getByText('Bitte antworten').elements()).toHaveLength(1);
	});

	it('ohne Proben: nichts', async () => {
		await render(ProbenTeil, {
			proben: [],
			minis: ['k-elias'],
			name: () => 'Elias',
			antwort: () => undefined,
			onantwort: vi.fn()
		});
		expect(document.querySelector('section')).toBeNull();
	});
});
