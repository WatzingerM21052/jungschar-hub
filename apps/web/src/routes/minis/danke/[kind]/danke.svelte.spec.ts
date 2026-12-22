import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
import Seite from './+page.svelte';

/*
 * Dankesblatt (P9f2b §3.4): nur eigenes Kind oder Leitung, nur nach
 * bestätigtem Abschied; sonst derselbe neutrale Hinweis.
 */
const seite = (kindId: string) =>
	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- PageProps im Test
	render(Seite, { data: { kindId } } as any);

function jonasVerabschiedet() {
	const heute = jetztLokal().slice(0, 10);
	demo.minisMerkmale = {
		...demo.minisMerkmale,
		'k-jonas': { gewand: '130', ausgeschieden: { am: heute, gemeldetVon: 'leitung' } }
	};
	demo.minisAbschiede = [
		{
			id: 'a-1',
			miniId: 'k-jonas',
			ab: heute,
			von: 'leitung',
			gemeldetAm: `${heute}T08:00`,
			stand: 'bestaetigt',
			entschiedenAm: `${heute}T08:00`
		}
	];
}

const hinweis = () => page.getByText('Die Urkunde gibt es erst nach einem bestätigten Abschied.');

beforeEach(() => demoZuruecksetzen());

describe('Seite /minis/danke/[kind]', () => {
	it('Eltern sehen das Blatt des eigenen Kindes mit „Drucken / als PDF speichern“', async () => {
		anmelden('eltern');
		jonasVerabschiedet();
		await seite('k-jonas');
		await expect
			.element(page.getByRole('heading', { level: 1, name: 'Danke, Jonas!' }))
			.toBeVisible();
		await expect.element(page.getByText(/^\d+ Dienste?$/)).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Drucken / als PDF speichern' }))
			.toBeVisible();
		await expect
			.element(page.getByRole('link', { name: 'Zurück zu den Minis' }))
			.toHaveAttribute('href', '/minis');
	});

	it('die Leitung sieht es auch, mit Zurück in den Leitungsraum', async () => {
		anmelden('minis');
		jonasVerabschiedet();
		await seite('k-jonas');
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Danke, Jonas!');
		await expect
			.element(page.getByRole('link', { name: 'Zurück zu den Minis' }))
			.toHaveAttribute('href', '/leitung/minis?bereich=minis');
	});

	it('ohne bestätigten Abschied, fremdes oder unbekanntes Kind: nur der Hinweis', async () => {
		anmelden('eltern');
		await seite('k-jonas');
		await expect.element(hinweis()).toBeVisible();
		await expect.element(page.getByRole('heading', { level: 1, name: 'Urkunde' })).toBeVisible();
		jonasVerabschiedet();
		anmelden('mitglied');
		await seite('k-jonas');
		expect(page.getByRole('heading', { name: 'Danke, Jonas!' }).elements()).toHaveLength(0);
		await seite('k-gibts-nicht');
		expect(
			page.getByRole('button', { name: 'Drucken / als PDF speichern' }).elements()
		).toHaveLength(0);
	});
});
