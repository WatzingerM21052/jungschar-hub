import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import { einteilungAnlegen } from '#lib/demo/einteilungAktionen.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import EinteilungAnlegen from './EinteilungAnlegen.svelte';

/*
 * „Für eine Aktion einteilen…“ (Paket 5b Task 6, Gesamt-Review F6): Der
 * Leertext sagt, warum nichts zur Wahl steht, und eine Auswahl springt nicht
 * zurück, wenn sich die Aktionen ändern, während der Dialog offen ist.
 * Am 13.10. sind a-1107 (Lena) und a-1212 (Lena, Jonas) einteilbar.
 */
const STICHTAG = '2026-10-13';
const person = (id: string) => demo.personen.find((p) => p.id === id)!;
const termin = (id: string) => demo.termine.find((t) => t.id === id)!;

describe('EinteilungAnlegen', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-johanna';
	});

	it('schon für alle Aktionen eingeteilt: eigener Leertext', async () => {
		expect(einteilungAnlegen('p-katrin', 'a-1107')).not.toBeNull();
		expect(einteilungAnlegen('p-katrin', 'a-1212')).not.toBeNull();
		render(EinteilungAnlegen, { person: person('p-katrin'), stichtag: STICHTAG, offen: true });
		await expect
			.element(page.getByText('Katrin ist schon für alle Aktionen mit Anmeldungen eingeteilt.'))
			.toBeVisible();
		expect(page.getByText('Gerade gibt es keine Aktion mit Anmeldungen.').elements()).toHaveLength(
			0
		);
	});

	it('ohne einteilbare Aktion: der bisherige Leertext', async () => {
		termin('a-1107').fuer = [];
		termin('a-1212').fuer = [];
		render(EinteilungAnlegen, { person: person('p-katrin'), stichtag: STICHTAG, offen: true });
		await expect
			.element(page.getByText('Gerade gibt es keine Aktion mit Anmeldungen.'))
			.toBeVisible();
	});

	it('die Auswahl bleibt, wenn sich die Aktionen bei offenem Dialog ändern', async () => {
		render(EinteilungAnlegen, { person: person('p-sarah'), stichtag: STICHTAG, offen: true });
		const radio = page.getByRole('radio', { name: /Sternsinger-Probe/ });
		await radio.click();
		await expect.element(radio).toBeChecked();

		// Eine neue Anmeldung für a-1107 ändert die Liste der Aktionen.
		termin('a-1107').fuer = [...(termin('a-1107').fuer ?? []), 'k-ben'];
		await tick();
		await expect.element(radio).toBeChecked();
	});

	it('Vorlauf: vorausgewählt 7, der Satz nennt das Datum und folgt der Eingabe', async () => {
		render(EinteilungAnlegen, { person: person('p-sarah'), stichtag: STICHTAG, offen: true });
		const vorlauf = page.getByLabelText('Vorlauf in Tagen');
		await expect.element(vorlauf).toHaveValue(7);
		await page.getByRole('radio', { name: /Sternsinger-Probe/ }).click();
		await expect
			.element(
				page.getByText(
					'Sarah sieht die Stammblätter dieser Kinder ab 05.12.2026 bis zum Ende der Aktion.'
				)
			)
			.toBeVisible();
		await vorlauf.fill('0');
		await expect
			.element(
				page.getByText(
					'Sarah sieht die Stammblätter dieser Kinder ab 12.12.2026 bis zum Ende der Aktion.'
				)
			)
			.toBeVisible();
		await vorlauf.fill('3');
		await page.getByRole('button', { name: 'Einteilen' }).click();
		expect(demo.einteilungen).toHaveLength(1);
		expect(demo.einteilungen[0]).toMatchObject({ von: '2026-12-09', vorlaufTage: 3 });
	});

	it('Vorlauf außerhalb von 0 bis 30: Fehler, keine Einteilung', async () => {
		render(EinteilungAnlegen, { person: person('p-sarah'), stichtag: STICHTAG, offen: true });
		await page.getByRole('radio', { name: /Sternsinger-Probe/ }).click();
		const vorlauf = page.getByLabelText('Vorlauf in Tagen');
		for (const falsch of ['31', '-1', '']) {
			await vorlauf.fill(falsch);
			await page.getByRole('button', { name: 'Einteilen' }).click();
			await expect
				.element(page.getByText('Bitte gib eine ganze Zahl von 0 bis 30 ein.'))
				.toBeVisible();
			await expect.element(vorlauf).toHaveAttribute('aria-invalid', 'true');
		}
		expect(demo.einteilungen).toHaveLength(0);
	});
});
