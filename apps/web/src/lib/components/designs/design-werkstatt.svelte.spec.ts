import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import {
	DESIGNS,
	design,
	designSeitenFuer,
	designSetzen,
	designsZuruecksetzen
} from '#lib/darstellung/designs.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { bereichBetreten } from '#lib/demo/bereich.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import DesignWerkstatt from './DesignWerkstatt.svelte';
import { passBewegung, passBewegungSetzen } from '#lib/pass/bewegung.svelte.ts';

/*
 * Design-Werkstatt (User 6.12.): alle wählbaren Entwürfe in einem Dialog.
 * Bereiche links, Bühne mit Skizze und Varianten rechts, Wahl gilt sofort.
 */
const familie = () => designSeitenFuer(false).length;
const dialog = () => page.getByRole('dialog', { name: 'Designs gestalten' });
const bereiche = () => dialog().getByRole('navigation', { name: 'Bereiche' });
/** Am Handy (schmaler Testbrowser) erst zurück zur Liste, dann den Bereich. */
async function bereichOeffnen(titel: string) {
	const zurueck = document.querySelector<HTMLElement>('.werkstatt .zurueck');
	if (zurueck && zurueck.offsetParent !== null) zurueck.click();
	await bereiche()
		.getByRole('button', { name: new RegExp(titel) })
		.click();
}
/** Zähler steht in der Liste: am Handy dorthin zurück. */
async function zaehlerIst(text: string) {
	const zurueck = document.querySelector<HTMLElement>('.werkstatt .zurueck');
	if (zurueck && zurueck.offsetParent !== null) zurueck.click();
	await expect.element(dialog().getByText(text)).toBeVisible();
}

describe('Design-Werkstatt', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		designsZuruecksetzen();
	});
	afterEach(() => designsZuruecksetzen());

	it('Familie sieht alle Bereiche für alle und den Abenteuer-Pass', async () => {
		demo.rolle = 'eltern';
		render(DesignWerkstatt, { offen: true });
		await expect.element(dialog()).toBeVisible();
		for (const titel of ['Neuigkeiten', 'Minis-Plan', 'Aktionen', 'Abenteuer-Pass'])
			await expect
				.element(bereiche().getByRole('button', { name: new RegExp(titel) }))
				.toBeVisible();
	});

	it('Pass-Heft hat den Schalter für Animationen (Standard aus), andere Varianten nicht', async () => {
		demo.rolle = 'eltern';
		render(DesignWerkstatt, { offen: true });
		await bereichOeffnen('Abenteuer-Pass');
		const schalter = dialog().getByRole('switch', { name: /Animationen im Pass-Heft/ });
		try {
			await expect.element(schalter).not.toBeChecked();
			await schalter.click();
			expect(passBewegung()).toBe(true);
			designSetzen('pass', 'album');
			await expect.poll(() => schalter.elements().length).toBe(0);
		} finally {
			passBewegungSetzen(false);
		}
	});

	it('Leitung ohne eigene Kinder sieht den Abenteuer-Pass nicht', async () => {
		anmelden('leitungWichtel');
		render(DesignWerkstatt, { offen: true });
		await expect.element(bereiche().getByRole('button', { name: /Neuigkeiten/ })).toBeVisible();
		await expect.element(bereiche().getByRole('button', { name: /Anmeldungen/ })).toBeVisible();
		expect(
			bereiche()
				.getByRole('button', { name: /Abenteuer-Pass/ })
				.query()
		).toBeNull();
	});

	it('Leitung, die zugleich Elternteil ist, sieht beides (User 6.12.)', async () => {
		anmelden('leitung');
		bereichBetreten('leitung');
		render(DesignWerkstatt, { offen: true });
		for (const titel of ['Anmeldungen', 'Meine Kinder', 'Abenteuer-Pass'])
			await expect
				.element(bereiche().getByRole('button', { name: new RegExp(titel) }))
				.toBeVisible();
	});

	it('Bereich wechseln, Variante wählen: Skizze, Name und Zähler folgen', async () => {
		demo.rolle = 'eltern';
		render(DesignWerkstatt, { offen: true });
		await bereiche()
			.getByRole('button', { name: /Aktionen/ })
			.click();
		const gruppe = dialog().getByRole('radiogroup', { name: 'Aktionen' });
		await expect.element(gruppe.getByRole('radio', { name: /^Eintrittskarte/ })).toBeChecked();
		await gruppe.getByText('Bühne', { exact: true }).click();
		expect(design('aktionen')).toBe('buehne');
		await expect.element(gruppe.getByRole('radio', { name: /^Bühne/ })).toBeChecked();
		await zaehlerIst(`1 von ${familie()} angepasst`);
		// Die Kachel des Bereichs zeigt die neue Wahl.
		const kachel = [...document.querySelectorAll('.werkstatt .bereich')].find((b) =>
			b.textContent?.includes('Aktionen')
		);
		expect(kachel?.textContent).toContain('Bühne');
	});

	it('jede Variante hat eine eigene Skizze (keine leere Ersatzskizze)', async () => {
		demo.rolle = 'eltern';
		render(DesignWerkstatt, { offen: true });
		await expect.element(dialog()).toBeVisible();
		const geprueft = new Set<string>();
		for (const leitung of [false, true]) {
			if (leitung) anmelden('leitungWichtel');
			else demo.hauptrolle = 'eltern';
			for (const seite of designSeitenFuer(leitung)) {
				const e = DESIGNS[seite];
				await bereichOeffnen(e.titel);
				const bilder = document.querySelectorAll('.variante .v-bild svg');
				expect(bilder.length, seite).toBe(e.varianten.length);
				for (const svg of bilder) expect(svg.querySelector('.ersatz'), seite).toBeNull();
				geprueft.add(seite);
			}
		}
		expect([...geprueft].sort()).toEqual(Object.keys(DESIGNS).sort());
	});

	it('„Alles auf Standard“ setzt alles zurück, Escape schließt', async () => {
		demo.rolle = 'eltern';
		designSetzen('neuigkeiten', 'brett');
		designSetzen('pass', 'karte');
		render(DesignWerkstatt, { offen: true });
		await expect.element(dialog().getByText(`2 von ${familie()} angepasst`)).toBeVisible();
		await dialog().getByRole('button', { name: 'Alles auf Standard' }).click();
		expect(design('neuigkeiten')).toBe('zeitleiste');
		expect(design('pass')).toBe('heft');
		await expect.element(dialog().getByText('Alles im Standard')).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.element(dialog()).not.toBeInTheDocument();
	});
});
