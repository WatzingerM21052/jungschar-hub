import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { einteilungAnlegen } from '#lib/demo/einteilungAktionen.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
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

	it('im Vorlauf (08.12.2026): Abschnitt mit Kindern, aber noch keine Anwesenheit', async () => {
		amTag('2026-12-08');
		sarahEinteilen(7);
		render(Seite, {} as never);

		await expect.element(abschnitt().getByRole('link', { name: /Lena/ })).toBeVisible();
		// D5: Die Anwesenheit sind Kacheln mit `aria-pressed`, im Vorlauf gibt es keine.
		expect(abschnitt().element().querySelectorAll('button[aria-pressed]')).toHaveLength(0);
	});

	it('vor dem Vorlauf (04.12.2026): kein Abschnitt', async () => {
		amTag('2026-12-04');
		sarahEinteilen(7);
		render(Seite, {} as never);

		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Gruppe Wichtel');
		expect(abschnitt().elements()).toHaveLength(0);
	});

	it('am Tag der Aktion: Anwesenheit mit den Kindern der Einteilung abhaken', async () => {
		amTag('2026-12-12');
		sarahEinteilen(7);
		render(Seite, {} as never);

		const anwesenheit = abschnitt().getByRole('group', {
			name: /Wer war bei Sternsinger-Probe da/
		});
		await expect.element(anwesenheit).toBeVisible();
		expect(anwesenheit.element().querySelectorAll('button[aria-pressed="false"]')).toHaveLength(2);
		await anwesenheit.getByRole('button', { name: 'Lena', exact: true }).click();
		expect(demo.anwesenheit['a-1212']).toEqual(['k-lena']);
		await expect
			.element(anwesenheit.getByRole('button', { name: 'Lena', exact: true }))
			.toHaveAttribute('aria-pressed', 'true');
		await abschnitt().getByRole('button', { name: 'Alle da' }).click();
		expect(new Set(demo.anwesenheit['a-1212'])).toEqual(new Set(['k-lena', 'k-jonas']));
	});

	it('Fix M-5: „Alle da“ nennt nur die tatsächlich eingetragenen Kinder', async () => {
		amTag('2026-12-12');
		sarahEinteilen(7);
		// Jonas ist inzwischen von der Aktion abgemeldet, steht aber noch in der Einteilung.
		demo.termine.find((t) => t.id === 'a-1212')!.fuer = ['k-lena'];
		render(Seite, {} as never);

		await abschnitt().getByRole('button', { name: 'Alle da' }).click();
		expect(demo.anwesenheit['a-1212']).toEqual(['k-lena']);
		expect(meldungen.liste.at(-1)?.text).toMatch(
			/^1 von 2 Kindern für Sternsinger-Probe, .* eingetragen\.$/
		);
	});

	it('Fix M-4: am Tag der Aktion Abzeichen an Kinder der Einteilung vergeben', async () => {
		amTag('2026-12-12');
		sarahEinteilen(7);
		render(Seite, {} as never);

		await abschnitt().getByText('Abzeichen vergeben', { exact: true }).click();
		const kinder = abschnitt().getByRole('group', { name: 'Kinder von Sternsinger-Probe' });
		await expect.element(kinder).toBeVisible();
		expect(kinder.getByRole('checkbox').elements()).toHaveLength(2);
		// Paket 7c: Abzeichen als Kachel wählen (Lena hat die Rallye schon).
		await abschnitt()
			.getByRole('button', { name: /^Herbst/ })
			.click();
		await kinder.getByRole('checkbox', { name: /Lena/ }).click();
		await abschnitt().getByRole('button', { name: 'An 1 Kind vergeben' }).click();
		await page.getByRole('button', { name: 'Ja, vergeben' }).click();
		expect(demo.abzeichen['k-lena'].some((a) => a.datum === '2026-12-12')).toBe(true);
	});

	it('Fix M-4: im Vorlauf kein Abzeichen vergeben', async () => {
		amTag('2026-12-08');
		sarahEinteilen(7);
		render(Seite, {} as never);
		await expect.element(abschnitt()).toBeVisible();
		expect(abschnitt().getByText('Abzeichen vergeben', { exact: true }).elements()).toHaveLength(0);
	});

	it('Fix M-4: ohne Recht „Abzeichen“ kein Abzeichen vergeben', async () => {
		amTag('2026-12-12');
		sarahEinteilen(7);
		demo.personen.find((p) => p.id === 'p-sarah')!.eingeschraenkt = ['abzeichen'];
		render(Seite, {} as never);
		await expect.element(abschnitt().getByRole('button', { name: 'Alle da' })).toBeVisible();
		expect(abschnitt().getByText('Abzeichen vergeben', { exact: true }).elements()).toHaveLength(0);
	});
});
