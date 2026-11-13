import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { KalenderTermin } from '#lib/demo/termine.ts';
import type { Aufgabe } from '#lib/leitung.ts';
import AlsNaechstes from './AlsNaechstes.svelte';
import AufgabenKarte from './AufgabenKarte.svelte';

/*
 * Aufgaben-Karte im Leitungsraum (Rework P7, Spez. §2.1 und §5): Zahl links,
 * Aufgaben als Pillen, dringende zuerst, höchstens 6 sichtbar, danach
 * „+ n weitere“ zum Aufklappen. Ohne Aufgaben „Alles erledigt“.
 */
const aufgabe = (i: number, mehr: Partial<Aufgabe> = {}): Aufgabe => ({
	id: `a-${i}`,
	text: `Aufgabe Nummer ${i} als ganzer Satz`,
	kurz: `Aufgabe ${i}`,
	pfad: '/leitung/gruppe',
	...mehr
});

const region = () => page.getByRole('region', { name: /^Bitte erledigen/ });
/** Sichtbare Texte der Pillen in der Reihenfolge der Karte. */
const pillen = () =>
	region()
		.getByRole('link')
		.elements()
		.map((a) => a.querySelector('.kurz')?.textContent?.trim());

describe('AufgabenKarte', () => {
	it('zeigt die Zahl der offenen Aufgaben und „offen“, ohne Dringend-Teil bei 0', async () => {
		render(AufgabenKarte, { aufgaben: [aufgabe(1), aufgabe(2), aufgabe(3)] });
		await expect.element(region().getByText('3', { exact: true })).toBeVisible();
		const zahl = region().element().querySelector('.zahl-block')?.textContent ?? '';
		expect(zahl.replace(/\s+/g, ' ')).toContain('offen');
		expect(zahl).not.toContain('dringend');
	});

	it('Dringend-Text in Einzahl und Mehrzahl', async () => {
		const text = () =>
			(region().element().querySelector('.zahl-block')?.textContent ?? '').replace(/\s+/g, ' ');
		const erste = await render(AufgabenKarte, {
			aufgaben: [aufgabe(1, { dringend: true }), aufgabe(2)]
		});
		await expect.element(region()).toBeVisible();
		expect(text()).toContain('offen · 1 dringend');
		await erste.unmount();
		await render(AufgabenKarte, {
			aufgaben: [aufgabe(1, { dringend: true }), aufgabe(2, { dringend: true }), aufgabe(3)]
		});
		await expect.element(region()).toBeVisible();
		expect(text()).toContain('offen · 2 dringend');
	});

	it('dringende zuerst (stabil), sonst Reihenfolge wie übergeben', async () => {
		render(AufgabenKarte, {
			aufgaben: [
				aufgabe(1),
				aufgabe(2, { dringend: true }),
				aufgabe(3),
				aufgabe(4, { dringend: true })
			]
		});
		await expect.element(region()).toBeVisible();
		expect(pillen()).toEqual(['Aufgabe 2', 'Aufgabe 4', 'Aufgabe 1', 'Aufgabe 3']);
		// Dringend nie nur über die Farbe: Punkt und Wort im Namen.
		const erste = region().getByRole('link').first();
		await expect.element(erste).toHaveAccessibleName(/dringend/);
		expect(erste.element().querySelector('.punkt')).not.toBeNull();
		expect(region().getByRole('link').nth(2).element().querySelector('.punkt')).toBeNull();
	});

	it('Pille zeigt `kurz` vor `text`, der volle Satz bleibt im Namen, Link zum Ziel', async () => {
		render(AufgabenKarte, {
			aufgaben: [
				aufgabe(1, { pfad: '/leitung/minis' }),
				{ id: 'ohne', text: 'Ohne Kurztext', pfad: '/fundbuero' }
			]
		});
		await expect.element(region()).toBeVisible();
		expect(pillen()).toEqual(['Aufgabe 1', 'Ohne Kurztext']);
		const link = region().getByRole('link', {
			name: 'Aufgabe Nummer 1 als ganzer Satz',
			exact: false
		});
		await expect.element(link).toHaveAccessibleName(/^Aufgabe 1/);
		await expect.element(link).toHaveAttribute('href', expect.stringMatching(/\/leitung\/minis$/));
		await expect
			.element(region().getByRole('link', { name: 'Ohne Kurztext' }))
			.toHaveAttribute('href', expect.stringMatching(/\/fundbuero$/));
	});

	it('bis 6 Aufgaben kein Knopf „weitere“', async () => {
		render(AufgabenKarte, { aufgaben: [1, 2, 3, 4, 5, 6].map((i) => aufgabe(i)) });
		await expect.element(region()).toBeVisible();
		expect(region().getByRole('link').elements()).toHaveLength(6);
		expect(region().getByRole('button').elements()).toHaveLength(0);
	});

	it('ab 7 Aufgaben „+ n weitere“, klappt in der Karte auf, mit aria-expanded', async () => {
		render(AufgabenKarte, { aufgaben: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => aufgabe(i)) });
		const knopf = region().getByRole('button', { name: '+ 3 weitere' });
		await expect.element(knopf).toBeVisible();
		await expect.element(knopf).toHaveAttribute('aria-expanded', 'false');
		expect(region().getByRole('link').elements()).toHaveLength(6);
		const ziel = knopf.element().getAttribute('aria-controls');
		expect(ziel).toBeTruthy();
		expect(document.getElementById(ziel!)).not.toBeNull();

		await knopf.click();
		const offen = region().getByRole('button', { name: 'Weniger zeigen' });
		await expect.element(offen).toHaveAttribute('aria-expanded', 'true');
		expect(region().getByRole('link').elements()).toHaveLength(9);
		expect(pillen().slice(6)).toEqual(['Aufgabe 7', 'Aufgabe 8', 'Aufgabe 9']);
		expect(page.getByRole('dialog').elements()).toHaveLength(0);

		await offen.click();
		await expect
			.element(region().getByRole('button', { name: '+ 3 weitere' }))
			.toHaveAttribute('aria-expanded', 'false');
		expect(region().getByRole('link').elements()).toHaveLength(6);
	});

	it('ohne Aufgaben „Alles erledigt“, keine Zahl', async () => {
		render(AufgabenKarte, { aufgaben: [] });
		await expect.element(region().getByText('Alles erledigt')).toBeVisible();
		expect(region().element().querySelector('.zahl-block')).toBeNull();
		expect(region().getByRole('link').elements()).toHaveLength(0);
	});
});

