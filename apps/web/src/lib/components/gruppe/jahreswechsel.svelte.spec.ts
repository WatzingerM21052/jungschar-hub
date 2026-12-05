import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Jahreswechsel from './Jahreswechsel.svelte';

/*
 * Jahreswechsel-Reiter (Redesign Entwurf 5.12.), fester Stichtag 5.10.2026
 * als Leitung Katrin (Füchse). Felix Moser (11) wächst heraus und passt zu
 * den Adlern.
 */
const OKTOBER = '2026-10-05';
const fuechse = () => demo.gruppen.find((g) => g.id === 'fuechse')!;
const zeigen = (extra: Record<string, unknown> = {}) =>
	render(Jahreswechsel, { gruppe: fuechse(), stichtag: OKTOBER, ...extra });
const felix = () => demo.kinder.find((k) => k.id === 'k-felix')!;
/** Weitere Kinder, die aus den Füchsen herauswachsen (Kopien von Felix). */
function mehrHerauswachsende(n: number, geburtsdatum = '2015-03-01') {
	for (let i = 0; i < n; i++)
		demo.kinder.push({
			...felix(),
			id: `k-test-${i}`,
			vorname: `Test${String(i).padStart(2, '0')}`,
			nachname: 'Muster',
			geburtsdatum
		});
}

describe('Jahreswechsel', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-katrin';
	});

	it('Kopfkarte: Jungscharjahr, Frist und was noch offen ist', async () => {
		zeigen();
		await expect
			.element(page.getByRole('heading', { name: 'Neues Jungscharjahr 2026/27' }))
			.toBeVisible();
		await expect.element(page.getByText('noch 26 Tage')).toBeVisible();
		await expect.element(page.getByText('Felix: Wechsel zu Adler vorschlagen')).toBeVisible();
		await expect.element(page.getByRole('img', { name: '0 von 1 Kindern geklärt' })).toBeVisible();
	});

	it('Wechsel vorschlagen: Karte zeigt Verlauf, Zurückziehen macht sie wieder offen', async () => {
		zeigen();
		const karte = page.getByRole('listitem').filter({ hasText: 'Felix Moser' });
		await expect.element(karte.getByText(/passt zu Gruppe Adler/)).toBeVisible();
		await karte.getByRole('button', { name: /^Wechsel vorschlagen/ }).click();
		await expect.element(karte.getByText(/Wechsel zu Adler vorgeschlagen/)).toBeVisible();
		await expect
			.element(
				karte.getByRole('list', { name: 'Verlauf für Felix' }).getByText('Adler entscheidet')
			)
			.toBeVisible();
		await expect.element(page.getByRole('img', { name: '1 von 1 Kindern geklärt' })).toBeVisible();
		await karte.getByRole('button', { name: /^Zurückziehen/ }).click();
		await expect.element(karte.getByRole('button', { name: /^Wechsel vorschlagen/ })).toBeVisible();
		await expect.element(karte.getByRole('link', { name: /^Macht nicht weiter\?/ })).toBeVisible();
	});

	it('ohne passende Gruppe: Hinweis statt Knopf', async () => {
		mehrHerauswachsende(1, '2011-02-01');
		zeigen();
		const karte = page.getByRole('listitem').filter({ hasText: 'Test00 Muster' });
		await expect.element(karte.getByText(/keine Gruppe passt/)).toBeVisible();
		expect(karte.getByRole('button', { name: /^Wechsel vorschlagen/ }).elements()).toHaveLength(0);
		await expect.element(page.getByText('Test00: klären, ob es weitergeht')).toBeVisible();
	});

	it('„Daten noch aktuell?“: Ring und Namen im Oktober, sonst nur Hinweis', async () => {
		zeigen();
		await expect
			.element(page.getByRole('img', { name: /^\d+ von \d+ Familien haben ihre Daten bestätigt$/ }))
			.toBeVisible();
		await expect.element(page.getByText('Noch nicht bestätigt')).toBeVisible();
	});

	it('„Daten noch aktuell?“: außerhalb von September/Oktober nur ein Hinweis', async () => {
		zeigen({ stichtag: '2026-11-29' });
		await expect
			.element(page.getByText(/^Im September und Oktober bekommen die Eltern/))
			.toBeVisible();
		expect(page.getByRole('img', { name: /Familien haben ihre Daten/ }).elements()).toHaveLength(0);
	});

	it('wer bleibt, steht nach Alter; eingehende Wechsel führen zu „Aufnehmen“', async () => {
		const teil = vi.fn();
		demo.wechsel.push({
			id: 'x-test',
			kindId: 'k-ida',
			vonGruppe: 'wichtel',
			nachGruppe: 'fuechse',
			vonId: 'p-sarah',
			vonName: 'Sarah',
			datum: '2026-10-01'
		});
		zeigen({ onteil: teil });
		await expect
			.element(page.getByRole('img', { name: /^Alter der Kinder, die bleiben:/ }))
			.toBeVisible();
		await page.getByRole('button', { name: /Kommen zu euch/ }).click();
		expect(teil).toHaveBeenCalledWith('aufnehmen');
	});

	it('viele Kinder: Filter nach Stand und Blättern ab 20', async () => {
		mehrHerauswachsende(44);
		demo.wechsel.push({
			id: 'x-felix',
			kindId: 'k-felix',
			vonGruppe: 'fuechse',
			nachGruppe: 'adler',
			vonId: 'p-katrin',
			vonName: 'Katrin',
			datum: '2026-09-20'
		});
		zeigen();
		const liste = page.getByRole('region', { name: 'Wachsen heraus' });
		await expect.element(liste.getByRole('navigation', { name: /^Seiten:/ })).toBeVisible();
		expect(
			liste
				.getByRole('listitem')
				.filter({ hasText: /\d+ Jahre/ })
				.elements().length
		).toBe(20);
		await page.getByRole('radio', { name: 'Vorgeschlagen 1' }).click();
		await expect.element(liste.getByText('Felix Moser')).toBeVisible();
		expect(liste.getByText('Test00 Muster').elements()).toHaveLength(0);
	});
});
