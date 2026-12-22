import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import InfoKind from '#lib/components/meinkind/InfoKind.svelte';
import { infoLoesen } from '#lib/demo/infoElternAktionen.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Nur lesende Sicht gekoppelter Eltern (Paket 5d). Familie Pichler ist in den
 * Startdaten mit Elias gekoppelt: Pass sichtbar, keine Notfallkarte,
 * Anmerkungen erlaubt. Am PC, damit alle Abschnitte offen im Dokument stehen.
 */
const elias = () => demo.kinder.find((k) => k.id === 'k-elias')!;
const kopplung = () => elias().infoEltern!.find((k) => k.kontoId === 'k-familie-pichler')!;
const ueberschriften = () =>
	[...document.querySelectorAll('h2, summary .titel')].map((e) => e.textContent?.trim());

describe('Info-Seite der gekoppelten Eltern', () => {
	beforeEach(async () => {
		demoZuruecksetzen();
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-pichler';
		await page.viewport(1440, 900);
	});
	afterEach(() => page.viewport(414, 896));

	it('Startdaten: Satz, Termine, Pass und Anmerkung, sonst nichts', async () => {
		await render(Seite, { data: { kindId: 'k-elias' } } as never);

		await expect
			.element(
				page.getByText('Elias hält dich freiwillig informiert. Ändern kannst du hier nichts.')
			)
			.toBeVisible();
		const titel = ueberschriften();
		for (const da of ['Termine und Aktionen', 'Abenteuer-Pass', 'Deine Anmerkung'])
			expect(titel).toContain(da);
		for (const fehlt of [
			'Notfallkarte',
			'Stammdaten',
			'Erlaubnisse',
			'Abholung',
			'Hinweis für die Leitung',
			'Einwilligungen und Rechte'
		])
			expect(titel).not.toContain(fehlt);
		await expect
			.element(page.getByRole('textbox', { name: 'Anmerkung' }))
			.toHaveValue('Bitte bei Ausflügen an die Sonnencreme denken.');
		// Keine Bearbeiten-Knöpfe aus dem Stammblatt der Familie.
		expect(document.querySelector('button[aria-label="Erlaubnisse bearbeiten"]')).toBeNull();
	});

	it('M4: der Kopf zeigt nur den Vornamen, kein Alter und keine Gruppen', async () => {
		await render(Seite, { data: { kindId: 'k-elias' } } as never);
		const kopf = document.querySelector('.seitenkopf')!;
		expect(kopf.querySelector('h1')?.textContent?.trim()).toBe('Elias');
		expect(kopf.querySelector('p')).toBeNull();
		expect(kopf.textContent).not.toContain('19 Jahre');
		expect(kopf.textContent).not.toContain('Minis');
	});

	it('ohne Pass, mit Notfallkarte und gültiger Einwilligung: nur lesen', async () => {
		kopplung().sicht = { pass: false, notfallkarte: true };
		await render(Seite, { data: { kindId: 'k-elias' } } as never);

		const titel = ueberschriften();
		expect(titel).toContain('Notfallkarte');
		expect(titel).not.toContain('Abenteuer-Pass');
		const kontakt = elias().notfall.kontakte[0];
		await expect.element(page.getByText(kontakt.telefon).first()).toBeVisible();
		expect(document.querySelector('#notfall button')).toBeNull();
	});

	it('Notfallkarte freigegeben, aber Einwilligung widerrufen: keine Notfallkarte', async () => {
		kopplung().sicht = { pass: true, notfallkarte: true };
		elias().einwilligung.gesundheit = {
			am: '2026-09-01',
			widerrufenAm: '2026-10-01',
			wirksamAb: '2099-01-01'
		};
		await render(Seite, { data: { kindId: 'k-elias' } } as never);
		await expect.element(page.getByRole('heading', { name: 'Abenteuer-Pass' })).toBeVisible();
		expect(ueberschriften()).not.toContain('Notfallkarte');
	});

	it('ohne Erlaubnis für Anmerkungen: kein Feld', async () => {
		kopplung().anmerkenErlaubt = false;
		await render(Seite, { data: { kindId: 'k-elias' } } as never);
		await expect.element(page.getByRole('heading', { name: 'Abenteuer-Pass' })).toBeVisible();
		expect(page.getByRole('textbox', { name: 'Anmerkung' }).elements()).toHaveLength(0);
	});

	it('Anmerkung: leer zeigt den Fehler, Speichern ersetzt, Löschen mit Rückfrage', async () => {
		await render(Seite, { data: { kindId: 'k-elias' } } as never);
		const feld = page.getByRole('textbox', { name: 'Anmerkung' });
		await expect.element(page.getByText('46 von 200 Zeichen')).toBeVisible();

		await feld.fill('   ');
		await page.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(page.getByText('Bitte schreib eine Anmerkung.')).toBeVisible();
		expect(kopplung().anmerkung?.text).toBe('Bitte bei Ausflügen an die Sonnencreme denken.');

		await feld.fill('Elias braucht eine Mütze.');
		await page.getByRole('button', { name: 'Speichern' }).click();
		expect(kopplung().anmerkung?.text).toBe('Elias braucht eine Mütze.');
		await expect.element(feld).toHaveAttribute('maxlength', '200');

		await page.getByRole('button', { name: 'Löschen' }).click();
		await page
			.getByRole('dialog', { name: 'Anmerkung löschen?' })
			.getByRole('button', { name: 'Löschen' })
			.click();
		expect(kopplung().anmerkung).toBeUndefined();
		await expect.element(feld).toHaveValue('');
	});

	it('Kopplung gelöst: die Seite zeigt sofort nur den Hinweis', async () => {
		await render(Seite, { data: { kindId: 'k-elias' } } as never);
		await expect.element(page.getByRole('heading', { name: 'Abenteuer-Pass' })).toBeVisible();

		demo.rolle = 'jugend';
		demo.kontoId = 'k-elias';
		expect(infoLoesen('k-elias', 'k-familie-pichler')).toBe(true);
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-pichler';

		await expect
			.element(page.getByText('Diese Seite ist nicht (mehr) für dich freigegeben.'))
			.toBeVisible();
		expect(document.body.textContent).not.toContain('Abenteuer-Pass');
	});
});

