import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { serverFundeSetzen } from '#lib/echt/fund.svelte.ts';
import { alleMeldungenSchliessen, meldungen } from '#lib/meldung.svelte.ts';
import { geraet } from '#lib/testraum/art.ts';
import type { ServerFund, ServerFunde } from '#lib/testraum/fund.ts';
import Seite from './+page.svelte';

/* Fundbüro im echten Konto (Entscheidung 0023), mit nachgestelltem Server. */
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status });
const kappe = (mehr: Partial<ServerFund> = {}): ServerFund => ({
	id: 'f1',
	was: 'Kappe',
	beschreibung: 'Grün',
	wo: 'Pfarrheim',
	gefunden: '2026-10-09',
	bild: 'kappe',
	gemeldet: false,
	vonMir: false,
	...mehr
});
let da: ServerFunde | null;
let gesendet: [string, Record<string, unknown>][];
let antwort: () => Response;

beforeEach(() => {
	demoZuruecksetzen();
	geraet.echt = true;
	da = { leitung: false, fundstuecke: [kappe()] };
	gesendet = [];
	antwort = () => json({ ok: true });
	vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
		if (init?.method !== 'POST') return da ? json(da) : json({}, 503);
		gesendet.push([url.split('/').at(-1)!, JSON.parse(init.body as string)]);
		return antwort();
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	alleMeldungenSchliessen();
	serverFundeSetzen(null);
	geraet.echt = false;
	demoZuruecksetzen();
});
const oeffnen = () => page.getByRole('button', { name: /^Kappe/ }).click();

describe('Familie', () => {
	it('meldet sich und nimmt es mit Rückgängig zurück', async () => {
		await render(Seite, {} as never);
		await oeffnen();
		antwort = () => {
			da!.fundstuecke = [kappe({ gemeldet: true, vonMir: true })];
			return json({ ok: true });
		};
		await page.getByRole('button', { name: 'Das gehört uns!' }).click();
		await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
		expect(gesendet).toEqual([['melden', { id: 'f1', ja: true }]]);
		await meldungen.liste[0].rueckgaengig!();
		expect(gesendet[1]).toEqual(['melden', { id: 'f1', ja: false }]);
		await oeffnen();
		await expect.element(page.getByRole('button', { name: 'Meldung zurücknehmen' })).toBeVisible();
	});

	it('sieht, dass sich schon wer gemeldet hat, und kann sich trotzdem melden', async () => {
		da!.fundstuecke = [kappe({ gemeldet: true })];
		await render(Seite, {} as never);
		await oeffnen();
		await expect.element(page.getByText(/^Eine Familie hat sich gemeldet/)).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Das gehört uns!' })).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Bearbeiten' })).not.toBeInTheDocument();
	});

	it('klappt es nicht, bleibt der Dialog mit dem Grund offen', async () => {
		await render(Seite, {} as never);
		await oeffnen();
		antwort = () => {
			da!.fundstuecke = [];
			return json({ fehler: 'nicht-gefunden' }, 404);
		};
		await page.getByRole('button', { name: 'Das gehört uns!' }).click();
		await expect.element(page.getByText(/^Das Fundstück gibt es nicht mehr/)).toBeVisible();
		expect(meldungen.liste).toHaveLength(0);
	});
});

describe('Leitung', () => {
	it('sieht alle, die sich gemeldet haben, mit Namen', async () => {
		da = {
			leitung: true,
			fundstuecke: [
				kappe({
					gemeldet: true,
					meldungen: [
						{ name: 'Anna', am: 1 },
						{ name: 'Bernd', am: 2 }
					]
				})
			]
		};
		await render(Seite, {} as never);
		await oeffnen();
		await expect.element(page.getByText(/^Mehrere haben sich gemeldet/)).toBeVisible();
		await expect.element(page.getByText('Anna')).toBeVisible();
		await expect.element(page.getByText('Bernd')).toBeVisible();
	});

	it('ein zweiter Versuch beim Eintragen schickt dieselbe Kennung', async () => {
		da = { leitung: true, fundstuecke: [] };
		await render(Seite, {} as never);
		await page.getByRole('button', { name: 'Fundstück eintragen' }).click();
		await page.getByLabelText('Was wurde gefunden?').fill('Haube');
		antwort = () => json({}, 503);
		const knopf = page.getByRole('button', { name: 'Eintragen', exact: true });
		await knopf.click();
		await expect.element(page.getByRole('alert')).toBeVisible();
		antwort = () => json({ ok: true });
		await knopf.click();
		await expect.poll(() => gesendet.length).toBe(2);
		expect(gesendet[0][1]).toMatchObject({ was: 'Haube', neu: true });
		expect(gesendet[1]).toEqual(gesendet[0]);
		await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
	});
});

it('ohne Verbindung steht nie „leer“ da', async () => {
	da = null;
	await render(Seite, {} as never);
	await expect.element(page.getByText(/^Darum fehlen hier die Fundstücke/)).toBeVisible();
	await expect.element(page.getByText('Das Fundbüro ist leer')).not.toBeInTheDocument();
	da = { leitung: false, fundstuecke: [] };
	await page.getByRole('button', { name: 'Noch einmal versuchen' }).click();
	await expect.element(page.getByText('Das Fundbüro ist leer')).toBeVisible();
});

describe('Seit über einem Jahr da (Entscheidung 0025)', () => {
	it('hängt nicht mehr im Fundbüro, die Leitung kommt übers Archiv hin', async () => {
		da = { leitung: true, fundstuecke: [kappe({ gefunden: '2020-01-01' })] };
		await render(Seite, {} as never);
		await expect
			.element(page.getByRole('link', { name: /1 älteres Fundstück noch da/ }))
			.toHaveAttribute('href', expect.stringContaining('/archiv?bereich=fundbuero'));
		expect(page.getByRole('button', { name: /^Kappe/ }).elements()).toHaveLength(0);
	});

	it('Familien lesen, dass sie nachfragen können; Gemeldetes bleibt hängen', async () => {
		da = {
			leitung: false,
			fundstuecke: [
				kappe({ gefunden: '2020-01-01', gemeldet: true }),
				kappe({ id: 'f2', was: 'Schal', gefunden: '2020-01-01' })
			]
		};
		await render(Seite, {} as never);
		await expect.element(page.getByText(/Frag die Leitung/)).toBeVisible();
		await expect.element(page.getByRole('button', { name: /^Kappe/ })).toBeVisible();
		expect(document.body.textContent).not.toContain('Schal');
	});

	it('„Weitergegeben“ trägt es aus, mit Rückgängig', async () => {
		da = { leitung: true, fundstuecke: [kappe({ meldungen: [] })] };
		await render(Seite, {} as never);
		await oeffnen();
		await page.getByRole('button', { name: 'Weitergegeben' }).click();
		await expect.poll(() => gesendet).toEqual([['weg', { id: 'f1', weg: 'weitergegeben' }]]);
		await expect.poll(() => meldungen.liste[0]?.rueckgaengig).toBeTruthy();
		await meldungen.liste[0].rueckgaengig!();
		expect(gesendet[1]).toEqual(['weg', { id: 'f1', weg: null }]);
	});
});
