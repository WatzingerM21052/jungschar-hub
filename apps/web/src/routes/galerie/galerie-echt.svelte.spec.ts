import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { serverAktionenSetzen } from '#lib/echt/aktionen.svelte.ts';
import { serverGalerieSetzen } from '#lib/echt/galerie.svelte.ts';
import { waehle } from '#lib/klappwahl-test.ts';
import { alleMeldungenSchliessen, meldungen } from '#lib/meldung.svelte.ts';
import { startAktionen } from '#lib/demo/aktionen.ts';
import { geraet } from '#lib/testraum/art.ts';
import type { ServerAlbum, ServerGalerie } from '#lib/testraum/galerie.ts';
import Seite from './+page.svelte';
import Albumseite from './[id]/+page.svelte';

/* Galerie im echten Konto (Entscheidung 0024), mit nachgestelltem Server. */
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status });
const album = (mehr: Partial<ServerAlbum> = {}): ServerAlbum => ({
	id: 'a1',
	titel: 'Seelager',
	tag: '2026-07-10',
	sichtbarkeit: 'jungschar',
	bild: 'zeltlager',
	erstellt: Date.now(),
	anzahl: 0,
	...mehr
});
let da: ServerGalerie | null;
let gesendet: [string, Record<string, unknown>][];
let antwort: () => Response;

beforeEach(() => {
	demoZuruecksetzen();
	geraet.echt = true;
	da = { leitung: true, alben: [album()] };
	gesendet = [];
	antwort = () => json({ ok: true });
	serverAktionenSetzen({
		aktionen: startAktionen.map((a) => ({ ...a, angemeldet: 0 })),
		meine: [],
		kinder: []
	});
	vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
		if (url.includes('/fotos/album/')) return json({ fotos: [] });
		if (init?.method !== 'POST') return da ? json(da) : json({}, 503);
		gesendet.push([url.split('/').at(-1)!, JSON.parse(init.body as string)]);
		return antwort();
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	alleMeldungenSchliessen();
	serverGalerieSetzen(null);
	serverAktionenSetzen(null);
	geraet.echt = false;
	demoZuruecksetzen();
});
const menue = async (punkt: string, rolle: 'menuitem' | 'menuitemradio' = 'menuitem') => {
	await page.getByRole('button', { name: 'Weitere Aktionen: Seelager' }).click();
	await page.getByRole(rolle, { name: punkt }).click();
};

describe('Familie', () => {
	it('sieht jedes Album, das der Server schickt, ohne Knöpfe der Leitung', async () => {
		da = { leitung: false, alben: [album({ sichtbarkeit: 'teilnehmende', aktion: 'x' })] };
		await render(Seite, {} as never);
		await expect.element(page.getByRole('link', { name: 'Seelager' })).toBeVisible();
		await expect.element(page.getByText('10. Juli 2026 · noch keine Fotos')).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Album anlegen' }))
			.not.toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: /^Weitere Aktionen/ }))
			.not.toBeInTheDocument();
		// Im echten Konto gibt es keine Platzhalter-Fotos.
		expect(document.body.textContent).not.toContain('Platzhalter');
	});
});

