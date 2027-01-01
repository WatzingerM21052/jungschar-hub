import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { ImPapierkorb, PapierkorbStand } from '#lib/testraum/papierkorb.ts';
import { TAG_MS } from '#lib/verwaltung/fristen.ts';
import KindLoeschenDialog from './KindLoeschenDialog.svelte';
import LoeschantraegeAmServer from './LoeschantraegeAmServer.svelte';
import PapierkorbAmServer from './PapierkorbAmServer.svelte';

/* Papierkorb im echten Konto (Entscheidung 0034) gegen eine nachgestellte API. */
const eintrag = (i: number, mehr: Partial<ImPapierkorb> = {}): ImPapierkorb => ({
	id: `k${i}`,
	vorname: `Kind${i}`,
	nachname: 'Test',
	stand: 2,
	grund: 'leitung',
	am: Date.now(),
	bis: Date.now() + 5 * TAG_MS,
	vonName: 'Chef',
	hoechstens: 90,
	...mehr
});
const stand = (mehr: Partial<PapierkorbStand> = {}): PapierkorbStand => ({
	admin: true,
	fristen: { leitung: 30, familie: 0 },
	antraege: [],
	eintraege: [eintrag(1)],
	gruppen: [],
	...mehr
});
let vomServer: PapierkorbStand;
let gesendet: unknown[];
let status: number;
beforeEach(() => {
	gesendet = [];
	status = 200;
	vi.stubGlobal('fetch', async (_: string, init?: RequestInit) => {
		if (!init?.body) return Response.json(vomServer);
		gesendet.push(JSON.parse(String(init.body)));
		return Response.json(status === 200 ? { ok: true } : { fehler: 'inzwischen-geaendert' }, {
			status
		});
	});
});
afterEach(() => vi.unstubAllGlobals());
const laden = vi.fn(async () => {});
const kind = { id: 'k1', vorname: 'Ida', nachname: 'Test', stand: 3 };

it('Verantwortliche sehen den Papierkorb, können aber nichts zurückholen oder einstellen', async () => {
	await render(PapierkorbAmServer, { stand: stand({ admin: false }), laden });
	await expect.element(page.getByText('Kind1 Test')).toBeVisible();
	await expect.element(page.getByText('Zurückholen kann nur der Admin.')).toBeVisible();
	expect(document.querySelectorAll('.papierkorb button')).toHaveLength(0);
});

it('bleibt bei 300 Einträgen kurz', async () => {
	await render(PapierkorbAmServer, {
		stand: stand({ eintraege: Array.from({ length: 300 }, (_, i) => eintrag(i)) }),
		laden
	});
	expect(document.querySelectorAll('.liste li')).toHaveLength(60);
	await page.getByRole('button', { name: 'Mehr anzeigen' }).click();
	await expect.poll(() => document.querySelectorAll('.liste li').length).toBe(120);
});

it('warnt beim Zurückholen, wenn die Familie die Löschung verlangt hat', async () => {
	await render(PapierkorbAmServer, {
		stand: stand({ eintraege: [eintrag(1, { grund: 'familie' })] }),
		laden
	});
	await page.getByRole('button', { name: 'Zurückholen: Kind1 Test' }).click();
	await expect.element(page.getByText('Die Familie hat die Löschung verlangt.')).toBeVisible();
});

it('Löschen schickt Grund und Frist, Verantwortliche können die Frist nicht ändern', async () => {
	vomServer = stand({ admin: false });
	const { component } = await render(KindLoeschenDialog, { onfertig: laden });
	await component.oeffnen(kind);
	await expect.element(page.getByText(/noch 30 Tage lang zurückholen/)).toBeVisible();
	expect(page.getByLabelText('Tage im Papierkorb').elements()).toHaveLength(0);
	await page.getByRole('button', { name: 'Löschen', exact: true }).click();
	await expect.poll(() => gesendet).toEqual([{ id: 'k1', stand: 3, grund: 'leitung', tage: 30 }]);
});

it('sagt vorher, dass nach einem Antrag der Familie alles sofort weg ist', async () => {
	vomServer = stand({
		antraege: [{ ...kind, gruppen: [], am: Date.now(), vonName: 'Eva', tage: 0, hoechstens: 28 }]
	});
	const { component } = await render(KindLoeschenDialog, { onfertig: laden });
	await component.oeffnen(kind);
	await expect.element(page.getByText('Alle Daten sind sofort weg')).toBeVisible();
	status = 409;
	await page.getByRole('button', { name: 'Endgültig löschen' }).click();
	await expect.element(page.getByText(/Jemand anderes hat das gerade geändert/)).toBeVisible();
	expect(gesendet).toEqual([{ id: 'k1', stand: 3, grund: 'familie', tage: 0 }]);
});

it('zieht die Familie den einzigen Antrag gerade zurück, bleibt die Meldung stehen', async () => {
	const antraege = [
		{ ...kind, gruppen: [], am: Date.now(), vonName: 'Eva', tage: 0, hoechstens: 28 }
	];
	vomServer = stand({ antraege });
	const { rerender } = await render(LoeschantraegeAmServer, {
		antraege,
		laden: async () => void (await rerender({ antraege: [] }))
	});
	await page.getByRole('button', { name: 'Löschen: Ida Test' }).click();
	await expect.element(page.getByText('Alle Daten sind sofort weg')).toBeVisible();
	status = 409;
	await page.getByRole('button', { name: 'Endgültig löschen' }).click();
	await expect.element(page.getByText(/Jemand anderes hat das gerade geändert/)).toBeVisible();
	expect(page.getByRole('heading', { name: 'Löschanträge' }).elements()).toHaveLength(0);
});
