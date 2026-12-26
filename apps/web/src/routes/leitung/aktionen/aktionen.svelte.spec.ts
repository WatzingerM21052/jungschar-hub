import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { waehle } from '#lib/klappwahl-test.ts';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { allergene } from '#lib/allergene.ts';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { anmeldungen } from '#lib/demo/anmeldungen.ts';
import { darfIchSehen, kindPerId } from '#lib/demo/auswahl.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoStichtag } from '#lib/demo/termine.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import Seite from './+page.svelte';

/*
 * Feste Testuhr: Die Startdaten hängen am Stichtag (`demoStichtag`), und nach
 * dem letzten Testtag läuft die Demo im 8-Wochen-Kreis. Ohne feste Uhr wären
 * die Erwartungen dieser Datei vom echten Kalender abhängig.
 */
vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 10, 0) });
});

/*
 * Rework P10 (Brief §9.3): kompakte Anmeldeliste mit Suche und Personendetails.
 * Die Details zeigen nur Name, Gruppe, Platz und Ernährungsform, dazu höchstens
 * die Marke „Allergie hinterlegt“ (Nachtrag 13.11.), nie welche Allergien;
 * ins Stammblatt führt ein Link nur bei Kindern, die man dort sehen darf.
 */
const heute = demoStichtag(tagSchluessel(new Date()));
const liste = anmeldungen.herbstausflug;
const zeilen = () => [...document.querySelectorAll<HTMLButtonElement>('button.zeile')];
const dialogText = () =>
	(document.querySelector('dialog[open]')?.textContent ?? '').replace(/\s+/g, ' ');
/**
 * Leitstand (5.12.): Der Herbstausflug ist vorbei und steht im Archiv, getrennt
 * von den kommenden Aktionen. Seite rendern und ihn dort wählen.
 */
/** Schmal (Test-Fenster) ist die Liste der Aktionen zugeklappt: aufklappen. */
async function aktionenOeffnen() {
	const k = document.querySelector<HTMLButtonElement>('.auswahl-knopf')!;
	if (getComputedStyle(k).display !== 'none' && k.getAttribute('aria-expanded') === 'false') {
		k.click();
		await expect.poll(() => k.getAttribute('aria-expanded')).toBe('true');
	}
}
async function herbstausflug() {
	await render(Seite);
	await aktionenOeffnen();
	await page.getByRole('radio', { name: /^Archiv · / }).click();
	await page.getByRole('button', { name: /Herbstausflug Tierpark/ }).click();
	await expect
		.element(page.getByRole('heading', { level: 2, name: 'Herbstausflug Tierpark' }))
		.toBeVisible();
}
/** Herbstausflug wählen; seine 18 Anmeldungen passen auf eine Seite (20). */
async function mitAllen() {
	await herbstausflug();
	await expect.poll(() => zeilen().length).toBe(liste.length);
}
async function oeffnen(id: string) {
	document.getElementById(`anmeldung-${id}`)!.click();
	await expect.element(page.getByRole('dialog')).toBeVisible();
}

