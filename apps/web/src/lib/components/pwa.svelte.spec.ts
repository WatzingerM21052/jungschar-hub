import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { pwa, pwaStarten } from '#lib/pwa/zustand.svelte.ts';
import AktualisierungsHinweis from './AktualisierungsHinweis.svelte';
import AppInstallieren from './AppInstallieren.svelte';
import OfflineMarke from './OfflineMarke.svelte';

// Rework P9e2: Die Bausteine lesen nur den Zustand `pwa`; hier wird er direkt gesetzt.
beforeEach(() =>
	Object.assign(pwa, { online: true, neueVersion: false, angebot: false, installiert: false })
);

describe('OfflineMarke', () => {
	const marke = () => page.getByRole('button', { name: 'Offline. Was heißt das?' });

	it('steht nur ohne Verbindung da und erklärt sich', async () => {
		await render(OfflineMarke);
		await expect.element(marke()).not.toBeInTheDocument();
		pwa.online = false;
		await expect.element(marke()).toBeVisible();
		await marke().click();
		await expect
			.element(page.getByRole('dialog').getByText(/keine Internetverbindung/))
			.toBeVisible();
	});

	it('folgt den Ereignissen „offline“ und „online“ des Browsers', async () => {
		const aufraeumen = pwaStarten();
		await render(OfflineMarke);
		window.dispatchEvent(new Event('offline'));
		await expect.element(marke()).toBeVisible();
		window.dispatchEvent(new Event('online'));
		await expect.element(marke()).not.toBeInTheDocument();
		aufraeumen();
		// Nach dem Aufräumen hört niemand mehr zu.
		window.dispatchEvent(new Event('offline'));
		expect(pwa.online).toBe(true);
	});
});

describe('AktualisierungsHinweis', () => {
	const hinweis = () => page.getByRole('group', { name: 'Neue Version' });

	it('erscheint erst mit einer wartenden Version; „Später“ blendet ihn aus', async () => {
		await render(AktualisierungsHinweis);
		await expect.element(hinweis()).not.toBeInTheDocument();
		pwa.neueVersion = true;
		await expect.element(hinweis().getByText('Neue Version verfügbar.')).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Aktualisieren' })).toBeVisible();
		await page.getByRole('button', { name: 'Später' }).click();
		await expect.element(hinweis()).not.toBeInTheDocument();
	});
});

describe('AppInstallieren', () => {
	const immer = /funktioniert auch ohne Internet/;

	it('ohne Angebot des Browsers: Hinweis auf das Browser-Menü', async () => {
		await render(AppInstallieren);
		await expect.element(page.getByText(/Im Menü deines Browsers/)).toBeVisible();
		await expect.element(page.getByText(immer)).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Installieren' }))
			.not.toBeInTheDocument();
	});

	it('mit Angebot: Knopf „Installieren“; nach der Installation die Bestätigung', async () => {
		pwa.angebot = true;
		await render(AppInstallieren);
		await expect.element(page.getByRole('button', { name: 'Installieren' })).toBeVisible();
		pwa.installiert = true;
		await expect.element(page.getByText(/auf diesem Gerät installiert/)).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Installieren' }))
			.not.toBeInTheDocument();
		await expect.element(page.getByText(immer)).toBeVisible();
	});

	it('das Ereignis des Browsers schaltet den Knopf frei', async () => {
		const aufraeumen = pwaStarten();
		await render(AppInstallieren);
		window.dispatchEvent(new Event('beforeinstallprompt'));
		await expect.element(page.getByRole('button', { name: 'Installieren' })).toBeVisible();
		window.dispatchEvent(new Event('appinstalled'));
		await expect.element(page.getByText(/auf diesem Gerät installiert/)).toBeVisible();
		aufraeumen();
	});
});
