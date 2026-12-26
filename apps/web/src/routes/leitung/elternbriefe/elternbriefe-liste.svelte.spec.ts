import { afterEach, beforeEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { alleMeldungenSchliessen, meldungen } from '#lib/meldung.svelte.ts';
import { istVerwaltung } from '#lib/verwaltung/rechte.ts';
import Seite from './+page.svelte';

beforeEach(() => {
	demoZuruecksetzen();
	demo.rolle = 'leitung';
	demo.ichId = demo.personen.find(istVerwaltung)!.id;
});
afterEach(() => {
	alleMeldungenSchliessen();
	demoZuruecksetzen();
});

it('nach dem Löschen steht der Titel in der Meldung', async () => {
	const entwurf = demo.elternbriefe.find((b) => !b.verschickt)!;
	entwurf.titel = 'Brief zur Probe';
	demo.elternbriefe = [entwurf];
	render(Seite);
	await page.getByRole('button', { name: /Weitere Aktionen/ }).click();
	await page.getByRole('button', { name: 'Entwurf löschen' }).click();
	expect(demo.elternbriefe).toEqual([]);
	expect(meldungen.liste.map((m) => m.text)).toEqual(['Entwurf „Brief zur Probe“ gelöscht.']);
});
