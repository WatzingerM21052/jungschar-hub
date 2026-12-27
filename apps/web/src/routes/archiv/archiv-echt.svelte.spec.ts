import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { serverAktionenSetzen } from '#lib/echt/aktionen.svelte.ts';
import { serverFundeSetzen } from '#lib/echt/fund.svelte.ts';
import { serverGalerieSetzen } from '#lib/echt/galerie.svelte.ts';
import { serverPostSetzen } from '#lib/echt/post.svelte.ts';
import { geraet } from '#lib/testraum/art.ts';
import Seite from './+page.svelte';

/* Archiv im echten Konto (Entscheidung 0025), mit nachgestelltem Server. */
const VOR_EINEM_JAHR = Date.now() - 400 * 86_400_000;
const info = (mehr: object) => ({
	id: 'i1',
	art: 'info',
	titel: 'Alte Info',
	inhalt: { text: 'Bitte Jause mitnehmen.' },
	von: 'Lea',
	am: VOR_EINEM_JAHR,
	zurueck: null,
	zurueckVon: null,
	gruppen: ['g1'],
	gruppenNamen: ['Seesterne'],
	eigene: false,
	bekommt: true,
	leitung: false,
	gelesen: true,
	...mehr
});
const aktion = (id: string, titel: string) => ({
	id,
	titel,
	kurz: '',
	ort: 'Wald',
	beginn: '2025-05-01T09:00',
	ende: '2025-05-01T17:00',
	angemeldet: 1
});
let antworten: Record<string, unknown>;
let kaputt: string[];
const leeren = () => {
	serverAktionenSetzen(null);
	serverFundeSetzen(null);
	serverGalerieSetzen(null);
	serverPostSetzen(null);
};
beforeEach(() => {
	demoZuruecksetzen();
	designsZuruecksetzen();
	geraet.echt = true;
	leeren();
	kaputt = [];
	antworten = {
		aktionen: {
			aktionen: [aktion('a1', 'Waldtag'), aktion('a2', 'Ohne uns')],
			meine: [{ aktion: 'a1', kind: 'k1', wartet: false }],
			kinder: [{ id: 'k1', vorname: 'Ida', selbst: false, karte: false }]
		},
		post: { post: [info({}), info({ id: 'i2', titel: 'Neue Info', am: Date.now() })] },
		galerie: { leitung: false, alben: [] },
		fundbuero: { leitung: false, fundstuecke: [] },
		archiv: {
			erledigt: [
				{
					id: 'f1',
					was: 'Haube',
					beschreibung: 'Blau',
					wo: 'Pfarrheim',
					gefunden: '2026-10-01',
					art: 'abgeholt',
					am: Date.now(),
					vonMir: true
				}
			]
		}
	};
	vi.stubGlobal('fetch', async (url: string) => {
		const was = url.split('/').at(-1)!;
		return kaputt.includes(was)
			? new Response('{}', { status: 503 })
			: new Response(JSON.stringify(antworten[was]));
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	leeren();
	geraet.echt = false;
	designsZuruecksetzen();
	demoZuruecksetzen();
});

describe('Familie', () => {
	it('sieht eigene Aktionen, alte Infos und Abgeholtes, aber keine Termine', async () => {
		await render(Seite);
		await expect.element(page.getByRole('link', { name: 'Waldtag' })).toBeVisible();
		await expect.element(page.getByText('dabei: Ida')).toBeVisible();
		await expect.element(page.getByText('Alte Info')).toBeVisible();
		await expect.element(page.getByText('abgeholt', { exact: true })).toBeVisible();
		expect(document.body.textContent).not.toMatch(/Ohne uns|Neue Info/);
		const filter = page.getByRole('group', { name: 'Bereiche zeigen' });
		await expect.element(filter.getByRole('button', { name: /^Infos/ })).toBeVisible();
		expect(filter.getByRole('button', { name: /^Termine/ }).elements()).toHaveLength(0);
	});

	it('Reiter: beginnt mit dem ersten Bereich, den es für das Konto gibt', async () => {
		designSetzen('archiv', 'reiter');
		await render(Seite);
		await expect.element(page.getByRole('radio', { name: 'Aktionen' })).toBeChecked();
		await expect.element(page.getByText('Waldtag')).toBeVisible();
	});

	it('Fehlt ein Bereich, steht das da und nicht „nichts im Archiv“', async () => {
		kaputt = ['archiv'];
		await render(Seite);
		await expect.element(page.getByText(/^Darum fehlt hier das Archiv/)).toBeVisible();
		expect(document.body.textContent).not.toContain('Noch nichts im Archiv');
		kaputt = [];
		await page.getByRole('button', { name: 'Noch einmal versuchen' }).click();
		await expect.element(page.getByText('Haube')).toBeVisible();
		expect(document.body.textContent).not.toContain('Der Server antwortet');
	});
});

it('Gruppenleitung: Altes ist „noch da“ und führt ins Fundbüro', async () => {
	antworten.fundbuero = {
		leitung: true,
		fundstuecke: ['2025-01-05', '2026-12-01'].map((gefunden, i) => ({
			id: `s${i}`,
			was: i ? 'Neue Jacke' : 'Alte Jacke',
			beschreibung: '',
			wo: '',
			gefunden,
			gemeldet: false,
			vonMir: false,
			meldungen: []
		}))
	};
	await render(Seite);
	await expect.element(page.getByText('noch da', { exact: true })).toBeVisible();
	await expect
		.element(page.getByRole('link', { name: 'Alte Jacke' }))
		.toHaveAttribute('href', expect.stringMatching(/\/fundbuero#s0$/));
	expect(document.body.textContent).not.toContain('Neue Jacke');
});
