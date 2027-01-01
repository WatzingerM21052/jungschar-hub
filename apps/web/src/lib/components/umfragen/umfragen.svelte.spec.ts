import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { meineKinder } from '#lib/demo/familie.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { getippt, umfrageGeprueft } from '#lib/umfragen.ts';
import Umfragen from './Umfragen.svelte';

/* Umfragen (Entscheidung 0052) im Testbereich. */
const U = (gruppen: string[], mehr: object = {}) => ({
	id: 'u1',
	frage: 'Wohin?',
	antworten: [
		{ id: 'a1', text: 'See' },
		{ id: 'a2', text: 'Wald' }
	],
	mehrfach: false,
	bis: '2099-01-01',
	von: 'Katrin',
	gruppen,
	...mehr
});
beforeEach(() => {
	demoZuruecksetzen();
	demo.umfragen = [];
	demo.umfrageStimmen = [];
	anmelden('eltern');
});
const knopf = (name: RegExp) => page.getByRole('button', { name });

describe('Umfragen', () => {
	it('antippen stimmt ab und zeigt das Ergebnis, noch einmal nimmt zurück', async () => {
		demo.umfragen = [U(meineKinder()[0].gruppen)];
		demo.umfrageStimmen = [{ umfrageId: 'u1', kontoId: 'andere', antworten: ['a2'] }];
		render(Umfragen, { nurOffene: true });
		await expect.element(page.getByText(/2 Stimmen/)).not.toBeInTheDocument();
		await knopf(/See/).click();
		await expect.element(page.getByText(/2 Stimmen/)).toBeVisible();
		await knopf(/Wald/).click();
		await expect.element(knopf(/See/)).toHaveAttribute('aria-pressed', 'false');
		await knopf(/Wald/).click();
		await expect.poll(() => demo.umfrageStimmen.length).toBe(1);
	});

	it('andere Gruppen sehen nichts', async () => {
		demo.umfragen = [U(['gibt-es-nicht'])];
		render(Umfragen);
		await expect.element(page.getByText('Wohin?')).not.toBeInTheDocument();
	});

	it('die Leitung startet und löscht, stimmt aber nicht ab', async () => {
		anmelden('leitung');
		render(Umfragen);
		await knopf(/Neue Umfrage/).click();
		const dialog = page.getByRole('dialog', { name: 'Neue Umfrage' });
		await dialog.getByRole('button', { name: 'Starten' }).click();
		await expect.element(dialog.getByRole('alert')).toHaveTextContent('Was willst du fragen?');
		await dialog.getByRole('textbox', { name: /Frage/ }).fill('Pizza?');
		await dialog.getByRole('button', { name: 'Antwort dazu' }).click();
		await dialog.getByRole('textbox', { name: 'Antwort 3' }).fill('Vielleicht');
		await dialog.getByRole('button', { name: 'Starten' }).click();
		await expect.element(page.getByRole('heading', { name: 'Pizza?' })).toBeVisible();
		expect(demo.umfragen[0].antworten.map((a) => a.text)).toEqual(['Ja', 'Nein', 'Vielleicht']);
		await expect.element(knopf(/^Ja/)).not.toBeInTheDocument();
		await knopf(/Pizza/).click();
		await knopf(/^Löschen$/).click();
		await knopf(/Ja, löschen/).click();
		await expect.poll(() => demo.umfragen.length).toBe(0);
	});

	it('Regeln', () => {
		expect(getippt({ mehrfach: false, meine: ['a'] }, 'b')).toEqual(['b']);
		expect(getippt({ mehrfach: true, meine: ['a'] }, 'b')).toEqual(['a', 'b']);
		expect(getippt({ mehrfach: true, meine: ['a', 'b'] }, 'a')).toEqual(['b']);
		const e = { frage: ' F ', antworten: ['x', ' ', 'y'], mehrfach: false, gruppen: ['g'] };
		expect(umfrageGeprueft({ ...e, bis: '2027-01-02' }, '2027-01-02')).toMatchObject({
			frage: 'F',
			antworten: ['x', 'y']
		});
		expect(umfrageGeprueft({ ...e, bis: '2027-01-01' }, '2027-01-02')).toBeNull();
	});
});
