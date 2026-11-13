import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoStichtag } from '#lib/demo/termine.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import AnfragenBearbeiten, { anfragenZahlen } from './AnfragenBearbeiten.svelte';

/*
 * Rework P12c (E-P12c-2/3): Filterleiste mit allen Arten und Zahl, leere
 * Filter mit kurzem Leerzustand, Hinweise als eigener Filter, der bei „Alle
 * (n)“ nicht mitzählt. Theresa ist Verantwortliche.
 */
const heute = demoStichtag(tagSchluessel(new Date()));
const radio = (name: string) => page.getByRole('radio', { name, exact: true });
const beschriftungen = () =>
	[...document.querySelectorAll<HTMLElement>('[role="radiogroup"] label')].map((l) =>
		l.textContent!.trim()
	);

describe('Anfragen: Filterleiste', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('verantwortlich');
	});

	it('zeigt immer alle Arten mit Zahl, „Alle“ ohne Hinweise', async () => {
		const z = anfragenZahlen(heute);
		render(AnfragenBearbeiten);
		expect(beschriftungen()).toEqual([
			`Alle (${z.alle})`,
			`Löschanfragen (${z.loeschen})`,
			`Gruppenauflösungen (${z.aufloesen})`,
			`Admin-Übergaben (${z.uebergabe})`,
			`Massen-Löschungen (${z.massen})`,
			`Hinweise (${z.hinweise})`
		]);
		expect(z.alle).toBe(z.loeschen + z.aufloesen + z.uebergabe + z.massen);
		// Paul und Hannah aus den Startdaten: zwei Hinweise, die nicht als Anfrage zählen.
		expect(z.hinweise).toBe(2);
		await expect.element(radio(`Alle (${z.alle})`)).toBeChecked();
		// Hinweise ist abgesetzt.
		const hinweise = [...document.querySelectorAll('[role="radiogroup"] label')].at(-1)!;
		expect(hinweise.classList.contains('abgesetzt')).toBe(true);
		// Unter „Alle“ stehen die Hinweise wie bisher getrennt unten.
		await expect
			.element(page.getByText('Nur Hinweise, es wird nichts automatisch gelöscht.'))
			.toBeVisible();
	});

	it('ein Filter zeigt nur seine Art, leere Filter sagen kurz „Keine …“', async () => {
		const z = anfragenZahlen(heute);
		render(AnfragenBearbeiten);

		await radio(`Löschanfragen (${z.loeschen})`).click();
		if (z.loeschen)
			await expect.element(page.getByRole('heading', { name: 'Löschanfragen' })).toBeVisible();
		else await expect.element(page.getByText('Keine Löschanfragen.')).toBeVisible();
		expect(document.body.textContent).not.toContain('Nur Hinweise, es wird nichts');

		await radio(`Gruppenauflösungen (${z.aufloesen})`).click();
		if (!z.aufloesen)
			await expect.element(page.getByText('Keine Gruppenauflösungen.')).toBeVisible();

		await radio(`Massen-Löschungen (${z.massen})`).click();
		if (!z.massen) await expect.element(page.getByText('Keine Massen-Löschungen.')).toBeVisible();

		// Admin-Übergabe: ohne Antrag der Leersatz, „Übergabe beantragen…“ bleibt erreichbar.
		await radio(`Admin-Übergaben (${z.uebergabe})`).click();
		if (!z.uebergabe)
			await expect.element(page.getByText('Keine offene Admin-Übergabe.')).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Übergabe beantragen…' })).toBeVisible();

		await radio(`Hinweise (${z.hinweise})`).click();
		await expect.element(page.getByRole('region', { name: 'Hinweise', exact: true })).toBeVisible();
		expect(document.body.textContent).not.toContain('Übergabe beantragen');
	});

	it('ohne Hinweise: „Keine Hinweise.“, die Zahl im Filter ist 0', async () => {
		// Paul bekommt eine Gruppe, Hannah ein eigenes Konto: beide Hinweise sind weg.
		for (const k of demo.kinder) {
			if (k.vorname === 'Paul' && k.nachname === 'Wagner') k.gruppen = ['fuechse'];
			if (k.vorname === 'Hannah' && k.nachname === 'Leitner') k.selbst = 'k-test-hannah';
		}
		expect(anfragenZahlen(heute).hinweise).toBe(0);
		render(AnfragenBearbeiten);
		await radio('Hinweise (0)').click();
		await expect.element(page.getByText('Keine Hinweise.')).toBeVisible();
	});

	it('GL sieht Admin-Übergaben, Massen-Löschungen und Hinweise nicht als Filter', async () => {
		anmelden('leitung');
		render(AnfragenBearbeiten);
		expect(beschriftungen().map((b) => b.replace(/ \(\d+\)$/, ''))).toEqual([
			'Alle',
			'Löschanfragen',
			'Gruppenauflösungen'
		]);
	});
});
