import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen } from '#lib/meldung.svelte.ts';
import Seite from './+page.svelte';

/*
 * Konto & Sicherheit (Rework P13, Brief §15): vier Abschnitte in fester
 * Reihenfolge, alles deaktiviert außer der Attrappe „E-Mail ändern“ mit der
 * Rückfrage „Stimmt diese Adresse?“ (E4). Die Leitung sieht die 2FA-Pflicht (E3).
 */
const ueberschriften = () =>
	[...document.querySelectorAll('section.abschnitt h2')].map((h) => h.textContent?.trim());
const dialogText = () =>
	(document.querySelector('dialog[open]')?.textContent ?? '').replace(/\s+/g, ' ');

describe('Konto & Sicherheit', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		meldungen.liste.length = 0;
	});

	it('zeigt vier Abschnitte, der Gefahrenbereich steht am Ende', async () => {
		anmelden('eltern');
		await render(Seite);
		expect(ueberschriften()).toEqual([
			'Kontodaten',
			'Passwort',
			'Anmeldemethoden',
			'Deine Daten und dein Konto'
		]);
		// Nichts lässt sich ändern, nur die Attrappe „E-Mail ändern“ ist bedienbar.
		const aktiv = [...document.querySelectorAll<HTMLButtonElement>('section.abschnitt button')]
			.filter((b) => !b.disabled && b.getAttribute('aria-disabled') !== 'true')
			.map((b) => b.textContent?.trim());
		expect(aktiv).toEqual(['E-Mail ändern']);
		expect(document.body.textContent).not.toContain('Pflicht für die Leitung');
	});

	it('Leitung: der zweite Faktor ist als Pflicht markiert', async () => {
		anmelden('leitung');
		await render(Seite);
		expect(document.body.textContent).toContain('Pflicht für die Leitung');
	});

	it('E-Mail ändern: Prüfung, Rückfrage mit der Adresse, nichts wird geändert', async () => {
		anmelden('eltern');
		await render(Seite);
		await page.getByRole('button', { name: 'E-Mail ändern' }).click();
		const feld = page.getByLabelText('Neue E-Mail-Adresse');
		await feld.fill('keine-adresse');
		await page.getByRole('button', { name: 'Weiter' }).click();
		expect(dialogText()).toContain('vollständige E-Mail-Adresse');

		await feld.fill('neu@example.org');
		await page.getByRole('button', { name: 'Weiter' }).click();
		await expect
			.element(page.getByRole('heading', { name: 'Stimmt diese Adresse?' }))
			.toBeVisible();
		expect(dialogText()).toContain('neu@example.org');
		expect(dialogText()).toContain('Das war nicht ich');

		await page.getByRole('button', { name: 'Ja, stimmt' }).click();
		await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
		expect(meldungen.liste.at(-1)?.text).toContain('Testversion');
		// Auf der Seite steht weiter die bisherige Adresse.
		const werte = [...document.querySelectorAll('section.abschnitt .wert')].map(
			(w) => w.textContent
		);
		expect(werte.some((w) => w?.includes('@example.org'))).toBe(true);
		expect(werte).not.toContain('neu@example.org');
	});
});
