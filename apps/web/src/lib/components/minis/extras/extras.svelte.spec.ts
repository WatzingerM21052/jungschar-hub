import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '#lib/design/tokens.css';
import { jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
import type {
	ExtraEingabe,
	ExtraSicht,
	ProbeEingabe,
	ProbeSicht
} from '#lib/demo/minisExtras.svelte.ts';
import { tagPlus } from '#lib/minis/dienstwochen.ts';
import type { DemnaechstEintrag, DemnaechstGruppe } from '#lib/minis/demnaechst.ts';
import type { ExtraDienst } from '#lib/minis/extras.ts';
import Demnaechst from '../Demnaechst.svelte';
import DemnaechstDialog from '../DemnaechstDialog.svelte';
import ExtraDialog from './ExtraDialog.svelte';
import ExtraKarte from './ExtraKarte.svelte';
import ProbeDialog from './ProbeDialog.svelte';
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
const klasseVon = (text: string) =>
	page.getByText(text, { exact: true }).element().closest('.status')?.classList;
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
		// Grau wie bei der Leitung (Gesamt-Review M3).
		expect(klasseVon('Schon besetzt')?.contains('alle')).toBe(true);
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

	it('abgesagt: Marke „abgesagt“, keine Knöpfe, kein Bild, kein Anhang (Gesamt-Review I1)', async () => {
		await render(ExtraKarte, {
			sicht: {
				...sicht({
					meldungen: [{ miniId: 'k-elias', bestaetigt: false }],
					anhang: { name: 'parte.pdf', typ: 'application/pdf', groesse: 1000 }
				}),
				abgesagt: true
			},
			minis: ['k-elias', 'k-lena'],
			name,
			darf: () => true,
			onmelden: vi.fn(),
			onzurueckziehen: vi.fn()
		});
		await expect.element(page.getByText('abgesagt', { exact: true })).toBeVisible();
		expect(klasseVon('abgesagt')?.contains('abgesagt')).toBe(true);
		expect(page.getByRole('button').elements()).toHaveLength(0);
		expect(page.getByRole('link').elements()).toHaveLength(0);
		expect(glocke()).toBeNull();
		expect(document.body.textContent).not.toContain('gesucht');
		expect(document.body.textContent).not.toContain('Anhang');
	});

	it('abgelehnt (Nachtrag F5): ruhige Marke „Diesmal nicht nötig, danke!“, kein Knopf', async () => {
		const r = await render(ExtraKarte, {
			sicht: sicht({ meldungen: [{ miniId: 'k-elias', bestaetigt: false, abgelehnt: true }] }),
			minis: ['k-elias'],
			name,
			darf: () => false,
			onmelden: vi.fn(),
			onzurueckziehen: vi.fn()
		});
		await expect.element(page.getByText('Diesmal nicht nötig, danke!')).toBeVisible();
		// Kein Fehler-Rot: grau wie „Schon besetzt“.
		expect(klasseVon('Diesmal nicht nötig, danke!')?.contains('alle')).toBe(true);
		expect(page.getByRole('button').elements()).toHaveLength(0);
		expect(document.body.textContent).not.toContain('wartet auf Bestätigung');

		// Mehrere eigene Kinder: mit Namen, das andere Kind kann sich melden.
		await r.rerender({ minis: ['k-elias', 'k-lena'], darf: (id: string) => id === 'k-lena' });
		await expect.element(page.getByText('Elias: diesmal nicht nötig, danke!')).toBeVisible();
		await expect.element(page.getByRole('button', { name: /^Ich kann: Lena/ })).toBeVisible();
	});

	it('besetzt (Nachtrag F5): einmal „Alle Plätze sind vergeben …“ statt Knöpfen, kein Bild', async () => {
		const satz = 'Alle Plätze sind vergeben – wer mag, darf trotzdem gern dabei sein.';
		const voll = sicht({
			gesucht: 1,
			meldungen: [{ miniId: 'k-marie', bestaetigt: true }]
		});
		const r = await render(ExtraKarte, {
			sicht: voll,
			minis: ['k-elias', 'k-lena'],
			name,
			darf: () => false,
			onmelden: vi.fn(),
			onzurueckziehen: vi.fn()
		});
		// Einmal, nicht je Kind.
		expect(page.getByText(satz).elements()).toHaveLength(1);
		expect(page.getByText(satz).element().classList.contains('leise')).toBe(true);
		expect(page.getByRole('button').elements()).toHaveLength(0);
		expect(glocke()).toBeNull();

		// Alle eigenen Kinder sind schon dabei: kein Satz.
		await r.rerender({
			sicht: sicht({
				gesucht: 2,
				meldungen: [
					{ miniId: 'k-elias', bestaetigt: true },
					{ miniId: 'k-lena', bestaetigt: true }
				]
			})
		});
		expect(page.getByText(satz).elements()).toHaveLength(0);

		// Verhindert: „kann an dem Tag nicht“ statt „darf trotzdem dabei sein“.
		await r.rerender({ sicht: voll, minis: ['k-elias'], verhindert: () => true });
		await expect.element(page.getByText('Elias kann an dem Tag nicht')).toBeVisible();
		expect(page.getByText(satz).elements()).toHaveLength(0);

		// Noch nicht besetzt: kein Satz.
		await r.rerender({ sicht: sicht(), verhindert: () => false, darf: () => true });
		expect(page.getByText(satz).elements()).toHaveLength(0);
	});

	it('eingeteilt (Nachtrag F7): grüne Marke, „Passt“ gefüllt und „Geht nicht“ als Umriss', async () => {
		const onpasst = vi.fn();
		const ongehtnicht = vi.fn();
		const r = await render(ExtraKarte, {
			sicht: sicht({ meldungen: [{ miniId: 'k-elias', bestaetigt: true, eingeteilt: true }] }),
			minis: ['k-elias'],
			name,
			darf: () => false,
			onmelden: vi.fn(),
			onzurueckziehen: vi.fn(),
			onpasst,
			ongehtnicht
		});
		await expect.element(page.getByText('Eingeteilt von den Minis-Verantwortlichen')).toBeVisible();
		expect(klasseVon('Eingeteilt von den Minis-Verantwortlichen')?.contains('gut')).toBe(true);
		expect(document.body.textContent).not.toContain('Du bist dabei');
		const passt = page.getByRole('button', { name: /^Passt/ });
		expect(passt.element().classList.contains('haupt')).toBe(true);
		const geht = page.getByRole('button', { name: /^Geht nicht/ });
		expect(geht.element().classList.contains('leise')).toBe(true);
		await passt.click();
		expect(onpasst).toHaveBeenCalledWith('k-elias');
		await geht.click();
		expect(ongehtnicht).toHaveBeenCalledWith('k-elias');

		// Mehrere Kinder: mit Namen, der Knopf nennt das Kind.
		await r.rerender({ minis: ['k-elias', 'k-lena'] });
		await expect
			.element(page.getByText('Elias: eingeteilt von den Minis-Verantwortlichen'))
			.toBeVisible();
		await expect.element(page.getByRole('button', { name: /^Passt: Elias/ })).toBeVisible();
	});

	it('Review W2: Solange „Passt“ den Haken zeigt, ist „Geht nicht“ derselben Zeile gesperrt', async () => {
		// Die echte Dauer statt 0 (Testmodus): Der Haken läuft wirklich.
		vi.stubEnv('MODE', 'development');
		const onpasst = vi.fn();
		const ongehtnicht = vi.fn();
		try {
			await render(ExtraKarte, {
				sicht: sicht({ meldungen: [{ miniId: 'k-elias', bestaetigt: true, eingeteilt: true }] }),
				minis: ['k-elias'],
				name,
				darf: () => false,
				darfPassen: () => true,
				onmelden: vi.fn(),
				onzurueckziehen: vi.fn(),
				onpasst,
				ongehtnicht
			});
			const passt = page.getByRole('button', { name: /^Passt/ });
			const geht = page.getByRole('button', { name: /^Geht nicht/ });
			await passt.click();
			expect(passt.element().classList.contains('erfolgt')).toBe(true);
			await expect.element(geht).toHaveAttribute('aria-disabled', 'true');
			(geht.element() as HTMLElement).click();
			expect(ongehtnicht).not.toHaveBeenCalled();
			await expect.poll(() => onpasst.mock.calls.length, { timeout: 2500 }).toBe(1);
			await expect.element(geht).not.toHaveAttribute('aria-disabled');
		} finally {
			vi.unstubAllEnvs();
		}
	});

	it('Review W2: Scheitert die Prüfung, kein Haken, die Seite bekommt den Tipp sofort', async () => {
		vi.stubEnv('MODE', 'development');
		const onpasst = vi.fn();
		try {
			await render(ExtraKarte, {
				sicht: sicht({ meldungen: [{ miniId: 'k-elias', bestaetigt: true, eingeteilt: true }] }),
				minis: ['k-elias'],
				name,
				darf: () => false,
				darfPassen: () => false,
				onmelden: vi.fn(),
				onzurueckziehen: vi.fn(),
				onpasst
			});
			const passt = page.getByRole('button', { name: /^Passt/ });
			await passt.click();
			expect(onpasst).toHaveBeenCalledTimes(1);
			expect(passt.element().classList.contains('erfolgt')).toBe(false);
		} finally {
			vi.unstubAllEnvs();
		}
	});

	it('Review K3: besetzt, ein Kind verhindert, ein anderes frei – der Satz steht für das freie', async () => {
		await render(ExtraKarte, {
			sicht: sicht({ gesucht: 1, meldungen: [{ miniId: 'k-marie', bestaetigt: true }] }),
			minis: ['k-elias', 'k-lena'],
			name,
			darf: () => false,
			verhindert: (id) => id === 'k-elias',
			onmelden: vi.fn(),
			onzurueckziehen: vi.fn()
		});
		await expect.element(page.getByText('Elias kann an dem Tag nicht')).toBeVisible();
		await expect
			.element(
				page.getByText('Alle Plätze sind vergeben – wer mag, darf trotzdem gern dabei sein.')
			)
			.toBeVisible();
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
		// Titel „Minis-Probe“ nennt die Art schon: keine doppelte Marke (Sichtung Brave).
		expect(document.querySelector('.probe .art')).toBeNull();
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
		expect(klasseVon('abgesagt')?.contains('abgesagt')).toBe(true);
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

describe('DemnaechstDialog (P9f2b §0b.2, vorher ExtrasLeitung)', () => {
	const namenL: Record<string, string> = {
		'k-hannah': 'Hannah',
		'k-elias': 'Elias',
		'k-a': 'Anna',
		'k-b': 'Ben',
		'k-c': 'Clara'
	};
	const nameL = (id: string) => namenL[id] ?? `Mini ${id}`;
	const hochzeit: ExtraSicht = {
		termin: {
			id: 'x1',
			start: '2030-05-10T14:00',
			titel: 'Hochzeit',
			ort: 'Pfarrkirche',
			gruppe: 'minis',
			extra: true
		},
		extra: {
			terminId: 'x1',
			art: 'hochzeit',
			gesucht: 2,
			meldungen: [
				{ miniId: 'k-hannah', bestaetigt: true },
				{ miniId: 'k-elias', bestaetigt: false }
			]
		},
		abgesagt: false
	};
	const probe: ProbeSicht = {
		termin: {
			id: 'p1',
			start: '2030-05-12T10:00',
			titel: 'Treffen',
			ort: 'Pfarrsaal',
			gruppe: 'minis',
			probe: 'probe'
		},
		art: 'probe',
		abgesagt: false
	};
	const eintrag = (art: 'extra' | 'probe', mehr: Partial<DemnaechstEintrag> = {}) =>
		({
			art,
			terminId: art === 'extra' ? 'x1' : 'p1',
			id: art === 'extra' ? 'x1' : 'p1',
			start: art === 'extra' ? hochzeit.termin.start : probe.termin.start,
			titel: art === 'extra' ? 'Hochzeit' : 'Treffen',
			icon: art === 'extra' ? 'gem' : 'users',
			stand: '',
			ton: 'gut',
			abgesagt: false,
			...mehr
		}) as DemnaechstEintrag;
	const offen = Array.from({ length: 14 }, (_, i) => `k-o${i}`);
	const stand = () => ({ kommen: ['k-a', 'k-b'], nicht: ['k-c'], offen });
	const props = (mehr = {}) => ({
		offen: true,
		eintrag: eintrag('extra'),
		extra: hochzeit,
		probe,
		name: nameL,
		stand,
		onbearbeiten: vi.fn(),
		onabsagen: vi.fn(),
		onzuruecknehmen: vi.fn(),
		...mehr
	});

	it('Extra-Dienst: Kopf mit Datum und Ort, Stand, Namen; Bearbeiten schließt und ruft', async () => {
		const p = props();
		await render(DemnaechstDialog, p);
		const d = dialogVon('Hochzeit');
		await expect.element(d).toBeVisible();
		expect(d.element().getAttribute('data-groesse')).toBe('mittel');
		await expect.element(d.getByText(/· 14:00 · Pfarrkirche$/)).toBeVisible();
		await expect.element(d.getByText('1 von 2 bestätigt')).toBeVisible();
		// Noch nicht voll: rot wie „gesucht“ (Review M2).
		expect(klasseVon('1 von 2 bestätigt')?.contains('gesucht')).toBe(true);
		await expect.element(d.getByText('Hannah', { exact: true })).toBeVisible();
		await expect.element(d.getByText('Elias', { exact: true })).toBeVisible();
		// Reine Ansicht: kein „Abbrechen“, nur „Fertig“ und das Kreuz.
		expect(d.getByRole('button', { name: 'Abbrechen' }).elements()).toHaveLength(0);
		await d.getByRole('button', { name: 'Bearbeiten' }).click();
		expect(p.onbearbeiten).toHaveBeenCalledWith('x1');
		await expect.element(d).not.toBeInTheDocument();
	});

	it('voll: grüne Marke; abgesagt: Marke „abgesagt“ und nur „Absage zurücknehmen“ (M5)', async () => {
		const voll: ExtraSicht = {
			...hochzeit,
			extra: {
				...hochzeit.extra,
				gesucht: 1,
				meldungen: [{ miniId: 'k-hannah', bestaetigt: true }]
			}
		};
		const r = await render(DemnaechstDialog, props({ extra: voll }));
		await expect.element(page.getByText('1 von 1 bestätigt')).toBeVisible();
		expect(klasseVon('1 von 1 bestätigt')?.contains('gut')).toBe(true);

		const p = props({ extra: { ...voll, abgesagt: true } });
		await r.rerender(p);
		await expect.element(page.getByText('abgesagt', { exact: true })).toBeVisible();
		expect(klasseVon('abgesagt')?.contains('abgesagt')).toBe(true);
		expect(page.getByRole('button', { name: 'Bearbeiten' }).elements()).toHaveLength(0);
		await page.getByRole('button', { name: 'Absage zurücknehmen' }).click();
		expect(p.onzuruecknehmen).toHaveBeenCalledWith('x1');
	});

	it('Probe: Art-Wort im Kopf, „Wer kommt?“ in drei Gruppen, Absagen', async () => {
		const p = props({ eintrag: eintrag('probe') });
		await render(DemnaechstDialog, p);
		const d = dialogVon('Treffen');
		// Art-Wort nur, wenn der Titel es nicht schon enthält (Review M10).
		await expect.element(d.getByText(/^Probe · /)).toBeVisible();
		await expect.element(d.getByText('2 kommen · 1 nicht · 14 offen')).toBeVisible();
		const liste = (n: string) =>
			page.getByRole('group', { name: n, exact: true }).element().textContent;
		expect(liste('Kommen')).toContain('Anna, Ben');
		expect(liste('Kommen nicht')).toContain('Clara');
		expect(liste('Noch offen')).toContain('Mini k-o0, Mini k-o1');
		await d.getByRole('button', { name: 'Absagen' }).click();
		expect(p.onabsagen).toHaveBeenCalledWith('p1');
	});
});

describe('Demnaechst (P9f2b §0b.2)', () => {
	const e = (mehr: Partial<DemnaechstEintrag>) =>
		({
			art: 'extra',
			terminId: 'x1',
			id: 'x1',
			start: '2030-05-10T14:00',
			titel: 'Hochzeit',
			icon: 'gem',
			stand: '0 von 2',
			ton: 'gesucht',
			abgesagt: false,
			...mehr
		}) as DemnaechstEintrag;
	const gruppen: DemnaechstGruppe[] = [
		{
			beginn: '2030-05-05',
			titel: 'Woche 5.–11. Mai · Team 2',
			eintraege: [
				e({
					art: 'gottesdienst',
					wocheId: 'w1',
					id: 'g1',
					titel: 'Sonntagsmesse',
					icon: 'church',
					stand: '6 Minis',
					ton: 'gut',
					start: '2030-05-05T09:30'
				} as Partial<DemnaechstEintrag>),
				e({})
			]
		}
	];
	const props = (mehr = {}) => ({
		gruppen,
		onoeffnen: vi.fn(),
		oneintragen: vi.fn(),
		onansetzen: vi.fn(),
		onganzerPlan: vi.fn(),
		...mehr
	});

	it('Gruppen als h3, Zeilen als Knöpfe mit Titel · Uhrzeit, Stand; Klick öffnet', async () => {
		const p = props();
		await render(Demnaechst, p);
		const teil = page.getByRole('region', { name: 'Demnächst' });
		await expect
			.element(teil.getByRole('heading', { level: 3, name: 'Woche 5.–11. Mai · Team 2' }))
			.toBeVisible();
		const zeile = teil.getByRole('button', { name: 'Hochzeit · 14:00, 0 von 2' });
		await expect.element(zeile).toBeVisible();
		expect(zeile.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
		await expect
			.element(teil.getByRole('button', { name: /^Sonntagsmesse · 0?9:30, 6 Minis$/ }))
			.toBeVisible();
		await zeile.click();
		expect(p.onoeffnen).toHaveBeenCalledWith(gruppen[0].eintraege[1]);
		await teil.getByRole('button', { name: /^Ganzen Plan ansehen/ }).click();
		expect(p.onganzerPlan).toHaveBeenCalled();
	});

	it('Menü „Neu“: Extra-Dienst eintragen, Probe oder Mini-Stunde ansetzen', async () => {
		const p = props();
		await render(Demnaechst, p);
		const neu = page.getByRole('button', { name: 'Neu', exact: true });
		await neu.click();
		await expect.element(neu).toHaveAttribute('aria-expanded', 'true');
		await page.getByRole('button', { name: 'Extra-Dienst eintragen' }).click();
		expect(p.oneintragen).toHaveBeenCalled();
		await neu.click();
		await page.getByRole('button', { name: 'Probe oder Mini-Stunde ansetzen' }).click();
		expect(p.onansetzen).toHaveBeenCalled();
	});

	it('leer: „In den nächsten drei Wochen steht nichts an.“, „Neu“ bleibt', async () => {
		await render(Demnaechst, props({ gruppen: [] }));
		await expect
			.element(page.getByText('In den nächsten drei Wochen steht nichts an.'))
			.toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Neu', exact: true })).toBeVisible();
	});
});

const tagIn = (tage: number) => tagPlus(jetztLokal().slice(0, 10), tage);
const dialogVon = (titel: string) => page.getByRole('dialog', { name: titel });

describe('ExtraDialog (P9f2a §3.3)', () => {
	const vorschlaege = [
		{ miniId: 'k-a', dienste: 1, vergleich: 'seltener' as const },
		{ miniId: 'k-b', dienste: 4, vergleich: 'schnitt' as const }
	];
	const namenD: Record<string, string> = { 'k-a': 'Anna', 'k-b': 'Ben' };
	const neu = (onspeichern = vi.fn<(e: ExtraEingabe) => boolean>(() => true)) => ({
		offen: true,
		vorschlaege,
		name: (id: string) => namenD[id] ?? id,
		onspeichern
	});

	it('Felder: Art, bei „Sonstiges“ Titel, Datum, Uhrzeit, Ort, Anzahl, Notiz, Anhang, Gleich bestätigen', async () => {
		await render(ExtraDialog, neu());
		const d = dialogVon('Extra-Dienst eintragen');
		await expect.element(d).toBeVisible();
		for (const wort of ['Hochzeit', 'Taufe', 'Begräbnis', 'Andacht', 'Sonstiges'])
			await expect.element(d.getByRole('radio', { name: wort })).toBeInTheDocument();
		expect(d.getByRole('textbox', { name: /^Titel/ }).elements()).toHaveLength(0);
		await d.getByRole('radio', { name: 'Sonstiges' }).click();
		await expect.element(d.getByRole('textbox', { name: /^Titel/ })).toBeVisible();

		await expect.element(d.getByLabelText('Datum')).toBeInTheDocument();
		await expect.element(d.getByLabelText('Uhrzeit')).toBeInTheDocument();
		await expect.element(d.getByLabelText('Ort')).toHaveValue('Pfarrkirche');
		await expect.element(d.getByLabelText('Wie viele Minis?', { exact: true })).toHaveValue(2);
		await expect.element(d.getByLabelText(/^Notiz/)).toBeInTheDocument();
		await expect
			.element(d.getByText('Wird 3 Tage nach dem Dienst gelöscht · 0 / 300'))
			.toBeVisible();
		await d.getByLabelText(/^Notiz/).fill('Bitte früher kommen.');
		await expect
			.element(d.getByText('Wird 3 Tage nach dem Dienst gelöscht · 20 / 300'))
			.toBeVisible();
		// Kein Vorlesen je Tastendruck (Review M5).
		expect(document.querySelector('[aria-live]')).toBeNull();
		await expect.element(d.getByLabelText(/^Parte oder Anhang/)).toBeInTheDocument();
		await expect.element(d.getByText('PDF oder Bild, höchstens 10 MB.')).toBeVisible();

		const gleich = d.getByRole('group', { name: 'Gleich bestätigen' });
		await expect.element(gleich).toBeVisible();
		await expect.element(gleich).toHaveAccessibleDescription('Höchstens 2 Minis.');
		await expect
			.element(gleich.getByRole('checkbox', { name: 'Anna · seltener dran · 1 Dienst' }))
			.toBeVisible();
		await expect
			.element(gleich.getByRole('checkbox', { name: 'Ben · im Schnitt · 4 Dienste' }))
			.toBeVisible();
	});

	it('Fehler: ohne Datum, Datum in der Vergangenheit; kein Speichern', async () => {
		const onspeichern = vi.fn<(e: ExtraEingabe) => boolean>(() => true);
		await render(ExtraDialog, neu(onspeichern));
		const d = dialogVon('Extra-Dienst eintragen');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(d.getByText('Bitte wähle ein Datum.')).toBeVisible();
		await expect.element(d.getByLabelText('Datum')).toHaveAttribute('aria-invalid', 'true');
		await d.getByLabelText('Datum').fill(tagIn(-1));
		await d.getByLabelText('Uhrzeit').fill('10:00');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(d.getByText('Das Datum liegt in der Vergangenheit.')).toBeVisible();
		expect(onspeichern).not.toHaveBeenCalled();
		await expect.element(d).toBeVisible();
	});

	it('gültig: onspeichern mit den Werten, „Gleich bestätigen“ höchstens so viele wie gesucht', async () => {
		const onspeichern = vi.fn<(e: ExtraEingabe) => boolean>(() => true);
		await render(ExtraDialog, neu(onspeichern));
		const d = dialogVon('Extra-Dienst eintragen');
		await d.getByRole('radio', { name: 'Andacht' }).click();
		await d.getByLabelText('Datum').fill(tagIn(5));
		await d.getByLabelText('Uhrzeit').fill('18:30');
		await d.getByLabelText('Wie viele Minis?', { exact: true }).fill('1');
		await d.getByRole('checkbox', { name: /^Anna/ }).click();
		await expect.element(d.getByRole('checkbox', { name: /^Ben/ })).toBeDisabled();
		await d.getByRole('button', { name: 'Speichern' }).click();
		expect(onspeichern).toHaveBeenCalledWith({
			art: 'andacht',
			start: `${tagIn(5)}T18:30`,
			ort: 'Pfarrkirche',
			gesucht: 1,
			gleichBestaetigt: ['k-a']
		});
		await expect.element(d).not.toBeInTheDocument();
	});

	it('onspeichern lehnt ab: Dialog bleibt offen mit Hinweis', async () => {
		await render(ExtraDialog, neu(vi.fn<(e: ExtraEingabe) => boolean>(() => false)));
		const d = dialogVon('Extra-Dienst eintragen');
		await d.getByLabelText('Datum').fill(tagIn(5));
		await d.getByLabelText('Uhrzeit').fill('18:30');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(d.getByText('Das war nicht möglich.')).toBeVisible();
	});

	it('mit Vorlage: vorbelegt, „Extra-Dienst bearbeiten“, Anhang behalten oder entfernen', async () => {
		const onspeichern = vi.fn<(e: ExtraEingabe) => boolean>(() => true);
		const vorlage: ExtraSicht = {
			...sicht({
				anhang: { name: 'parte.pdf', typ: 'application/pdf', groesse: 1000 },
				meldungen: [{ miniId: 'k-a', bestaetigt: true }]
			}),
			termin: { ...sicht().termin, start: `${tagIn(3)}T14:00` }
		};
		await render(ExtraDialog, { ...neu(onspeichern), vorlage });
		const d = dialogVon('Extra-Dienst bearbeiten');
		await expect.element(d.getByRole('radio', { name: 'Begräbnis' })).toBeChecked();
		await expect.element(d.getByLabelText('Datum')).toHaveValue(tagIn(3));
		await expect.element(d.getByLabelText('Uhrzeit')).toHaveValue('14:00');
		await expect.element(d.getByLabelText(/^Notiz/)).toHaveValue('Bitte 13:45 in der Sakristei.');
		await expect.element(d.getByText('parte.pdf', { exact: true })).toBeVisible();
		// Beim Bearbeiten trägt man niemanden gleich ein.
		expect(d.getByRole('group', { name: 'Gleich bestätigen' }).elements()).toHaveLength(0);

		// Der Stepper begrenzt beim Verlassen auf 1 bis 8; leer bleibt der Fehler.
		await d.getByLabelText('Wie viele Minis?', { exact: true }).fill('');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(d.getByText('Bitte 1 bis 8 Minis.')).toBeVisible();
		await d.getByLabelText('Wie viele Minis?', { exact: true }).fill('2');

		await d.getByRole('button', { name: 'Entfernen: parte.pdf' }).click();
		expect(d.getByText('parte.pdf', { exact: true }).elements()).toHaveLength(0);
		await d.getByRole('button', { name: 'Speichern' }).click();
		expect(onspeichern).toHaveBeenCalledWith({
			art: 'begraebnis',
			start: `${tagIn(3)}T14:00`,
			ort: 'Pfarrkirche',
			gesucht: 2,
			notiz: 'Bitte 13:45 in der Sakristei.'
		});
	});

	it('mit Vorlage: weniger gesucht als schon bestätigt geht nicht; ohne Entfernen bleibt der Anhang', async () => {
		const onspeichern = vi.fn<(e: ExtraEingabe) => boolean>(() => true);
		const vorlage: ExtraSicht = {
			...sicht({
				anhang: { name: 'parte.pdf', typ: 'application/pdf', groesse: 1000 },
				meldungen: [
					{ miniId: 'k-a', bestaetigt: true },
					{ miniId: 'k-b', bestaetigt: true }
				]
			}),
			termin: { ...sicht().termin, start: `${tagIn(3)}T14:00` }
		};
		await render(ExtraDialog, { ...neu(onspeichern), vorlage });
		const d = dialogVon('Extra-Dienst bearbeiten');
		await d.getByLabelText('Wie viele Minis?', { exact: true }).fill('1');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(d.getByText('Es sind schon 2 Minis bestätigt.')).toBeVisible();
		expect(onspeichern).not.toHaveBeenCalled();
		await d.getByLabelText('Wie viele Minis?', { exact: true }).fill('2');
		await d.getByRole('button', { name: 'Speichern' }).click();
		expect(onspeichern).toHaveBeenCalledWith(
			expect.objectContaining({ anhang: { behalten: true } })
		);
	});

	it('mehr angehakt als gesucht: Fehler am Feld „Wie viele Minis?“ (Review I4)', async () => {
		const onspeichern = vi.fn<(e: ExtraEingabe) => boolean>(() => true);
		await render(ExtraDialog, neu(onspeichern));
		const d = dialogVon('Extra-Dienst eintragen');
		await d.getByLabelText('Datum').fill(tagIn(5));
		await d.getByLabelText('Uhrzeit').fill('18:30');
		await d.getByRole('checkbox', { name: /^Anna/ }).click();
		await d.getByRole('checkbox', { name: /^Ben/ }).click();
		await d.getByLabelText('Wie viele Minis?', { exact: true }).fill('1');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(d.getByText('Es sind mehr Minis angehakt als gesucht.')).toBeVisible();
		await expect
			.element(d.getByLabelText('Wie viele Minis?', { exact: true }))
			.toHaveAttribute('aria-invalid', 'true');
		expect(onspeichern).not.toHaveBeenCalled();
	});

	it('Vorschläge nach dem gewählten Tag: wer verhindert ist, fällt weg (Review M7)', async () => {
		await render(ExtraDialog, {
			...neu(),
			verhindert: (id: string, tag: string) => id === 'k-b' && tag === tagIn(5)
		});
		const d = dialogVon('Extra-Dienst eintragen');
		await expect.element(d.getByRole('checkbox', { name: /^Ben/ })).toBeVisible();
		await d.getByLabelText('Datum').fill(tagIn(5));
		await expect.element(d.getByRole('checkbox', { name: /^Ben/ })).not.toBeInTheDocument();
		await expect.element(d.getByRole('checkbox', { name: /^Anna/ })).toBeVisible();
	});

	const mitDatei = (feld: HTMLInputElement, dateien: File[]) => {
		const liste = new DataTransfer();
		for (const f of dateien) liste.items.add(f);
		feld.files = liste.files;
		feld.dispatchEvent(new Event('change', { bubbles: true }));
	};
	const parteVorlage = (): ExtraSicht => ({
		...sicht({ anhang: { name: 'parte.pdf', typ: 'application/pdf', groesse: 1000 } }),
		termin: { ...sicht().termin, start: `${tagIn(3)}T14:00` }
	});

	// P9f2b: Ablagefeld statt Dateiknopf. Ein vorhandener Anhang wird erst entfernt, dann ersetzt.
	it('vorhandenen Anhang ersetzen: entfernen, neue Datei wählen, speichern (Review I3)', async () => {
		const onspeichern = vi.fn<(e: ExtraEingabe) => boolean>(() => true);
		await render(ExtraDialog, { ...neu(onspeichern), vorlage: parteVorlage() });
		const d = dialogVon('Extra-Dienst bearbeiten');
		expect(d.getByLabelText(/^Parte oder Anhang/).elements()).toHaveLength(0);
		await d.getByRole('button', { name: 'Entfernen: parte.pdf' }).click();
		const feld = d.getByLabelText(/^Parte oder Anhang/).element() as HTMLInputElement;
		mitDatei(feld, [new File(['x'], 'neu.pdf', { type: 'application/pdf' })]);
		await expect.element(d.getByText('neu.pdf', { exact: true })).toBeVisible();
		await d.getByRole('button', { name: 'Speichern' }).click();
		const anhang = onspeichern.mock.calls[0][0].anhang as { datei: File };
		expect(anhang.datei.name).toBe('neu.pdf');
	});

	it('„Entfernen“ auch für eine neu gewählte Datei: zurück zur Ablage, ohne Anhang (Review M9)', async () => {
		const onspeichern = vi.fn<(e: ExtraEingabe) => boolean>(() => true);
		await render(ExtraDialog, neu(onspeichern));
		const d = dialogVon('Extra-Dienst eintragen');
		const feld = d.getByLabelText(/^Parte oder Anhang/).element() as HTMLInputElement;
		mitDatei(feld, [new File(['x'], 'neu.pdf', { type: 'application/pdf' })]);
		await d.getByRole('button', { name: 'Entfernen: neu.pdf' }).click();
		await expect.element(d.getByLabelText(/^Parte oder Anhang/)).toBeInTheDocument();
		await d.getByLabelText('Datum').fill(tagIn(5));
		await d.getByLabelText('Uhrzeit').fill('18:30');
		await d.getByRole('button', { name: 'Speichern' }).click();
		expect(onspeichern.mock.calls[0][0].anhang).toBeUndefined();
	});

	it('falsche Datei: Fehlertext unter dem Feld', async () => {
		await render(ExtraDialog, neu());
		const d = dialogVon('Extra-Dienst eintragen');
		const feld = d.getByLabelText(/^Parte oder Anhang/).element() as HTMLInputElement;
		const liste = new DataTransfer();
		liste.items.add(new File(['x'], 'liste.txt', { type: 'text/plain' }));
		feld.files = liste.files;
		feld.dispatchEvent(new Event('change', { bubbles: true }));
		await expect
			.element(d.getByText('Bitte ein PDF oder Foto (JPG, PNG, HEIC) wählen.'))
			.toBeVisible();
	});
});

describe('ProbeDialog (P9f2a §3.3)', () => {
	it('Art Probe/Mini-Stunde, Titel nach Art, Datum, Uhrzeit, Ende, Ort; speichern', async () => {
		const onspeichern = vi.fn<(e: ProbeEingabe) => boolean>(() => true);
		await render(ProbeDialog, { offen: true, onspeichern });
		const d = dialogVon('Probe ansetzen');
		await expect.element(d.getByRole('radio', { name: 'Probe' })).toBeChecked();
		await expect.element(d.getByRole('textbox', { name: 'Titel' })).toHaveValue('Minis-Probe');
		await d.getByRole('radio', { name: 'Mini-Stunde' }).click();
		await expect.element(d.getByRole('textbox', { name: 'Titel' })).toHaveValue('Mini-Stunde');
		await expect.element(d.getByLabelText('Ort')).toHaveValue('Pfarrkirche');
		await expect.element(d.getByLabelText(/^Ende/)).toBeInTheDocument();

		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(d.getByText('Bitte wähle ein Datum.')).toBeVisible();
		await d.getByLabelText('Datum').fill(tagIn(7));
		await d.getByLabelText('Uhrzeit').fill('16:00');
		await d.getByLabelText(/^Ende/).fill('15:00');
		await d.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(d.getByText('Das Ende muss nach dem Beginn liegen.')).toBeVisible();
		await d.getByLabelText(/^Ende/).fill('17:30');
		await d.getByRole('button', { name: 'Speichern' }).click();
		expect(onspeichern).toHaveBeenCalledWith({
			art: 'ministunde',
			titel: 'Mini-Stunde',
			start: `${tagIn(7)}T16:00`,
			ende: `${tagIn(7)}T17:30`,
			ort: 'Pfarrkirche'
		});
	});

	it('mit Vorlage: „Probe bearbeiten“, vorbelegt; eigener Titel bleibt beim Wechsel der Art', async () => {
		const onspeichern = vi.fn<(e: ProbeEingabe) => boolean>(() => true);
		const vorlage: ProbeSicht = {
			termin: {
				id: 'p1',
				start: `${tagIn(9)}T10:00`,
				ende: `${tagIn(9)}T11:00`,
				titel: 'Probe für die Christmette',
				ort: 'Pfarrkirche',
				gruppe: 'minis',
				probe: 'probe'
			},
			art: 'probe',
			abgesagt: false
		};
		await render(ProbeDialog, { offen: true, vorlage, onspeichern });
		const d = dialogVon('Probe bearbeiten');
		await expect
			.element(d.getByRole('textbox', { name: 'Titel' }))
			.toHaveValue('Probe für die Christmette');
		await expect.element(d.getByLabelText('Datum')).toHaveValue(tagIn(9));
		await expect.element(d.getByLabelText('Uhrzeit')).toHaveValue('10:00');
		await expect.element(d.getByLabelText(/^Ende/)).toHaveValue('11:00');
		await d.getByRole('radio', { name: 'Mini-Stunde' }).click();
		await expect
			.element(d.getByRole('textbox', { name: 'Titel' }))
			.toHaveValue('Probe für die Christmette');
		await d.getByLabelText(/^Ende/).fill('');
		await d.getByRole('button', { name: 'Speichern' }).click();
		expect(onspeichern).toHaveBeenCalledWith({
			art: 'ministunde',
			titel: 'Probe für die Christmette',
			start: `${tagIn(9)}T10:00`,
			ort: 'Pfarrkirche'
		});
	});
});

describe('Dialoge groß und mittel (P9f2b §0b.4)', () => {
	const vorschlaege = ['k-a', 'k-b', 'k-c', 'k-d', 'k-e'].map((miniId, i) => ({
		miniId,
		dienste: 3 + i,
		vergleich: i < 2 ? ('seltener' as const) : ('schnitt' as const)
	}));
	const namen5: Record<string, string> = {
		'k-a': 'Hannah',
		'k-b': 'Julia',
		'k-c': 'Theo',
		'k-d': 'Marie',
		'k-e': 'Simon'
	};
	const props = () => ({
		offen: true,
		vorschlaege,
		name: (id: string) => namen5[id] ?? id,
		onspeichern: vi.fn<(e: ExtraEingabe) => boolean>(() => true)
	});
	const top = (el: Element) => Math.round(el.getBoundingClientRect().top);
	const radios = (d: ReturnType<typeof dialogVon>) =>
		d.getByRole('radiogroup', { name: 'Art' }).getByRole('radio').elements();

	afterEach(async () => {
		await page.viewport(1440, 900);
	});

	it('Extra-Dienst am PC: groß, Kopf mit Icon und Erklärung, zwei Spalten, fünf Arten in einer Reihe', async () => {
		await page.viewport(1440, 900);
		await render(ExtraDialog, props());
		const d = dialogVon('Extra-Dienst eintragen');
		await expect.element(d).toBeVisible();
		const el = d.element();
		expect(el.getAttribute('data-groesse')).toBe('gross');
		expect(el.querySelector('.kachel svg, .kopf .kachel')).not.toBeNull();
		await expect
			.element(d)
			.toHaveAccessibleDescription(
				'Die Familien sehen ihn im Reiter „Gesucht“ und können sich melden.'
			);
		const arten = radios(d);
		expect(arten).toHaveLength(5);
		expect(new Set(arten.map((r) => top(r.closest('label')!))).size).toBe(1);
		const [links, rechts] = [...el.querySelectorAll('.dialog-spalten > section')];
		expect(top(links)).toBe(top(rechts));
		expect(rechts.getBoundingClientRect().left).toBeGreaterThan(
			links.getBoundingClientRect().right
		);
		await expect
			.element(d.getByRole('heading', { name: /^Gleich bestätigen · höchstens 2$/ }))
			.toBeVisible();
		// Fünf Vorschläge ohne inneren Scrollbalken, je mit Chip.
		const liste = el.querySelector('.vorschlaege') as HTMLElement;
		expect(liste.scrollHeight).toBeLessThanOrEqual(liste.clientHeight);
		const text = el.querySelector('.text') as HTMLElement;
		expect(text.scrollHeight).toBeLessThanOrEqual(text.clientHeight + 1);
		expect([...el.querySelectorAll('.chip')].map((c) => c.textContent)).toEqual([
			'seltener',
			'seltener',
			'im Schnitt',
			'im Schnitt',
			'im Schnitt'
		]);
		await expect.element(d.getByRole('button', { name: 'Mehr: Wie viele Minis?' })).toBeVisible();
		await d.getByRole('button', { name: 'Mehr: Wie viele Minis?' }).click();
		await expect.element(d.getByLabelText('Wie viele Minis?', { exact: true })).toHaveValue(3);
		await expect
			.element(d.getByRole('button', { name: 'Weniger: Wie viele Minis?' }))
			.toBeEnabled();
		await expect.element(d.getByText('Datei hierher ziehen oder', { exact: false })).toBeVisible();
		expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth);
	});

	it('Extra-Dienst am Handy: eine Spalte, Arten 3 + 2, Datum und Uhrzeit nebeneinander, nichts steht über', async () => {
		await page.viewport(390, 844);
		await render(ExtraDialog, props());
		const d = dialogVon('Extra-Dienst eintragen');
		await expect.element(d).toBeVisible();
		const el = d.element();
		const zeilen = radios(d).map((r) => top(r.closest('label')!));
		expect(new Set(zeilen).size).toBe(2);
		expect(zeilen.filter((t) => t === zeilen[0])).toHaveLength(3);
		expect(top(d.getByLabelText('Datum').element())).toBe(
			top(d.getByLabelText('Uhrzeit').element())
		);
		const [links, rechts] = [...el.querySelectorAll('.dialog-spalten > section')];
		expect(rechts.getBoundingClientRect().top).toBeGreaterThan(
			links.getBoundingClientRect().bottom - 1
		);
		expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth);
		for (const x of el.querySelectorAll('input, textarea, label, button'))
			expect(x.getBoundingClientRect().right).toBeLessThanOrEqual(391);
	});

	it('Probe: mittel, zwei Kacheln mit Icon, Datum und Uhrzeit nebeneinander', async () => {
		for (const [b, h] of [
			[1440, 900],
			[390, 844]
		] as const) {
			await page.viewport(b, h);
			const r = await render(ProbeDialog, {
				offen: true,
				onspeichern: vi.fn<(e: ProbeEingabe) => boolean>(() => true)
			});
			const d = dialogVon('Probe ansetzen');
			await expect.element(d).toBeVisible();
			expect(d.element().getAttribute('data-groesse')).toBe('mittel');
			const arten = radios(d);
			expect(arten).toHaveLength(2);
			for (const a of arten) expect(a.closest('label')!.querySelector('svg')).not.toBeNull();
			expect(top(d.getByLabelText('Datum').element())).toBe(
				top(d.getByLabelText('Uhrzeit').element())
			);
			expect(d.element().scrollWidth).toBeLessThanOrEqual(d.element().clientWidth);
			r.unmount();
		}
	});
});
