import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoStichtag, type KalenderTermin } from '#lib/demo/termine.ts';
import { demo, demoZuruecksetzen, terminAnlegen } from '#lib/demo/zustand.svelte.ts';
import { formatTag } from '#lib/format.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import TerminePlanen from './TerminePlanen.svelte';

/*
 * Rework P12b: Das „⋯“-Menü in der Terminzeile ersetzt den losen Link
 * „Absagen“ und bringt „Bearbeiten…“. Katrin leitet die Füchse; Theresa ist
 * Verantwortliche und darf auch vergangene Termine korrigieren.
 */
const heute = demoStichtag(tagSchluessel(new Date()));
const menueKnopf = (t: KalenderTermin) =>
	page.getByRole('button', { name: `Weitere Aktionen: ${t.titel} am ${formatTag(t.start)}` });
const eintraege = () =>
	[...document.querySelectorAll<HTMLElement>('.mehr ul button')].map((b) => b.textContent?.trim());
const kommenderFuchs = () =>
	demo.termine
		.filter((t) => t.gruppe === 'fuechse' && !t.aktionId && t.start.slice(0, 10) >= heute)
		.sort((a, b) => a.start.localeCompare(b.start))[0];

describe('Planen: „⋯“-Menü und „Bearbeiten…“', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('leitung');
	});

	it('normaler Termin: Bearbeiten und Absagen, abgesagt: Absage zurücknehmen', async () => {
		const t = kommenderFuchs();
		render(TerminePlanen);
		await menueKnopf(t).click();
		expect(eintraege()).toEqual(['Bearbeiten…', 'Absagen…']);
		await page.getByRole('button', { name: 'Absagen…' }).click();
		await page.getByRole('dialog').getByRole('button', { name: 'Ja, absagen' }).click();
		await menueKnopf(t).click();
		expect(eintraege()).toEqual(['Bearbeiten…', 'Absage zurücknehmen…']);
		// Kein loser Link mehr, keine vergangenen Termine für die GL.
		expect(document.querySelector('.absagen')).toBeNull();
		expect(document.querySelector('details.vergangen')).toBeNull();
	});

	it('eigener Termin zusätzlich „Löschen…“, Aktionstermin ohne „Bearbeiten…“', async () => {
		const datum = kommenderFuchs().start.slice(0, 10);
		const id = terminAnlegen(
			{ titel: 'Eigene Stunde', datum, beginn: '19:00', ende: '', ort: 'Pfarrheim', hinweis: '' },
			'fuechse'
		)!;
		demo.termine.push({
			id: 'test-aktion',
			start: `${datum}T20:00`,
			titel: 'Aktionsabend',
			ort: 'Pfarrsaal',
			gruppe: 'fuechse',
			aktionId: 'herbstausflug'
		});
		render(TerminePlanen);
		const eigener = menueKnopf(demo.termine.find((t) => t.id === id)!);
		await eigener.click();
		expect(eintraege()).toEqual(['Bearbeiten…', 'Absagen…', 'Löschen…']);
		await eigener.click(); // wieder zu
		await menueKnopf(demo.termine.find((t) => t.id === 'test-aktion')!).click();
		expect(eintraege()).toEqual(['Absagen…']);
	});

	it('Dialog vorbefüllt, zeigt Fehler, speichert und gibt den Fokus zurück', async () => {
		const t = kommenderFuchs();
		render(TerminePlanen);
		await menueKnopf(t).click();
		await page.getByRole('button', { name: 'Bearbeiten…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Termin bearbeiten' });
		await expect.element(dialog).toBeVisible();
		const titel = dialog.getByLabelText('Titel');
		await expect.element(titel).toHaveValue(t.titel);
		await expect.element(dialog.getByLabelText('Datum')).toHaveValue(t.start.slice(0, 10));
		await expect.element(dialog.getByLabelText('Beginn')).toHaveValue(t.start.slice(11, 16));
		await expect.element(dialog.getByLabelText('Ort', { exact: true })).toHaveValue(t.ort);
		expect(dialog.element().textContent).toContain('Für Gruppe Füchse');

		await titel.fill('');
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(dialog.getByText('Bitte gib einen Titel ein.')).toBeVisible();
		await expect.element(titel).toHaveAttribute('aria-invalid', 'true');

		await titel.fill('Laternenstunde');
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(dialog).not.toBeInTheDocument();
		const neu = demo.termine.find((x) => x.id === t.id)!;
		expect(neu.titel).toBe('Laternenstunde');
		expect(neu.gruppe).toBe('fuechse');
		// Fokus zurück auf das „⋯“ der Zeile, jetzt mit dem neuen Titel.
		await expect.element(menueKnopf(neu)).toHaveFocus();
	});

	it('Verwaltung: vergangene Termine zugeklappt, dort nur „Bearbeiten…“', async () => {
		anmelden('verantwortlich');
		render(TerminePlanen);
		const details = page.getByText('Vergangene Termine korrigieren');
		await expect.element(details).toBeVisible();
		await details.click();
		const vergangen = demo.termine
			.filter((t) => !t.aktionId && t.gruppe === 'fuechse' && t.start.slice(0, 10) < heute)
			.sort((a, b) => b.start.localeCompare(a.start))[0];
		await menueKnopf(vergangen).click();
		expect(eintraege()).toEqual(['Bearbeiten…']);
		await page.getByRole('button', { name: 'Bearbeiten…' }).click();
		// Ohne Mindestdatum: das vergangene Datum bleibt gültig.
		const datum = page.getByRole('dialog').getByLabelText('Datum');
		expect(datum.element().getAttribute('min')).toBeNull();
	});
});
