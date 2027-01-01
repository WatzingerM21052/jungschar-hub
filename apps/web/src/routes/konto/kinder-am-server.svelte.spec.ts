import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { nurMitKonto } from '#lib/demo/freieSeiten.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import type { EchtesKind } from '#lib/testraum/kinder.ts';
import Gruppen from './gruppen/+page.svelte';
import Kinder from './kinder/+page.svelte';

/* Gruppen und Kinder am Server (Entscheidung 0011): die Seiten gegen eine nachgestellte API. */
const kind = (i: number, mehr: Partial<EchtesKind> = {}): EchtesKind => ({
	id: `k${String(i).padStart(5, '0')}`,
	vorname: `Vorname${String(i).padStart(5, '0')}`,
	nachname: 'Test',
	rufname: '',
	geburtsdatum: null,
	tshirt: '',
	status: 'aktiv',
	stand: 1,
	gruppen: ['g1'],
	leitung: true,
	familie: false,
	karte: true,
	datumFest: false,
	fotos: { gilt: false, zaehlt: ['eltern'], seiten: {} },
	...mehr
});
const gruppe = { id: 'g1', name: 'Füchse', symbol: '', alterVon: 6, alterBis: 8, stand: 1 };
let kinder: EchtesKind[] = [];
let antwort: Record<string, [number, unknown]> = {};
let rufe: string[] = [];

beforeEach(() => {
	antwort = {};
	rufe = [];
	meldungen.liste.length = 0;
	vi.stubGlobal('fetch', async (adresse: string) => {
		const url = new URL(adresse, location.href);
		rufe.push(url.pathname);
		const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status });
		if (url.pathname === '/api/kinder') {
			const rest = kinder.filter((k) => k.id > (url.searchParams.get('nach') ?? ''));
			return json({
				gruppen: [{ ...gruppe, leitung: true }],
				kinder: rest.slice(0, 500),
				weiter: rest.length > 500 ? rest[499].id : null
			});
		}
		if (url.pathname === '/api/konto')
			return json({ stark: true, rollen: [{ art: 'gl', gruppe: 'g1' }], anfragen: [], kinder: [] });
		const [status, d] = antwort[url.pathname] ?? [404, { fehler: 'nicht-gefunden' }];
		return json(d, status);
	});
});
afterEach(() => vi.unstubAllGlobals());

describe('Gruppen und Kinder', () => {
	it('bleibt bei 2300 Kindern kurz und öffnet von selbst keine Notfallkarte', async () => {
		kinder = Array.from({ length: 2300 }, (_, i) => kind(i));
		await render(Gruppen);
		await expect.element(page.getByText('2300 Kinder')).toBeVisible();
		expect(document.querySelectorAll('li')).toHaveLength(60);
		await page.getByRole('searchbox', { name: 'Name suchen' }).fill('vorname02299');
		await expect.element(page.getByText('1 Kind', { exact: true })).toBeVisible();
		expect(rufe).not.toContain('/api/kinder/karte');
	});
	it('öffnet die Notfallkarte auch, wenn derselbe Kontakt zweimal darauf steht', async () => {
		kinder = [kind(1)];
		const oma = { name: 'Oma', beziehung: '', telefon: '1' };
		antwort['/api/kinder/karte'] = [
			200,
			{
				stand: 1,
				karte: { kontakte: [oma, oma], allergene: [], medikamente: '', ernaehrung: '', hinweis: '' }
			}
		];
		await render(Gruppen);
		await page.getByRole('button', { name: /^Notfallkarte/ }).click();
		await expect.element(page.getByText('Keine bekannt')).toBeVisible();
		expect(document.querySelectorAll('dialog[open] a[href="tel:1"]')).toHaveLength(2);
	});
	it('ohne Verwaltungsrolle keine neue Gruppe', async () => {
		kinder = [kind(1)];
		await render(Gruppen);
		await expect.element(page.getByRole('button', { name: 'Kind anlegen' })).toBeVisible();
		expect(page.getByRole('button', { name: 'Neue Gruppe' }).elements()).toHaveLength(0);
	});
});

describe('Daten und Notfallkarte', () => {
	it('hat jemand anderes geändert, bleibt der Dialog offen und nichts wird erneut geschickt', async () => {
		kinder = [kind(1, { familie: true, leitung: false })];
		antwort['/api/kinder/stammdaten'] = [409, { fehler: 'inzwischen-geaendert' }];
		await render(Kinder);
		await page.getByRole('button', { name: /^Daten von/ }).click();
		await page.getByLabelText(/^Rufname/).fill('Neu');
		await page.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(page.getByText(/gerade geändert/)).toBeVisible();
		await expect.element(page.getByLabelText(/^Rufname/)).toHaveValue('Neu');
		expect(rufe.filter((r) => r === '/api/kinder/stammdaten')).toHaveLength(1);
	});
	it('zeigt den Stand auf den Kacheln, Seltenes im Menü', async () => {
		kinder = [
			kind(1, { familie: true, karte: false, protokoll: true }),
			kind(2, {
				familie: true,
				loeschantrag: { am: 1, abgelehntAm: null, begruendung: '' }
			} as Partial<EchtesKind>)
		];
		await render(Kinder);
		await expect
			.element(page.getByRole('button', { name: 'Notfallkarte von Vorname00001: Fehlt' }))
			.toBeVisible();
		// Ohne eigene Seite bei den Fotos ist nur der Stand zu sehen.
		expect(page.getByRole('button', { name: /^Fotos von/ }).elements()).toHaveLength(0);
		await page.getByRole('button', { name: 'Weitere Aktionen: Vorname00001' }).click();
		await expect.element(page.getByRole('button', { name: 'Protokoll ansehen' })).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Löschung beantragen…' })).toBeVisible();
		expect(page.getByRole('button', { name: 'Einwilligung widerrufen…' }).query()).toBeNull();
		await page.getByRole('button', { name: 'Weitere Aktionen: Vorname00002' }).click();
		await expect
			.element(page.getByRole('button', { name: 'Einwilligung widerrufen…' }))
			.toBeVisible();
		expect(page.getByRole('button', { name: 'Löschung beantragen…' }).query()).toBeNull();
		await expect
			.element(page.getByRole('button', { name: 'Löschantrag zurückziehen: Vorname00002' }))
			.toBeVisible();
	});
	it('zeigt nur Kinder der Familie, nicht die geleiteten', async () => {
		kinder = [kind(1), kind(2, { familie: true })];
		await render(Kinder);
		await expect
			.element(page.getByRole('heading', { level: 2 }))
			.toHaveTextContent('Vorname00002 Test');
	});
});

it('die Seiten brauchen ein Konto, aber keine Testperson', () => {
	expect(nurMitKonto('/konto/kinder', 'a@example.org')).toBe(true);
	expect(nurMitKonto('/konto/kinder', null)).toBe(false);
	expect(nurMitKonto('/leitung/gruppe', 'a@example.org')).toBe(false);
	expect(nurMitKonto(null, 'a@example.org')).toBe(false);
});
