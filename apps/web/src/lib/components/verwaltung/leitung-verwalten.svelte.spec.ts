import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { istMinisVerantwortlich } from '#lib/verwaltung/rechte.ts';
import LeitungVerwalten from './LeitungVerwalten.svelte';

/*
 * Rework P12c (E-P12c-1): Suche in Name und Gruppenname, Rollen als
 * Umschalter mit Zahl, Leertreffer mit Satz, Trefferzahl in einer
 * Live-Region. Theresa ist Verantwortliche.
 */
const namen = () =>
	[...document.querySelectorAll<HTMLElement>('.person strong')].map((s) =>
		s.textContent!.replace(' (du)', '')
	);
const live = () => document.querySelector('[aria-live="polite"]')!.textContent!.trim();
const anzahl = (bedingung: (p: (typeof demo.personen)[number]) => boolean) =>
	demo.personen.filter(bedingung).length;

describe('Leitung: Suche und Rollenfilter', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('verantwortlich');
	});

	it('Rollen mit Zahl, ein Filter zeigt nur diese Rolle', async () => {
		render(LeitungVerwalten);
		const alle = demo.personen.length;
		const gl = anzahl((p) => p.stufe === 'gl');
		const minis = anzahl(istMinisVerantwortlich);
		await expect.element(page.getByRole('radio', { name: `Alle (${alle})` })).toBeChecked();
		await expect
			.element(
				page.getByRole('radio', {
					name: `Verantwortliche (${anzahl((p) => p.stufe === 'verantwortlich')})`
				})
			)
			.toBeVisible();
		await expect
			.element(page.getByRole('radio', { name: `Admin (${anzahl((p) => p.stufe === 'admin')})` }))
			.toBeVisible();
		// Ohne Filter bleibt die Live-Region leer, aber im DOM.
		expect(live()).toBe('');

		await page.getByRole('radio', { name: `GL (${gl})` }).click();
		expect(namen()).toHaveLength(gl);
		expect(live()).toBe(`${gl} von ${alle} Personen`);

		// Minis: Stufe und Zusatzrolle (Sarah ist GL mit Minis-Verantwortung).
		await page.getByRole('radio', { name: `Minis (${minis})` }).click();
		expect(namen()).toEqual(demo.personen.filter(istMinisVerantwortlich).map((p) => p.name));
		expect(namen()).toContain('Sarah');
	});

	it('Suche in Name und Gruppe, ohne Groß-/Kleinschreibung', async () => {
		render(LeitungVerwalten);
		const suche = page.getByRole('searchbox', { name: 'Leitung durchsuchen' });
		await suche.fill('kat');
		expect(namen()).toEqual(['Katrin']);

		const fuechse = demo.gruppen.find((g) => g.id === 'fuechse')!;
		await suche.fill('FÜCHSE');
		expect(namen()).toEqual(
			demo.personen.filter((p) => fuechse.leitung.includes(p.id)).map((p) => p.name)
		);
		expect(live()).toBe(`${fuechse.leitung.length} von ${demo.personen.length} Personen`);
	});

	it('Leertreffer mit Satz, auch nur mit Rolle', async () => {
		render(LeitungVerwalten);
		await page.getByRole('searchbox', { name: 'Leitung durchsuchen' }).fill('xyz');
		await expect.element(page.getByText('Niemand passt zu „xyz“.')).toBeVisible();
		expect(live()).toBe(`0 von ${demo.personen.length} Personen`);

		await page.getByRole('searchbox', { name: 'Leitung durchsuchen' }).fill('');
		for (const p of demo.personen.filter((x) => x.stufe === 'admin')) p.stufe = 'verantwortlich';
		await page.getByRole('radio', { name: 'Admin (0)' }).click();
		await expect.element(page.getByText('Niemand unter Admin.')).toBeVisible();
	});
});

/*
 * Paket 1 (Wunschliste 30.11.): Personen anklickbar. Katrin ist GL und hat
 * zugleich das Elternkonto der Familie Huber.
 */
describe('Leitung: Details einer Person', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('verantwortlich');
	});

	it('Name öffnet den Dialog mit Rolle, Gruppen, Konto, Ändern und Protokoll', async () => {
		render(LeitungVerwalten);
		const katrin = demo.personen.find((p) => p.name === 'Katrin')!;
		const gruppen = demo.gruppen.filter((g) => g.leitung.includes(katrin.id));
		await page.getByRole('button', { name: 'Katrin', exact: true }).click();

		const dialog = page.getByRole('dialog', { name: 'Katrin' });
		await expect.element(dialog).toBeVisible();
		await expect.element(dialog.getByText('Zugleich Elternkonto')).toBeVisible();
		for (const g of gruppen) {
			await expect
				.element(dialog.getByRole('link', { name: new RegExp(g.name) }))
				.toHaveAttribute('href', expect.stringContaining(`gruppe=${g.id}`));
		}
		await expect
			.element(dialog.getByRole('link', { name: 'Im Protokoll ansehen' }))
			.toHaveAttribute('href', expect.stringContaining(`person=${katrin.id}`));

		// „Ändern“ zeigt die Einträge von ⋯ als Liste; eine Aktion schließt die Details.
		await dialog.getByRole('button', { name: 'Ändern' }).click();
		await expect.element(dialog.getByRole('button', { name: 'Gruppe zuweisen…' })).toBeVisible();
		const erste = gruppen[0];
		await dialog.getByRole('button', { name: `Aus ${erste.name} nehmen` }).click();
		await expect.element(dialog).not.toBeInTheDocument();
		expect(demo.gruppen.find((g) => g.id === erste.id)!.leitung).not.toContain(katrin.id);
	});

	it('eingeschränkte Rechte einer GL werden genannt', async () => {
		anmelden('admin');
		const gl = demo.personen.find((p) => p.stufe === 'gl')!;
		gl.eingeschraenkt = ['abzeichen'];
		render(LeitungVerwalten);
		const marken = { name: 'Darf gerade nicht' };
		await expect.element(page.getByRole('list', marken)).toHaveTextContent('Abzeichen');
		await page.getByRole('button', { name: gl.name, exact: true }).click();
		const dialog = page.getByRole('dialog', { name: gl.name });
		await expect.element(dialog.getByRole('list', marken)).toHaveTextContent('Abzeichen');
	});
});
