import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { meldungen, meldungRueckgaengig } from '#lib/meldung.svelte.ts';
import Seite from './+page.svelte';
import { zumTeil } from '#lib/teile-test.ts';

vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 19, 10, 0) });
});
vi.mock('$app/navigation', () => ({ goto: vi.fn(() => Promise.resolve()) }));

/* E2c: Rezept als eigene Unterseite. */
const LAGER = 'lager-2027';
const zutaten = () => (document.querySelector('.zutaten')?.textContent ?? '').replace(/\s+/g, ' ');
const dialogText = () =>
	(document.querySelector('dialog[open]')?.textContent ?? '').replace(/\s+/g, ' ');
const zeigen = (id: string) => render(Seite, { data: { id } } as never);

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung');
});

describe('Rezeptseite (E2c)', () => {
	it('rechnet für die gewählte Personenzahl, Schnellwahl und Stepper', async () => {
		zeigen('kaiserschmarrn');
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Kaiserschmarrn mit Apfelmus');
		// 10 Personen (Standard, Vorlage ist je Portion): 70 g Mehl je Portion = 700 g.
		expect(zutaten()).toMatch(/700 g\s*Mehl/);
		await page.getByRole('button', { name: 'Mehr: Personen' }).click();
		await expect.poll(zutaten).toMatch(/770 g\s*Mehl/);
		await page.getByRole('button', { name: '25', exact: true }).click();
		await expect.poll(zutaten).toMatch(/1,75 kg\s*Mehl/);
	});

	it('Vorlage in Stück: gewählt wird in Stück, gerechnet je Person', async () => {
		const r = demo.rezepte.find((x) => x.id === 'kaiserschmarrn')!;
		Object.assign(r, { portionen: 10, ergibt: { menge: 40, einheit: 'Stück' } });
		zeigen('kaiserschmarrn');
		// 40 Stück reichen für 10 Personen: 70 g Mehl je Person = 700 g.
		await expect.poll(zutaten).toMatch(/700 g\s*Mehl/);
		await expect.element(page.getByText('Reicht für etwa 10 Personen.')).toBeVisible();
		await page.getByRole('button', { name: /80.*doppelt/ }).click();
		await expect.poll(zutaten).toMatch(/1,4 kg\s*Mehl/);
		await expect.element(page.getByText('Reicht für etwa 20 Personen.')).toBeVisible();
	});

	it('Bearbeiten: von Personen auf „Blech“, die Personenzahl wird aus den Zutaten geschätzt', async () => {
		zeigen('kaiserschmarrn');
		await page.getByRole('button', { name: 'Bearbeiten', exact: true }).click();
		await zumTeil('Zutaten');
		const personen = page.getByRole('spinbutton', { name: /Reicht für Personen/ });
		await expect.element(personen).not.toBeInTheDocument();
		await userEvent.fill(page.getByRole('combobox', { name: 'Einheit der Vorlage' }), 'Blech');
		await expect.element(personen).toBeVisible();
		await expect.element(page.getByText(/Aus den Zutaten geschätzt: etwa \d+/)).toBeVisible();
		await userEvent.fill(personen, '6');
		await page.getByRole('button', { name: 'Speichern' }).click();
		await expect
			.poll(() => demo.rezepte.find((x) => x.id === 'kaiserschmarrn'))
			.toMatchObject({ portionen: 6, ergibt: { einheit: 'Blech' } });
	});

	it('Zutaten abhaken und Haken entfernen', async () => {
		zeigen('kaiserschmarrn');
		await page.getByRole('checkbox', { name: /Mehl/ }).click();
		await expect.element(page.getByText(/1 von \d+ abgehakt/)).toBeVisible();
		await page.getByRole('button', { name: 'Haken entfernen' }).click();
		await expect.element(page.getByRole('checkbox', { name: /Mehl/ })).not.toBeChecked();
	});

	it('zeigt Tipp, Allergene, Geplant in mit Link zur Organisation, Sammlungen und Ähnliche', async () => {
		zeigen('tomatensosse');
		await expect.element(page.getByRole('heading', { name: 'Geplant in' })).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: /Jungscharlager 2027/ }))
			.toHaveAttribute('href', expect.stringMatching(/\/aktionen\/lager-2027\/organisation$/));
		expect([...document.querySelectorAll('.geplant')].at(-1)?.textContent).toMatch(
			/als Alternative/
		);
		await expect.element(page.getByRole('link', { name: 'Fleischlos' })).toBeVisible();
		await expect.element(page.getByRole('heading', { name: 'Passt auch dazu' })).toBeVisible();
		const aehnlich = [...document.querySelectorAll('.aehnlich')].at(-1)!;
		expect(aehnlich.querySelectorAll(':scope > ul > li')).toHaveLength(4);
	});

	it('Unbekannte ID: Hinweis statt Fehler', async () => {
		zeigen('gibts-nicht');
		await expect.element(page.getByText(/gibt es nicht \(mehr\)/)).toBeVisible();
	});

	it('Zu Sammlung: Haken wirkt sofort, Rückgängig nimmt ihn zurück', async () => {
		zeigen('jause');
		await page.getByRole('button', { name: 'Sammlung', exact: true }).click();
		await page.getByRole('checkbox', { name: /Fleischlos/ }).click();
		await expect
			.poll(() => demo.rezeptSammlungen.find((s) => s.id === 'fleischlos')!.rezepte)
			.toContain('jause');
		meldungRueckgaengig(meldungen.liste.at(-1)!.id);
		expect(demo.rezeptSammlungen.find((s) => s.id === 'fleischlos')!.rezepte).not.toContain(
			'jause'
		);
	});

	it('Auf Lager-Einkauf: warnt, wenn schon geplant, legt Posten an', async () => {
		zeigen('kaiserschmarrn');
		const vorher = demo.lagerorga[LAGER].einkaufExtra.length;
		await page.getByRole('button', { name: /Weitere Aktionen: Kaiserschmarrn/ }).click();
		await page.getByRole('button', { name: 'Auf Lager-Einkauf' }).click();
		await expect.poll(dialogText).toMatch(/Schon 1-mal im Essensplan/);
		await expect.poll(dialogText).toMatch(/Kommt auf die Liste/);
		await page.getByRole('button', { name: 'Auf die Liste' }).click();
		await expect.poll(() => demo.lagerorga[LAGER].einkaufExtra.length).toBeGreaterThan(vorher);
		meldungRueckgaengig(meldungen.liste.at(-1)!.id);
		expect(demo.lagerorga[LAGER].einkaufExtra).toHaveLength(vorher);
	});

	it('Kochmodus: Schritt für Schritt, Fertig schließt', async () => {
		zeigen('curry');
		await page.getByRole('button', { name: 'Kochmodus starten' }).click();
		await expect.poll(dialogText).toMatch(/Schritt 1 von 3/);
		await page.getByRole('button', { name: 'Weiter' }).click();
		await page.getByRole('button', { name: 'Weiter' }).click();
		await expect.poll(dialogText).toMatch(/Schritt 3 von 3/);
		await page.getByRole('button', { name: 'Fertig' }).click();
		await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
	});

	it('Familien sehen das Rezept ohne Bearbeiten', async () => {
		anmelden('eltern');
		zeigen('curry');
		await expect.element(page.getByRole('button', { name: 'Kochmodus starten' })).toBeVisible();
		expect(page.getByRole('button', { name: 'Bearbeiten' }).elements()).toHaveLength(0);
	});

	it('Editor: Zeilen am Griff mit Pfeil verschieben, Ansage, gespeichert in neuer Reihenfolge', async () => {
		zeigen('curry');
		const vorher = demo.rezepte.find((x) => x.id === 'curry')!;
		const [erste, zweite] = vorher.zutaten.map((z) => z.name);
		const [s1, s2] = vorher.zubereitung;
		await page.getByRole('button', { name: 'Bearbeiten' }).click();
		await zumTeil('Zutaten');
		const griff = page.getByRole('button', { name: 'Zutat 1 verschieben' });
		(griff.element() as HTMLElement).focus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(page.getByRole('button', { name: 'Zutat 2 verschieben' })).toHaveFocus();
		await expect
			.poll(() => document.querySelector('dialog[open]')?.textContent)
			.toContain('Zutat jetzt an Stelle 2 von');
		await zumTeil('Zubereitung');
		(page.getByRole('button', { name: 'Schritt 2 verschieben' }).element() as HTMLElement).focus();
		await userEvent.keyboard('{ArrowUp}');
		await page.getByRole('button', { name: 'Speichern' }).click();
		const nachher = demo.rezepte.find((x) => x.id === 'curry')!;
		expect(nachher.zutaten.slice(0, 2).map((z) => z.name)).toEqual([zweite, erste]);
		expect(nachher.zubereitung.slice(0, 2)).toEqual([s2, s1]);
	});
});
