import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { allergene } from '#lib/allergene.ts';
import { anmeldungen } from '#lib/demo/anmeldungen.ts';
import { darfIchSehen, kindPerId } from '#lib/demo/auswahl.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoStichtag } from '#lib/demo/termine.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import Seite from './+page.svelte';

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
/** Seite rendern und die gekappte Liste ganz aufklappen. */
async function mitAllen() {
	await render(Seite);
	await page.getByRole('button', { name: `Alle ${liste.length} anzeigen` }).click();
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
		await render(Seite);
		// Zuerst nur zwölf Zeilen, der Knopf zeigt alle.
		expect(zeilen()).toHaveLength(12);
		await page.getByRole('button', { name: `Alle ${liste.length} anzeigen` }).click();
		await expect.poll(() => zeilen().length).toBe(liste.length);
		const erste = zeilen()[0].textContent ?? '';
		expect(erste).toContain(liste[0].vorname);
		expect(erste).toContain('Angemeldet');
		expect(erste).not.toContain(liste[0].nachname);
	});

	it('Suche ab 15 Anmeldungen: filtert nach Name und Gruppe, meldet Leertreffer', async () => {
		await render(Seite);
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