describe('Info-Seite: fremd oder nicht gekoppelt', () => {
	beforeEach(() => demoZuruecksetzen());

	it.each([
		['fremde Familie Berger', 'eltern', 'k-familie-berger', 'k-elias'],
		['Elias selbst', 'jugend', 'k-elias', 'k-elias'],
		['Familie Pichler bei einem eigenen Kind (Emma)', 'eltern', 'k-familie-pichler', 'k-emma']
	] as const)('%s: „nicht (mehr) freigegeben“', async (_, rolle, kontoId, kindId) => {
		demo.rolle = rolle;
		demo.kontoId = kontoId;
		await render(Seite, { data: { kindId } } as never);
		await expect
			.element(page.getByText('Diese Seite ist nicht (mehr) für dich freigegeben.'))
			.toBeVisible();
		expect(document.body.textContent).not.toContain('Abenteuer-Pass');
	});

	it('die Leitung: „nicht (mehr) freigegeben“', async () => {
		demo.rolle = 'leitung';
		demo.ichId = 'p-johanna';
		await render(Seite, { data: { kindId: 'k-elias' } } as never);
		await expect
			.element(page.getByText('Diese Seite ist nicht (mehr) für dich freigegeben.'))
			.toBeVisible();
	});
});

describe('InfoKind: Termine und Aktionen', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-pichler';
	});

	it('kommende Termine der Gruppen des Mitglieds, ohne Links, ohne fremde Kinder', async () => {
		render(InfoKind, { kind: elias(), kopplung: kopplung(), stichtag: '2026-10-20' });
		const liste = page.getByRole('list', { name: 'Kommende Termine von Elias' });
		await expect.element(liste.getByText('Allerheiligen mit Friedhofsgang')).toBeVisible();
		// Vor dem Stichtag (Mini-Probe 17.10.) und andere Gruppen (Füchse) fehlen.
		expect(liste.getByText('Mini-Probe').elements()).toHaveLength(0);
		expect(liste.getByText('Herbstwerkstatt').elements()).toHaveLength(0);
		// Aktionen nur, wenn Elias angemeldet ist.
		expect(liste.getByText('Herbstausflug Tierpark').elements()).toHaveLength(0);
		expect(liste.element().querySelector('a')).toBeNull();
	});

	it('Aktion mit Elias in `fuer` steht dabei', async () => {
		demo.termine.find((t) => t.id === 'a-1107')!.fuer!.push('k-elias');
		render(InfoKind, { kind: elias(), kopplung: kopplung(), stichtag: '2026-10-20' });
		await expect
			.element(
				page
					.getByRole('list', { name: 'Kommende Termine von Elias' })
					.getByText('Herbstausflug Tierpark')
			)
			.toBeVisible();
	});

	it('keine Termine mehr: ein Satz statt einer leeren Liste', async () => {
		// Nach dem letzten Testtermin (P9a: Gottesdienste bis 10.01.2027).
		render(InfoKind, { kind: elias(), kopplung: kopplung(), stichtag: '2027-01-11' });
		await expect.element(page.getByText('Gerade stehen keine Termine an.')).toBeVisible();
	});
});