describe('AlsNaechstes', () => {
	const termin: KalenderTermin = {
		id: 'f-1113',
		start: '2026-11-13T16:00',
		ende: '2026-11-13T17:30',
		titel: 'Gruppenstunde',
		ort: 'Pfarrheim',
		gruppe: 'fuechse'
	};

	it('zeigt Tag, Uhrzeit, Titel und Ort als Link in den Kalender', async () => {
		render(AlsNaechstes, { termin });
		const abschnitt = page.getByRole('region', { name: 'Als Nächstes' });
		const link = abschnitt.getByRole('link');
		await expect.element(link).toHaveAttribute('href', expect.stringMatching(/\/kalender$/));
		const text = (link.element().textContent ?? '').replace(/\s+/g, ' ');
		expect(text).toContain('Fr., 13. Nov.');
		expect(text).toContain('16:00');
		expect(text).toContain('Gruppenstunde');
		expect(text).toContain('Pfarrheim');
	});

	it('ohne Termin: „Diese Woche nichts geplant“', async () => {
		render(AlsNaechstes, { termin: undefined });
		const abschnitt = page.getByRole('region', { name: 'Als Nächstes' });
		await expect.element(abschnitt.getByText('Diese Woche nichts geplant')).toBeVisible();
		expect(abschnitt.getByRole('link').elements()).toHaveLength(0);
	});
});
