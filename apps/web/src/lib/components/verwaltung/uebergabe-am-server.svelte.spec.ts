import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { uebergabeSetzen } from '#lib/echt/uebergabe.svelte.ts';
import type { Konto, Uebersicht } from '#lib/testraum/einladungen.ts';
import type { UebergabeStand } from '#lib/testraum/uebergabe.ts';
import KontenAmServer from './KontenAmServer.svelte';
import UebergabeAmServer from './UebergabeAmServer.svelte';

/* Admin-Übergabe im echten Konto (Entscheidung 0056). */
const konto = (id: string, art: 'admin' | 'verantwortlich', mehr: Partial<Konto> = {}): Konto => ({
	...{ id, name: id, email: '', testkonto: false, geschuetzt: true, ursprung: false, ich: false },
	...{ rollen: [{ art, gruppe: '' }], kinder: [] },
	...mehr
});
const daten = (admin: boolean): Uebersicht => ({
	...{ admin, verwaltet: true, ursprung: false, gruppen: [], einladungen: [], anfragen: [] },
	konten: [
		konto('Hanna', 'admin', { ich: admin, ursprung: true }),
		konto('Vera', 'verantwortlich', { ich: !admin }),
		konto('Cleo', 'verantwortlich')
	]
});
const antrag = (mehr: Partial<NonNullable<UebergabeStand['antrag']>> = {}) => ({
	...{ id: 'a', ziel: 'Cleo', zielName: 'Cleo', vonName: 'Ben', zweitName: null, laeuft: false },
	...{ bis: '2027-01-09', bestaetigen: false, zurueckziehen: false, widersprechen: false },
	...mehr
});
let gesendet: string[] = [];
const laden = async () => {};
beforeEach(() => {
	gesendet = [];
	vi.stubGlobal('fetch', async (url: string | URL | Request, init?: RequestInit) => {
		if (init?.method === 'POST') gesendet.push(String(url));
		return init?.method === 'POST'
			? Response.json({ ok: true })
			: Response.json({ antrag: null, sperren: [] });
	});
});
afterEach(() => {
	uebergabeSetzen();
	vi.unstubAllGlobals();
});

it('der Admin widerspricht mit einer Rückfrage', async () => {
	uebergabeSetzen({
		antrag: antrag({ laeuft: true, zweitName: 'Vera', widersprechen: true }),
		sperren: []
	});
	await render(UebergabeAmServer, { daten: daten(true), laden });
	await expect.element(page.getByText('Beantragt von Ben und Vera')).toBeVisible();
	await page.getByRole('button', { name: 'Widersprechen…' }).click();
	expect(gesendet).toEqual([]);
	await page.getByRole('dialog').getByRole('button', { name: 'Widersprechen' }).click();
	await vi.waitFor(() => expect(gesendet[0]).toContain('/leitung/uebergabe/widersprechen'));
	await expect.element(page.getByText('Beantragt von Ben und Vera')).not.toBeInTheDocument();
});

it('zeigt nur, was der Server erlaubt', async () => {
	uebergabeSetzen({ antrag: antrag({ zurueckziehen: true }), sperren: [] });
	await render(UebergabeAmServer, { daten: daten(false), laden });
	await expect.element(page.getByRole('button', { name: 'Zurückziehen…' })).toBeVisible();
	expect(page.getByRole('button', { name: 'Bestätigen…' }).query()).toBeNull();
	expect(page.getByRole('button', { name: 'Widersprechen…' }).query()).toBeNull();
});

it('Verantwortliche schlagen vor, solange kein Antrag offen ist, Admins nie', async () => {
	const liste = await render(KontenAmServer, { daten: daten(false), laden, nurLeitung: true });
	await page.getByRole('button', { name: /Cleo/ }).click();
	await expect.element(page.getByText('Als Admin vorschlagen…')).toBeVisible();
	await liste.unmount();

	uebergabeSetzen({ antrag: antrag(), sperren: [] });
	const offen = await render(KontenAmServer, { daten: daten(false), laden, nurLeitung: true });
	expect(page.getByRole('button', { name: /Cleo/ }).query()).toBeNull();
	await offen.unmount();

	uebergabeSetzen();
	await render(KontenAmServer, { daten: daten(true), laden, nurLeitung: true });
	await page.getByRole('button', { name: /Cleo/ }).click();
	expect(page.getByText('Als Admin vorschlagen…').query()).toBeNull();
});
