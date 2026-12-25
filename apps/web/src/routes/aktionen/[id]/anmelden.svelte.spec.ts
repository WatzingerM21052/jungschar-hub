import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { startAktionen } from '#lib/demo/aktionen.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Aktionen-Detail (GL zugleich Elternteil, Review M3): Die Leitung mit
 * Eltern-Konto sieht neben dem Link zur Anmeldeliste die Anmelde-Knöpfe für
 * ihre Kinder. Ein Kinder-Filter vom vorigen Konto (`demo.kind`) darf den
 * Knopf nie namenlos machen.
 *
 * Design-Runde D1: Die Fälle laufen am Jungscharlager. Es ist im ganzen
 * Prüffenster offen und hat keine Anmeldung in den Startterminen; der
 * Herbstausflug ist ab 31.10. beendet und zeigt dann keinen Knopf mehr.
 */
const lager = startAktionen.find((a) => a.id === 'lager-2027')!;
const knopf = () => page.getByRole('button', { name: /anmelden$|auf die Warteliste$/ });
/** Text des Knopfs ohne Leerzeichen am Rand. */
async function knopfText() {
	await expect.element(knopf()).toBeVisible();
	return knopf().element().textContent?.trim();
}

describe('Aktionen-Detail: Anmelden für eigene Kinder', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Katrin mit altem Kinder-Filter Lena (Familie Berger): Knopf für Ben, Link zur Liste', async () => {
		demo.kind = 'k-lena';
		anmelden('leitung');
		await render(Seite, { data: { id: lager.id } } as never);
		await expect
			.element(page.getByRole('link', { name: /Anmeldeliste im Leitungsraum/ }))
			.toBeVisible();
		expect(await knopfText()).toMatch(/^Ben (anmelden|auf die Warteliste)$/);
	});

	it('Theresa (ohne Eltern-Konto): nur der Link, kein Anmelde-Knopf', async () => {
		anmelden('verantwortlich');
		await render(Seite, { data: { id: lager.id } } as never);
		await expect
			.element(page.getByRole('link', { name: /Anmeldeliste im Leitungsraum/ }))
			.toBeVisible();
		expect(knopf().elements()).toHaveLength(0);
	});

	it('Familie Berger mit Filter Jonas: Auswahl vorbelegt mit Jonas', async () => {
		anmelden('eltern');
		demo.kind = 'k-jonas';
		await render(Seite, { data: { id: lager.id } } as never);
		expect(await knopfText()).toMatch(/^Jonas (anmelden|auf die Warteliste)$/);
	});
});
