import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { serverListen, serverListenSetzen } from '#lib/echt/listen.svelte.ts';
import { geraet } from '#lib/testraum/art.ts';
import TerminDetail from './TerminDetail.svelte';

/* Echte Konten: Eine Anwesenheitsliste am Server geht mit dem Termin (Entscheidung 0018). */
const rufe: string[] = [];
let status = 200;
beforeEach(() => {
	demoZuruecksetzen();
	demo.rolle = demo.hauptrolle = 'leitung';
	demo.ichId = demo.personen.find((p) => p.stufe === 'admin')!.id;
	geraet.echt = true;
	rufe.length = 0;
	status = 200;
	vi.stubGlobal('fetch', async (url: string) => {
		rufe.push(url.replace(/^https?:\/\/[^/]+/, ''));
		return new Response('{"ok":true}', { status });
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	geraet.echt = false;
	serverListenSetzen(null);
	demoZuruecksetzen();
});

async function loeschen() {
	const termin = demo.termine.find((t) => t.id === 'f-1009')!;
	demo.eigeneTermine.push(termin.id);
	serverListenSetzen({ [termin.id]: 3 });
	await render(TerminDetail, { offen: true, termin, heute: '2026-10-09' });
	await page.getByRole('button', { name: 'Löschen' }).click();
	await expect.element(page.getByText(/Anwesenheitsliste.*wird mit gelöscht/)).toBeVisible();
	await page.getByRole('button', { name: 'Ja, löschen' }).click();
	await vi.waitFor(() => expect(rufe).toEqual(['/api/anwesenheit/leeren']));
}
const gibtEs = () => demo.termine.some((t) => t.id === 'f-1009');

it('löscht zuerst die Liste, dann den Termin', async () => {
	await loeschen();
	await vi.waitFor(() => expect(gibtEs()).toBe(false));
	expect(serverListen()).toEqual({});
});
it('klappt das nicht, bleibt der Termin', async () => {
	status = 500;
	await loeschen();
	await new Promise((r) => setTimeout(r, 200));
	expect(gibtEs()).toBe(true);
});
