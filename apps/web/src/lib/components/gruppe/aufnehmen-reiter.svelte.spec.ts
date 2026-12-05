import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import AufnehmenReiter from './AufnehmenReiter.svelte';

/*
 * Paket 7d (Entwurf R4 „Aufnehmen“): ein Stapel „Wartet auf euch“ aus
 * Anmeldungen und eingehenden Wechseln, älteste zuerst, drei sofort, dann
 * „Alle n anzeigen“ mit Blättern. Wechsel nur als schmale Projektion.
 * Startdaten: Mia Hofer (Anmeldung 10.10.) und Ida G. (Wechsel 25.9.).
 */
const HEUTE = '2026-12-04';
const fuechse = () => demo.gruppen.find((g) => g.id === 'fuechse')!;
const briefe = () => [...document.querySelectorAll<HTMLElement>('li.brief')];
const zeigen = () => render(AufnehmenReiter, { gruppe: fuechse(), stichtag: HEUTE });

function anmeldungenDazu(anzahl: number) {
	for (let i = 0; i < anzahl; i++)
		demo.wartend.push({
			id: `w-test-${i}`,
			gruppeId: 'fuechse',
			vorname: `Neu${i}`,
			nachname: `Kind${i}`,
			geburtsdatum: '2017-03-01',
			elternName: `Eltern ${i}`,
			elternKontoId: 'konto-eltern',
			datum: '2026-12-01'
		});
}

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(new Date(`${HEUTE}T10:00`));
	demoZuruecksetzen();
	anmelden('leitung');
});
afterEach(() => vi.useRealTimers());

describe('Aufnehmen: Stapel „Wartet auf euch“', () => {
	it('Anmeldung und Wechsel gemeinsam, älteste zuerst; Wechsel ohne vollen Namen', async () => {
		zeigen();
		await expect.element(page.getByRole('heading', { name: 'Wartet auf euch' })).toBeVisible();
		expect(briefe()).toHaveLength(2);
		expect(briefe()[0].textContent).toContain('Ida G.');
		expect(briefe()[1].textContent).toContain('Mia Hofer');
		expect(briefe()[1].textContent).toContain('Alter passt');
		expect(document.body.textContent).not.toContain('Ida Gruber');
		expect(briefe()[0].textContent).toContain('seit über 2 Wochen offen');
	});

	it('Aufnehmen: Kind ist in der Gruppe, „Zuletzt entschieden“ nennt nur Vorname und Initial', async () => {
		zeigen();
		await page.getByRole('button', { name: 'Aufnehmen Mia Hofer', exact: true }).click();
		await vi.waitFor(() =>
			expect(demo.kinder.some((k) => k.vorname === 'Mia' && k.gruppen.includes('fuechse'))).toBe(
				true
			)
		);
		await expect.element(page.getByText(/^Mia H\. · aufgenommen am/)).toBeVisible();
		expect(briefe()).toHaveLength(1);
	});

	it('Wechsel ablehnen nur nach Rückfrage', async () => {
		zeigen();
		await page.getByRole('button', { name: 'Ablehnen Ida G.', exact: true }).click();
		await page
			.getByRole('dialog', { name: 'Wechsel von Ida ablehnen?' })
			.getByRole('button', { name: 'Ablehnen' })
			.click();
		await vi.waitFor(() =>
			expect(demo.wechsel.some((w) => w.nachGruppe === 'fuechse')).toBe(false)
		);
		expect(briefe()).toHaveLength(1);
	});

	it('ohne Recht „Kinder aufnehmen“ keine Knöpfe bei Anmeldungen', async () => {
		demo.personen.find((p) => p.id === demo.ichId)!.eingeschraenkt = ['aufnehmen'];
		zeigen();
		await expect.element(page.getByRole('heading', { name: 'Wartet auf euch' })).toBeVisible();
		expect(page.getByRole('button', { name: /^Aufnehmen Mia/ }).elements()).toHaveLength(0);
		await expect.element(page.getByRole('button', { name: 'Annehmen Ida G.' })).toBeVisible();
	});

	it('nichts offen: ruhiger Hinweis', async () => {
		demo.wartend.length = 0;
		demo.wechsel.length = 0;
		zeigen();
		await expect
			.element(page.getByText('Alles erledigt – gerade wartet niemand auf euch.'))
			.toBeVisible();
	});
});

describe('Aufnehmen: jede Größe passt', () => {
	it('50 Anmeldungen: drei sofort, dann „Alle anzeigen“ mit höchstens 20 je Seite', async () => {
		anmeldungenDazu(50);
		zeigen();
		expect(briefe()).toHaveLength(3);
		await page.getByRole('button', { name: 'Alle 52 anzeigen' }).click();
		expect(briefe()).toHaveLength(20);
		await expect.element(page.getByText('1–20 von 52')).toBeVisible();
		await page.getByRole('button', { name: 'Nächste Seite' }).click();
		await expect.element(page.getByText('21–40 von 52')).toBeVisible();
	});
});