describe('Leitung: Anmeldungen einer Aktion', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('leitung');
	});

	it('zeigt je Anmeldung eine Zeile mit Vorname und Gruppe, ohne Nachnamen', async () => {
		await herbstausflug();
		// Seiten zu je 20 (User 5.12.): 18 Anmeldungen ohne Blättern.
		await expect.poll(() => zeilen().length).toBe(liste.length);
		expect(page.getByRole('navigation', { name: 'Seiten: Anmeldungen' }).elements()).toHaveLength(
			0
		);
		const erste = zeilen()[0].textContent ?? '';
		expect(erste).toContain(liste[0].vorname);
		expect(erste).toContain('Angemeldet');
		expect(erste).not.toContain(liste[0].nachname);
	});

	it('Suche (immer da): filtert nach Name und Gruppe, meldet Leertreffer', async () => {
		await herbstausflug();
		const feld = page.getByLabelText('Anmeldeliste durchsuchen');
		await feld.fill('wichtel');
		const wichtel = liste.filter((k) => k.gruppe === 'Wichtel').length;
		await expect.poll(() => zeilen().length).toBe(wichtel);
		await feld.fill(liste[0].vorname);
		await expect.poll(() => zeilen().length).toBe(1);
		await feld.fill('xyz gibt es nicht');
		await expect.element(page.getByText(/Niemand passt zu/)).toBeVisible();
		expect(zeilen()).toHaveLength(0);
	});

	it('Personendetails: voller Name, Gruppe, Platz, Ernährung, Allergie nur als Marke', async () => {
		await mitAllen();
		const mitAllergie = liste.find((k) => !k.kindId && k.allergene.length > 0)!;
		await oeffnen(mitAllergie.id);
		const text = dialogText();
		expect(text).toContain(`${mitAllergie.vorname} ${mitAllergie.nachname}`);
		expect(text).toContain(`Gruppe ${mitAllergie.gruppe}`);
		expect(text).toContain('Angemeldet');
		expect(text).toContain('Ernährung');
		expect(text).toContain('Allergie hinterlegt');
		for (const a of allergene) expect(text).not.toContain(a.name);
	});

	it('Allergie-Marke fehlt ohne Allergien und ohne gültige Einwilligung', async () => {
		const ohneAllergie = liste.find((k) => !k.kindId && k.allergene.length === 0)!;
		const bekannt = liste.find(
			(k) => k.kindId && kindPerId(k.kindId)!.notfall.allergene.length > 0
		)!;
		expect(ohneAllergie && bekannt).toBeTruthy();
		demo.kinder.find((k) => k.id === bekannt.kindId)!.einwilligung.gesundheit = undefined;
		await mitAllen();
		await oeffnen(ohneAllergie.id);
		expect(dialogText()).not.toContain('Allergie');
		document.querySelector<HTMLButtonElement>('dialog[open] button.zu')!.click();
		await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
		await oeffnen(bekannt.id);
		expect(dialogText()).not.toContain('Allergie');
	});

	it('Ernährung: ohne gültige Einwilligung in Gesundheitsdaten steht „Keine Angabe“', async () => {
		const bekannt = liste.find((k) => k.kindId)!;
		// Die Einwilligung fällt nach der Anmeldung weg: Der gespeicherte Wert bleibt verborgen.
		demo.kinder.find((k) => k.id === bekannt.kindId)!.einwilligung.gesundheit = undefined;
		await mitAllen();
		await oeffnen(bekannt.id);
		const text = dialogText();
		expect(text).toContain('Keine Angabe');
		expect(text).not.toMatch(/Isst alles|Vegetarisch|Vegan/);
	});

	it('Link ins Stammblatt nur bei Kindern, die die Leitung dort sehen darf', async () => {
		await mitAllen();
		const bekannte = liste.filter((k) => k.kindId);
		const erlaubt = bekannte.find((k) => darfIchSehen(kindPerId(k.kindId!)!, heute))!;
		const fremd = bekannte.find((k) => !darfIchSehen(kindPerId(k.kindId!)!, heute))!;
		const erfunden = liste.find((k) => !k.kindId)!;
		expect(erlaubt && fremd && erfunden).toBeTruthy();

		await oeffnen(erlaubt.id);
		const link = document.querySelector<HTMLAnchorElement>('dialog[open] a.stammblatt');
		expect(link?.getAttribute('href')).toContain(`/leitung/gruppe/${erlaubt.kindId}`);
		document.querySelector<HTMLButtonElement>('dialog[open] button.zu')!.click();
		await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
		// Der Fokus kehrt auf die Zeile zurück.
		expect(document.activeElement?.id).toBe(`anmeldung-${erlaubt.id}`);

		for (const k of [fremd, erfunden]) {
			await oeffnen(k.id);
			expect(document.querySelector('dialog[open] a.stammblatt')).toBeNull();
			document.querySelector<HTMLButtonElement>('dialog[open] button.zu')!.click();
			await expect.poll(() => document.querySelector('dialog[open]')).toBeNull();
		}
	});
});

