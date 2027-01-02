import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { SicherungStand } from '#lib/verwaltung/sicherung.ts';
import SicherungKarte from './SicherungKarte.svelte';

/* Anzeige der nächtlichen Sicherung (Entscheidung 0054) gegen eine nachgestellte API. */
let vomServer: SicherungStand;
let gesendet: unknown[];
beforeEach(() => {
	gesendet = [];
	vomServer = { letzte: Date.now(), anzahl: 3, tage: 30, ueberfaellig: false };
	vi.stubGlobal('fetch', async (_: string, init?: RequestInit) => {
		if (!init?.body) return Response.json(vomServer);
		const d = JSON.parse(String(init.body));
		gesendet.push(d);
		vomServer = { ...vomServer, tage: d.tage };
		return Response.json({ ok: true });
	});
});
afterEach(() => vi.unstubAllGlobals());

it('ändert die Dauer und nimmt nur 7 bis 30 Tage', async () => {
	await render(SicherungKarte, {});
	await expect.element(page.getByText('30 Tage')).toBeVisible();
	await page.getByRole('button', { name: 'Dauer ändern' }).click();
	const feld = page.getByRole('spinbutton', { name: 'Tage' });
	await feld.fill('40');
	await expect.element(page.getByText('Bitte eine ganze Zahl von 7 bis 30.')).toBeVisible();
	await feld.fill('10');
	await page.getByRole('button', { name: 'Speichern' }).click();
	await expect.poll(() => gesendet).toEqual([{ tage: 10 }]);
	await expect.element(page.getByText('10 Tage')).toBeVisible();
});

it('warnt, wenn keine Sicherung mehr fertig wird', async () => {
	vomServer = { ...vomServer, letzte: null, ueberfaellig: true };
	await render(SicherungKarte, {});
	await expect
		.element(page.getByRole('status'))
		.toHaveTextContent('Seit über zwei Tagen ist keine Sicherung fertig geworden.');
});
