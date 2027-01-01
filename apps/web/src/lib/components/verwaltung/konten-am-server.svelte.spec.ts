import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { Konto, Uebersicht } from '#lib/testraum/einladungen.ts';
import KontenAmServer from './KontenAmServer.svelte';

/* Einer Gruppenleitung im echten Konto Rechte wegnehmen (Entscheidung 0035). */
const konto = (
	id: string,
	art: Konto['rollen'][number]['art'],
	mehr: Partial<Konto> = {}
): Konto => ({
	id,
	name: id,
	email: '',
	testkonto: false,
	geschuetzt: true,
	ursprung: false,
	ich: false,
	rollen: [{ art, gruppe: art === 'gl' ? 'g' : '' }],
	kinder: [],
	...mehr
});
const daten = (mehr: Partial<Uebersicht> = {}): Uebersicht => ({
	admin: true,
	verwaltet: true,
	ursprung: true,
	gruppen: [{ id: 'g', name: 'Bären' }],
	einladungen: [],
	anfragen: [],
	konten: [
		konto('Hanna', 'admin', { ich: true, ursprung: true }),
		konto('Vera', 'verantwortlich'),
		konto('Gerda', 'gl', { entzogen: ['planen'] })
	],
	...mehr
});
beforeEach(() => {
	vi.stubGlobal('fetch', async () =>
		Response.json({ faktor: { aktiv: false }, passkeys: 0, rollen: [], kinder: [] })
	);
});
afterEach(() => vi.unstubAllGlobals());

it('zeigt, was jemand gerade nicht darf, und öffnet den Dialog mit diesem Stand', async () => {
	await render(KontenAmServer, { daten: daten(), laden: async () => {}, nurLeitung: true });
	await expect
		.element(page.getByRole('list', { name: 'Darf gerade nicht' }))
		.toHaveTextContent('Termine und Infos');
	await page.getByRole('button', { name: /Gerda/ }).click();
	await page.getByText('Rechte einschränken…').click();
	const dialog = page.getByRole('dialog', { name: 'Rechte von Gerda' });
	await expect
		.element(dialog.getByRole('switch', { name: /^Termine und Infos/ }))
		.not.toBeChecked();
	await expect.element(dialog.getByRole('switch', { name: /^Abzeichen/ })).toBeChecked();
	const hinweis = dialog.getByText(/werden ungültig/);
	expect(hinweis.query()).toBeNull();
	await dialog.getByRole('switch', { name: /^Kinder aufnehmen/ }).click();
	await expect.element(hinweis).toBeVisible();

	// Das ⓘ liegt als Dialog im Dialog: Auf und zu lässt alles, wie es ist.
	for (const zu of ['Verstanden', 'Esc']) {
		await dialog.getByRole('button', { name: /Was heißt „Rechte“/ }).click();
		const info = page.getByRole('dialog', { name: 'Rechte', exact: true });
		await expect.element(info.getByText(/Familien einladen/)).toBeVisible();
		if (zu === 'Esc') await userEvent.keyboard('{Escape}');
		else await info.getByRole('button', { name: zu }).click();
		await expect.element(info).not.toBeInTheDocument();
		await expect.element(dialog).toBeVisible();
		await expect.element(hinweis).toBeVisible();
	}
	await expect.element(dialog.getByText(/Passwort ein/)).not.toBeInTheDocument();
});

it.each([
	['Vera', {}],
	['Gerda', { admin: false, ursprung: false }]
])('bei %s gibt es den Eintrag nicht, wenn er nicht passt', async (name, mehr) => {
	await render(KontenAmServer, { daten: daten(mehr), laden: async () => {}, nurLeitung: true });
	await page.getByRole('button', { name: new RegExp(name) }).click();
	expect(page.getByText('Rechte einschränken…').query()).toBeNull();
});
