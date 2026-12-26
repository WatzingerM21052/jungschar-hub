import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { serverPostSetzen } from '#lib/echt/post.svelte.ts';
import { geraet } from '#lib/testraum/art.ts';
import InfosSchicken from './InfosSchicken.svelte';

/* Infos schicken im echten Konto (Entscheidung 0019): nichts doppelt, nichts verloren. */
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status });
type Gesendet = { id: string; titel: string; gruppen: string[] };
let gesendet: Gesendet[];
let antworten: (() => Response)[];
let post: unknown[];

beforeEach(() => {
	demoZuruecksetzen();
	geraet.echt = true;
	Object.assign(demo, {
		rolle: 'eltern',
		hauptrolle: 'eltern',
		ichId: '',
		gruppen: [],
		personen: []
	});
	gesendet = [];
	antworten = [];
	post = [];
	vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
		if (init?.method !== 'POST') return json({ post });
		if (url.endsWith('/empfaenger')) return json({ familien: 3, ohneKonto: 1 });
		if (!url.endsWith('/schicken')) return json({ ok: true });
		gesendet.push(JSON.parse(init.body as string) as Gesendet);
		return (antworten.shift() ?? (() => json({ am: Date.now() })))();
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	serverPostSetzen(null);
	geraet.echt = false;
	demoZuruecksetzen();
});
const betreff = () => page.getByLabelText('Betreff');
async function schicken() {
	await page.getByRole('button', { name: 'Info schicken' }).click();
	await page.getByRole('button', { name: 'Jetzt schicken' }).click();
}
async function ausfuellen() {
	render(InfosSchicken, { gruppen: [{ id: 'g-1', name: 'Adler' }] });
	await betreff().fill('Turnschuhe');
	await page.getByLabelText('Nachricht').fill('Bitte mitgeben.');
}

describe('Infos im echten Konto', () => {
	it('sagt vorher, wen es erreicht, und leert das Formular erst danach', async () => {
		await ausfuellen();
		await expect.element(page.getByText(/^3 Familien/)).toBeVisible();
		await expect.element(page.getByText(/1 Kind hat noch kein Elternkonto/)).toBeVisible();
		await schicken();
		await expect.element(betreff()).toHaveValue('');
		expect(gesendet).toMatchObject([{ titel: 'Turnschuhe', gruppen: ['g-1'] }]);
	});

	it('nach einem Netzfehler bleibt der Text, und der zweite Versuch hat dieselbe Kennung', async () => {
		antworten = [
			() => {
				throw new Error('offline');
			}
		];
		await ausfuellen();
		await schicken();
		await expect.poll(() => gesendet.length).toBe(1);
		await expect.element(page.getByRole('button', { name: 'Info schicken' })).toBeEnabled();
		await expect.element(betreff()).toHaveValue('Turnschuhe');
		await schicken();
		await expect.element(betreff()).toHaveValue('');
		expect(gesendet).toHaveLength(2);
		expect(gesendet[1].id).toBe(gesendet[0].id);
	});

	it('kam der frühere Text schon an, bleibt der neue stehen und bekommt eine neue Kennung', async () => {
		antworten = [() => json({ fehler: 'schon-geschickt' }, 409)];
		await ausfuellen();
		await schicken();
		await expect.poll(() => gesendet.length).toBe(1);
		await expect.element(page.getByRole('button', { name: 'Info schicken' })).toBeEnabled();
		await expect.element(betreff()).toHaveValue('Turnschuhe');
		await schicken();
		await expect.poll(() => gesendet.length).toBe(2);
		expect(gesendet[1].id).not.toBe(gesendet[0].id);
	});

	it('ohne Gruppe steht ein Hinweis statt eines Fehlers', async () => {
		render(InfosSchicken, { gruppen: [] });
		await expect.element(page.getByText('Noch keine Gruppe')).toBeVisible();
	});
});