describe('Leitung', () => {
	it('ein zweiter Versuch beim Anlegen schickt dieselbe Kennung', async () => {
		da = { leitung: true, alben: [] };
		await render(Seite, {} as never);
		await page.getByRole('button', { name: 'Album anlegen' }).click();
		await page.getByLabelText('Name').fill('Badetag');
		antwort = () => json({}, 503);
		const knopf = page.getByRole('button', { name: 'Anlegen', exact: true });
		await knopf.click();
		await expect.element(page.getByRole('alert')).toBeVisible();
		antwort = () => json({ ok: true });
		await knopf.click();
		await expect.poll(() => gesendet.length).toBe(2);
		expect(gesendet[0][1]).toMatchObject({ titel: 'Badetag', neu: true, aktion: null });
		expect(gesendet[1]).toEqual(gesendet[0]);
		await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
	});

	it('„Öffentlich“ fragt nach, bevor etwas passiert', async () => {
		await render(Seite, {} as never);
		await page.getByRole('button', { name: 'Weitere Aktionen: Seelager' }).click();
		await page.getByRole('menuitemradio', { name: 'Öffentlich' }).click();
		await expect.element(page.getByText('Öffentlich heißt: für alle im Internet')).toBeVisible();
		expect(gesendet).toEqual([]);
		await page.getByRole('button', { name: 'Ja, öffentlich' }).click();
		await expect.poll(() => gesendet.length).toBe(1);
		expect(gesendet[0][1]).toMatchObject({ neu: false, sichtbarkeit: 'oeffentlich' });
		await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
	});

	it('„Nur wer dabei war“ fragt nach der Aktion', async () => {
		await render(Seite, {} as never);
		await page.getByRole('button', { name: 'Weitere Aktionen: Seelager' }).click();
		await page.getByRole('menuitemradio', { name: 'Nur wer dabei war' }).click();
		await expect.element(page.getByText(/^Wähle die Aktion/)).toBeVisible();
		await page.getByRole('button', { name: 'Speichern' }).click();
		expect(gesendet).toEqual([]);
		const lager = startAktionen.find((a) => a.id === 'lager-2027')!;
		await waehle(
			page.getByRole('combobox', { name: /Zu welcher Aktion/ }),
			new RegExp(`^${lager.titel}`)
		);
		await page.getByRole('button', { name: 'Speichern' }).click();
		await expect.poll(() => gesendet.length).toBe(1);
		// Beim Bearbeiten bleiben Name und Datum, wie sie sind.
		expect(gesendet[0][1]).toMatchObject({
			neu: false,
			titel: 'Seelager',
			tag: '2026-07-10',
			sichtbarkeit: 'teilnehmende',
			aktion: 'lager-2027'
		});
		await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
		await expect.poll(() => meldungen.liste.length).toBe(1);
	});

	it('löschen und zurückholen; klappt es nicht, bleibt der Dialog offen', async () => {
		await render(Seite, {} as never);
		await menue('Album löschen');
		antwort = () => json({}, 503);
		await page.getByRole('button', { name: 'Ja, löschen' }).click();
		await expect.element(page.getByRole('alert')).toBeVisible();
		expect(meldungen.liste).toHaveLength(0);
		antwort = () => {
			da!.alben = [];
			return json({ ok: true });
		};
		await page.getByRole('button', { name: 'Ja, löschen' }).click();
		await expect.element(page.getByText('Noch keine Alben')).toBeVisible();
		await meldungen.liste[0].rueckgaengig!();
		expect(gesendet.at(-1)).toEqual(['weg', { id: 'a1', weg: false }]);
	});
});

it('Albumseite: noch keine Fotos, und Fremdes bleibt verborgen', async () => {
	const { unmount } = await render(Albumseite, {
		data: { id: 'a1' },
		params: { id: 'a1' }
	} as never);
	await expect.element(page.getByText('Noch keine Fotos', { exact: true })).toBeVisible();
	expect(document.querySelectorAll('.fotos .kachel')).toHaveLength(0);
	await unmount();
	await render(Albumseite, { data: { id: 'zz' }, params: { id: 'zz' } } as never);
	await expect.element(page.getByText('Dieses Album ist nicht für dich freigegeben')).toBeVisible();
});

it('ohne Verbindung steht nie „keine Alben“ da', async () => {
	da = null;
	await render(Seite, {} as never);
	await expect.element(page.getByText(/^Darum fehlen hier die Alben/)).toBeVisible();
	await expect.element(page.getByText('Noch keine Alben')).not.toBeInTheDocument();
	da = { leitung: true, alben: [] };
	await page.getByRole('button', { name: 'Noch einmal versuchen' }).click();
	await expect.element(page.getByText('Noch keine Alben')).toBeVisible();
});
