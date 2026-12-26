import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { startAufgaben } from '#lib/demo/aufgabenJetzt.svelte.ts';
import { meineMeldungen } from '#lib/demo/meldungenAktionen.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { postLaden, serverPostSetzen } from '#lib/echt/post.svelte.ts';
import { geraet } from '#lib/testraum/art.ts';
import NeuigkeitenListe from './NeuigkeitenListe.svelte';

/* Neuigkeiten im echten Konto (Entscheidung 0019): Die Post kommt vom Server, nie aus dem Demo-Speicher. */
const gemeinsam = {
	von: 'Katrin',
	am: Date.now() - 3_600_000,
	zurueck: null,
	zurueckVon: null,
	gruppen: ['g-1'],
	gruppenNamen: ['Adler'],
	eigene: false,
	bekommt: true,
	leitung: false,
	gelesen: false
};
const info = {
	...gemeinsam,
	id: 'i-9',
	art: 'info',
	titel: 'Turnschuhe',
	inhalt: { text: 'Bitte mitgeben.' }
};
const brief = {
	...gemeinsam,
	id: 'b-9',
	art: 'brief',
	titel: 'Einladung zum Lager',
	vorlage: 'lager',
	bezug: { art: 'keiner' }
};
let post: unknown[];
let erreichbar: boolean;
const anfragen: { url: string; daten: unknown }[] = [];
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status });

beforeEach(() => {
	demoZuruecksetzen();
	geraet.echt = true;
	Object.assign(demo, { rolle: 'eltern', hauptrolle: 'eltern', kontoId: null, ichId: '' });
	Object.assign(demo, {
		gruppen: [],
		kinder: [],
		infos: [],
		elternbriefe: [],
		aktionen: [],
		alben: []
	});
	post = [info, brief];
	erreichbar = true;
	anfragen.length = 0;
	vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
		if (!erreichbar) throw new Error('offline');
		if (init?.method !== 'POST') return json({ post });
		anfragen.push({ url, daten: JSON.parse(init.body as string) });
		return url.endsWith('/lesestand')
			? json({
					familien: [
						{ id: '1', name: 'Familie Offen', kinder: ['Lena'], gelesen: null },
						{ id: '2', name: 'Familie Fertig', kinder: ['Ben'], gelesen: 5 }
					],
					ohneKonto: [{ id: 'k', vorname: 'Max', nachname: 'Muster' }]
				})
			: json({ ok: true });
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	serverPostSetzen(null);
	geraet.echt = false;
	demoZuruecksetzen();
});

describe('Neuigkeiten im echten Konto', () => {
	it('Familie sieht Info und Brief mit Gruppennamen und bestätigt „Gelesen“', async () => {
		render(NeuigkeitenListe);
		await expect.element(page.getByText('Turnschuhe')).toBeVisible();
		await expect.element(page.getByText('Einladung zum Lager')).toBeVisible();
		await expect.element(page.getByText('Adler', { exact: true })).toBeVisible();
		await page.getByRole('button', { name: 'Gelesen' }).click();
		await expect.element(page.getByText('gelesen', { exact: true })).toBeVisible();
		expect(anfragen).toEqual([
			{ url: expect.stringContaining('/api/post/gelesen'), daten: { post: 'i-9', ja: true } }
		]);
	});

	it('steht in „Bitte erledigen“ und in der Glocke, bis es gelesen ist', async () => {
		await postLaden();
		const ids = () => startAufgaben('2026-12-26').map((a) => a.id);
		expect(ids()).toEqual(expect.arrayContaining(['info:i-9', 'brief:b-9']));
		expect(meineMeldungen(new Date()).map((m) => m.id)).toEqual(
			expect.arrayContaining(['info:i-9', 'brief:b-9'])
		);
		post = [
			{ ...info, gelesen: true },
			{ ...brief, gelesen: true }
		];
		await postLaden();
		expect(ids()).toEqual([]);
	});

	it('Leitung sieht den Stand und holt die Namen erst auf Wunsch', async () => {
		Object.assign(demo, { rolle: 'leitung', hauptrolle: 'leitung' });
		post = [{ ...info, bekommt: false, leitung: true, familien: 2, gelesenVon: 1, ohneKonto: 1 }];
		render(NeuigkeitenListe);
		const stand = page.getByRole('button', { name: /1 von 2 Familien haben gelesen, 1 Kind ohne/ });
		await expect.element(stand).toBeVisible();
		expect(document.body.textContent).not.toContain('Familie Offen');
		await stand.click();
		const wer = () => document.querySelector<HTMLElement>('.wer')?.innerText ?? '';
		await expect.poll(wer).toContain('Familie Offen');
		expect(wer()).toContain('Max Muster');
		expect(document.body.textContent).not.toContain('Familie Fertig');
		await expect.element(page.getByRole('button', { name: 'Gelesen' })).not.toBeInTheDocument();
	});

	it('sagt, wenn der Server fehlt, statt „nichts Neues“ zu behaupten', async () => {
		erreichbar = false;
		render(NeuigkeitenListe);
		await expect.element(page.getByText(/gerade nicht erreichbar/)).toBeVisible();
		erreichbar = true;
		await page.getByRole('button', { name: 'Noch einmal versuchen' }).click();
		await expect.element(page.getByText('Turnschuhe')).toBeVisible();
		await expect.element(page.getByText(/gerade nicht erreichbar/)).not.toBeInTheDocument();
	});
});
