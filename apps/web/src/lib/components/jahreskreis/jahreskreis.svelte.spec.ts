import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { meineKinder } from '#lib/demo/familie.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { KREIS_SCHLUESSEL, kreisNeuLesen } from '#lib/jahreskreis.svelte.ts';
import { blickJahr, blickZeit } from '#lib/rueckblick.svelte.ts';
import { geraet } from '#lib/testraum/art.ts';
import Adventkalender from './Adventkalender.svelte';
import ErsteSchritte from './ErsteSchritte.svelte';
import Festgruss from './Festgruss.svelte';
import Jahresrueckblick from './Jahresrueckblick.svelte';

/* Durchs Jahr (Entscheidung 0053). */
beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => {
	vi.useRealTimers();
	geraet.echt = false;
	localStorage.removeItem(KREIS_SCHLUESSEL);
	kreisNeuLesen();
});
function am(tag: string, merker: object = { gruss: '' }) {
	vi.setSystemTime(new Date(`${tag}T10:00`));
	demoZuruecksetzen();
	anmelden('eltern');
	localStorage.setItem(KREIS_SCHLUESSEL, JSON.stringify(merker));
	kreisNeuLesen();
}
const knopf = (name: string | RegExp) => page.getByRole('button', { name });

describe('Adventkalender', () => {
	it('nur Türchen bis heute gehen auf, offene bleiben offen', async () => {
		am('2027-12-05');
		render(Adventkalender);
		await knopf(/Türchen 5 wartet/).click();
		await expect.element(knopf('Türchen 6')).toBeDisabled();
		await knopf('Türchen 5').click();
		await expect.element(knopf('Türchen 5, offen')).toBeVisible();
		await knopf('Schließen').last().click();
		await expect.element(knopf(/Heute schon geöffnet/)).toBeVisible();
		kreisNeuLesen();
		await expect.element(knopf(/Heute schon geöffnet/)).toBeVisible();
	});
	it('außerhalb des Advents gibt es ihn nicht', async () => {
		am('2027-12-25');
		render(Adventkalender);
		await expect.element(page.getByText('Adventkalender')).not.toBeInTheDocument();
	});
});

describe('Festtagsgruß', () => {
	it('kommt einmal und bleibt nach dem Tipp weg', async () => {
		am('2026-12-25');
		render(Festgruss);
		await expect.element(page.getByText(/Frohe Weihnachten/)).toBeVisible();
		await knopf('Danke').click();
		kreisNeuLesen();
		await expect.element(page.getByText(/Frohe Weihnachten/)).not.toBeInTheDocument();
	});
	it('ein ganz neues Gerät wird nicht gleich begrüßt', async () => {
		am('2026-12-25', {});
		render(Festgruss);
		await expect.element(page.getByText(/Frohe Weihnachten/)).not.toBeInTheDocument();
	});
});

describe('Erste Schritte', () => {
	it('abhaken und überspringen, im echten Konto', async () => {
		am('2027-05-01');
		geraet.echt = true;
		render(ErsteSchritte);
		await expect.element(page.getByRole('link', { name: 'Notfallkarte ausfüllen' })).toBeVisible();
		await knopf('Überspringen').click();
		kreisNeuLesen();
		await expect.element(page.getByText('Erste Schritte')).not.toBeInTheDocument();
	});
	it('nicht in der Testversion', async () => {
		am('2027-05-01');
		render(ErsteSchritte);
		await expect.element(page.getByText('Erste Schritte')).not.toBeInTheDocument();
	});
});

describe('Jahresrückblick', () => {
	it('zählt nur das Jahr und die eigenen Kinder', async () => {
		am('2026-12-20');
		const [kind] = meineKinder();
		demo.abzeichen = {
			[kind.id]: [
				{ ...demo.abzeichen[kind.id][0], datum: '2026-03-01' },
				{ ...demo.abzeichen[kind.id][0], datum: '2025-03-01' }
			]
		};
		demo.anwesenheit = {};
		render(Jahresrueckblick, { ort: 'pass' });
		await knopf('Euer Jahr 2026').click();
		await expect.element(page.getByRole('dialog', { name: 'Euer Jahr 2026' })).toBeVisible();
		const karte = page.getByRole('listitem').filter({ hasText: kind.vorname });
		await expect.poll(() => karte.element().textContent).toMatch(/Abzeichen\s*1(?!\d)/);
	});
	it('Zeiten', () => {
		expect(blickJahr('2026-12-14')).toBe('2025');
		expect(blickJahr('2026-12-15')).toBe('2026');
		expect(blickJahr('2027-06-01')).toBe('2026');
		expect([blickZeit('2027-01-31'), blickZeit('2027-02-01')]).toEqual([true, false]);
	});
});
