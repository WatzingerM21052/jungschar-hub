import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { einteilungAnlegen } from '#lib/demo/einteilungAktionen.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * „Für Aktionen eingeteilt“ auf der Gruppenseite (Paket 5b Task 6): Die GL
 * sieht ihre heute geltenden Einteilungen mit den Kindern als Links zum
 * Stammblatt. Als Komponententest mit festem Stichtag, denn E2E läuft mit
 * dem echten Datum. Sarah (GL Wichtel) wird für die Sternsinger-Probe am
 * 12.12.2026 eingeteilt (Lena und Jonas angemeldet).
 */
function amTag(tag: string) {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(new Date(`${tag}T10:00`));
}

function sarahEinteilen(vorlaufTage = 7) {
	demo.ichId = 'p-theresa';
	expect(einteilungAnlegen('p-sarah', 'a-1212', vorlaufTage)).not.toBeNull();
	demo.ichId = 'p-sarah';
}

const abschnitt = () => page.getByRole('region', { name: 'Für Aktionen eingeteilt' });

describe('Gruppenseite: Für Aktionen eingeteilt', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});
	afterEach(() => vi.useRealTimers());

	it('am 12.12.2026: Titel, Kinder als Links zum Stammblatt, „Nur bis … sichtbar.“', async () => {
		amTag('2026-12-12');
		sarahEinteilen();
		render(Seite, {} as never);

		await expect.element(abschnitt()).toBeVisible();
		await expect
			.element(abschnitt().getByRole('heading', { name: 'Sternsinger-Probe' }))
			.toBeVisible();
		const lena = abschnitt().getByRole('link', { name: /Lena/ });
		await expect
			.element(lena)
			.toHaveAttribute('href', expect.stringContaining('/leitung/gruppe/k-lena'));
		await expect.element(abschnitt().getByRole('link', { name: /Jonas/ })).toBeVisible();
		await expect.element(abschnitt().getByText('Nur bis 12.12.2026 sichtbar.')).toBeVisible();
	});

	it('vor der Aktion (11.12.2026) ohne Vorlauf: kein Abschnitt', async () => {
		amTag('2026-12-11');
		sarahEinteilen(0);
		render(Seite, {} as never);

		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Gruppe Wichtel');
		expect(abschnitt().elements()).toHaveLength(0);
	});

	it('GL ohne eigene Gruppe: „Noch keine Gruppe“ und zusätzlich der Abschnitt', async () => {
		amTag('2026-12-12');
		for (const g of demo.gruppen) g.leitung = g.leitung.filter((id) => id !== 'p-sarah');
		sarahEinteilen();
		render(Seite, {} as never);

		await expect.element(page.getByText('Noch keine Gruppe')).toBeVisible();
		await expect.element(abschnitt().getByRole('link', { name: /Lena/ })).toBeVisible();
	});
});
