import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import type { ExtraSicht } from '#lib/demo/minisExtras.svelte.ts';
import type { ExtraDienst } from '#lib/minis/extras.ts';
import ExtraKarte from './ExtraKarte.svelte';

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
			onmelden: vi.fn(),
			onzurueckziehen: vi.fn()
		});
		await expect.element(page.getByText('Elias kann an dem Tag nicht')).toBeVisible();
		expect(page.getByRole('button').elements()).toHaveLength(0);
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