describe('Leitstand: Aktionen wählen, filtern, Küche (5.12.)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('leitung');
	});

	it('kommende Aktionen zuerst, Archiv getrennt, Suche über die Aktionen', async () => {
		await render(Seite);
		await aktionenOeffnen();
		const wahl = () =>
			[...document.querySelectorAll('button.aktion-wahl')].map((b) => b.textContent ?? '');
		expect(wahl().some((t) => t.includes('Herbstausflug'))).toBe(false);
		expect(document.querySelector('button.aktion-wahl[aria-current="true"]')).not.toBeNull();
		await page.getByRole('radio', { name: /^Archiv · / }).click();
		await expect.poll(() => wahl().every((t) => t.includes('Herbstausflug'))).toBe(true);
		await page.getByRole('radio', { name: /^Kommend · / }).click();
		await page.getByLabelText('Aktion suchen').fill('lager');
		await expect.poll(() => wahl().length).toBe(1);
		await page.getByLabelText('Aktion suchen').fill('gibt es nicht');
		await expect.element(page.getByText(/Keine Aktion passt/)).toBeVisible();
	});

	it('Filter Platz und Gruppe, Küche als eigener Reiter mit Namen nur auf Nachfrage', async () => {
		const protokollVorher = demo.protokoll.length;
		await herbstausflug();
		const wichtel = liste.filter((k) => k.gruppe === 'Wichtel').length;
		await waehle(page.getByRole('combobox', { name: 'Gruppe' }), /Wichtel/);
		await expect.poll(() => zeilen().length).toBe(Math.min(wichtel, 20));
		await page.getByRole('button', { name: /^Warteliste / }).click();
		await expect
			.poll(() => zeilen().length)
			.toBe(liste.filter((k) => k.gruppe === 'Wichtel' && k.status === 'warteliste').length);
		await page.getByRole('radio', { name: 'Küche' }).click();
		await expect.element(page.getByRole('heading', { name: 'Küchenübersicht' })).toBeVisible();
		// Namen nie in der Tabelle, sondern im Dialog mit Suche und Allergen-Filter.
		expect(page.getByRole('columnheader', { name: 'Namen' }).elements()).toHaveLength(0);
		expect(demo.protokoll.length).toBe(protokollVorher);
		await page.getByRole('button', { name: 'Namen für die Küche zeigen' }).click();
		const d = page.getByRole('dialog', { name: 'Namen für die Küche' });
		await expect.element(d).toBeVisible();
		expect(demo.protokoll.length).toBe(protokollVorher + 1);
		await waehle(d.getByRole('combobox', { name: 'Allergie oder Ernährung' }), /^A · /);
		expect(document.querySelectorAll('dialog[open] .namen-gruppen > li')).toHaveLength(1);
		await d.getByLabelText('Namen durchsuchen').fill('gibt es nicht');
		await expect.element(d.getByText('Niemand passt.')).toBeVisible();
	});

	it('Sortieren: Standard Anmeldung, dann nach Gruppe oder Name (User 6.12.)', async () => {
		await mitAllen();
		const gruppenText = () => zeilen().map((z) => z.querySelector('.marke')?.textContent ?? '');
		const namenText = () => zeilen().map((z) => z.querySelector('.name')?.textContent ?? '');
		// Standard: Reihenfolge der Anmeldung.
		expect(namenText()[0]).toContain(liste[0].vorname);
		const sortierung = page.getByRole('combobox', { name: 'Sortieren' });
		await waehle(sortierung, 'Nach Gruppe');
		await expect
			.poll(gruppenText)
			.toEqual([...gruppenText()].sort((a, b) => a.localeCompare(b, 'de')));
		await waehle(sortierung, 'Nach Name');
		await expect.poll(namenText).toEqual([...namenText()].sort((a, b) => a.localeCompare(b, 'de')));
		expect(zeilen()).toHaveLength(liste.length);
	});
});

describe('Designs B „Aktionsbühne“ und C „Tagesblatt“ (User 6.12.)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		designsZuruecksetzen();
		anmelden('leitung');
	});
	afterEach(() => designsZuruecksetzen());

	it('B: Liste und Küchenzettel zugleich, ohne Reiter, Ring mit Plätzen', async () => {
		designSetzen('anmeldungen', 'buehne');
		await render(Seite);
		await expect.element(page.getByRole('heading', { name: /^Anmeldeliste/ })).toBeVisible();
		await expect.element(page.getByRole('heading', { name: 'Küchenzettel' })).toBeVisible();
		expect(page.getByRole('radio', { name: 'Küche' }).elements()).toHaveLength(0);
		expect(document.querySelector('.kopf .ring')).not.toBeNull();
	});

	it('C: Tagesblatt mit Drucken, Platz als Wort, Küche „Für … kochen“', async () => {
		designSetzen('anmeldungen', 'tagesblatt');
		await render(Seite);
		await expect.element(page.getByRole('button', { name: 'Liste drucken' })).toBeVisible();
		await expect
			.element(page.getByRole('heading', { name: /^Für \d+ (Kind|Kinder) kochen$/ }))
			.toBeVisible();
		expect(document.querySelector('.platz-text')).not.toBeNull();
		expect(page.getByRole('radio', { name: 'Küche' }).elements()).toHaveLength(0);
	});
});

describe('Blättern mit Seite eingeben (User 5.12.)', () => {
	it('springt über das Feld direkt auf eine Seite und bleibt in den Grenzen', async () => {
		const { default: Blaettern } = await import('#lib/components/Blaettern.svelte');
		let seite = 0;
		const r = await render(Blaettern, {
			seite: 0,
			proSeite: 20,
			gesamt: 140,
			was: 'Test',
			onseite: (n: number) => {
				seite = n;
				r.rerender({ seite: n, proSeite: 20, gesamt: 140, was: 'Test', onseite: () => {} });
			}
		});
		const feld = page.getByRole('spinbutton', { name: /Seite/ });
		await feld.fill('5');
		(feld.element() as HTMLInputElement).dispatchEvent(new Event('change', { bubbles: true }));
		expect(seite).toBe(4);
		await expect.element(page.getByText('81–100 von 140')).toBeVisible();
	});
});
