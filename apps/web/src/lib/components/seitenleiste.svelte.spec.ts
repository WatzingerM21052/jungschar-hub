import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Seitenleiste from './Seitenleiste.svelte';
import {
	kategorieBetreten,
	kategorieOffen,
	kategorieUmschalten
} from '#lib/shell/leiste.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import {
	leiste,
	leisteZuruecksetzen,
	modusSetzen,
	SPEICHER_SCHLUESSEL
} from '#lib/shell/leiste.svelte.ts';

/*
 * PC-Seitenleiste (Rework P3, Spez. §3): offen mit einklappbaren Kategorien,
 * kompakt als Icon-Leiste. Der Zustand liegt im Store, deshalb vor jedem Test
 * zurücksetzen (auch den Speicher), sonst wirkt ein Fall in den nächsten.
 */
/** Auf einer Seite ohne Kategorie ist alles zu (User 24.12.). */
const aufklappen = (name: string) =>
	page.getByRole('button', { name: `${name} aufklappen` }).click();

describe('Aufgeklappt ist nur, wo man ist (24.12.)', () => {
	beforeEach(() => leisteZuruecksetzen());
	const offen = () => [...leiste.offen];

	it('zu Beginn und auf der Startseite alles zu, beim Wechsel nur die neue Kategorie offen', () => {
		expect(offen()).toEqual([]);
		kategorieBetreten('entdecken');
		expect(offen()).toEqual(['entdecken']);
		kategorieBetreten('aktivitaeten');
		expect(offen()).toEqual(['aktivitaeten']);
		kategorieBetreten(null);
		expect(offen()).toEqual([]);
	});
	it('von Hand Geklapptes bleibt, bis man die Kategorie wechselt', () => {
		kategorieBetreten('entdecken');
		kategorieUmschalten('entdecken');
		kategorieUmschalten('aktivitaeten');
		kategorieBetreten('entdecken');
		expect(kategorieOffen('entdecken')).toBe(false);
		expect(kategorieOffen('aktivitaeten')).toBe(true);
		kategorieBetreten(null);
		expect(offen()).toEqual([]);
	});
});

describe('Seitenleiste (Rework P3)', () => {
	beforeEach(async () => {
		demoZuruecksetzen();
		try {
			localStorage.removeItem(SPEICHER_SCHLUESSEL);
		} catch {
			// ohne Speicher egal
		}
		leisteZuruecksetzen();
		await page.viewport(1440, 900);
	});

	it('offen als Eltern: Kategorien als Links, keine Organisation, Pfeile mit aria-expanded', async () => {
		anmelden('eltern');
		await render(Seitenleiste);
		const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
		for (const name of ['Aktivitäten', 'Mein Bereich', 'Entdecken'])
			await expect.element(nav.getByRole('link', { name, exact: true })).toBeVisible();
		expect(nav.getByRole('link', { name: 'Organisation' }).elements()).toHaveLength(0);
		await expect
			.element(nav.getByRole('button', { name: 'Entdecken aufklappen' }))
			.toHaveAttribute('aria-expanded', 'false');
		await aufklappen('Entdecken');
		const pfeil = nav.getByRole('button', { name: 'Entdecken zuklappen' });
		await expect.element(pfeil).toHaveAttribute('aria-expanded', 'true');
		await expect.element(pfeil).toHaveAttribute('aria-controls', 'kat-entdecken');
		await expect
			.element(nav.getByRole('link', { name: 'Entdecken', exact: true }))
			.toHaveAttribute('href', expect.stringMatching(/\/entdecken$/));
		await expect.element(nav.getByRole('link', { name: 'Galerie' })).toBeVisible();
		await expect.element(nav.getByRole('button', { name: 'Als Icon-Leiste zeigen' })).toBeVisible();
	});

	it('Klick auf den Pfeil klappt auf, zu und wieder auf', async () => {
		anmelden('eltern');
		await render(Seitenleiste);
		await aufklappen('Entdecken');
		await page.getByRole('button', { name: 'Entdecken zuklappen' }).click();
		await expect.element(page.getByRole('link', { name: 'Galerie' })).not.toBeInTheDocument();
		const auf = page.getByRole('button', { name: 'Entdecken aufklappen' });
		await expect.element(auf).toHaveAttribute('aria-expanded', 'false');
		expect(leiste.offen.has('entdecken')).toBe(false);
		await auf.click();
		await expect.element(page.getByRole('link', { name: 'Galerie' })).toBeVisible();
	});

	it('Kategorie mit nur einem Punkt (Jugend): kein Pfeil, der Name führt direkt hin', async () => {
		anmelden('jugend');
		await render(Seitenleiste);
		const bereich = page.getByRole('link', { name: 'Mein Bereich', exact: true });
		await expect.element(bereich).toHaveAttribute('href', expect.stringMatching(/\/mehr\/kinder$/));
		expect(page.getByRole('button', { name: /^Mein Bereich/ }).elements()).toHaveLength(0);
	});

	it('kompakt: keine Kategorietitel, Icon-Links mit Namen, Trennlinien', async () => {
		anmelden('eltern');
		modusSetzen('kompakt');
		await render(Seitenleiste);
		const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
		await expect.element(nav.getByRole('link', { name: 'Galerie' })).toBeVisible();
		await expect
			.element(nav.getByRole('link', { name: 'Galerie' }))
			.toHaveAttribute('title', 'Galerie');
		expect(nav.getByRole('link', { name: 'Entdecken', exact: true }).elements()).toHaveLength(0);
		expect(nav.getByRole('button', { name: /zuklappen|aufklappen/ }).elements()).toHaveLength(0);
		expect(nav.getByRole('separator').elements().length).toBeGreaterThanOrEqual(3);
		// Seit Rework P4 kein Konto-Icon mehr: Konto und Kontowechsel stehen im Profilmenü.
		expect(nav.getByRole('radio').elements()).toHaveLength(0);
		expect(nav.getByRole('button', { name: 'Konto und Kontowechsel' }).elements()).toHaveLength(0);
		expect(nav.getByRole('link', { name: /Hilfe|Einstellungen/ }).elements()).toHaveLength(0);
	});

	it('reine Navigation (Rework P4): kein Kontoblock, kein Rollenschalter, keine Fuß-Links', async () => {
		anmelden('eltern');
		await render(Seitenleiste);
		await aufklappen('Entdecken');
		const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
		await expect.element(nav.getByRole('link', { name: 'Galerie' })).toBeVisible();
		expect(nav.getByText('Familie Berger').elements()).toHaveLength(0);
		expect(nav.getByRole('radio').elements()).toHaveLength(0);
		expect(nav.getByRole('button', { name: 'Ausloggen' }).elements()).toHaveLength(0);
		expect(nav.getByRole('button', { name: 'Was heißt „Testdaten“?' }).elements()).toHaveLength(0);
		expect(nav.getByRole('link', { name: /Hilfe|Einstellungen/ }).elements()).toHaveLength(0);
		// Unten bleibt nur der Modusknopf.
		await expect.element(nav.getByRole('button', { name: 'Als Icon-Leiste zeigen' })).toBeVisible();
	});

	it('Modusknopf wechselt zwischen offen und Icon-Leiste, der Fokus bleibt', async () => {
		anmelden('eltern');
		await render(Seitenleiste);
		await page.getByRole('button', { name: 'Als Icon-Leiste zeigen' }).click();
		expect(leiste.modus).toBe('kompakt');
		const zurueck = page.getByRole('button', { name: 'Leiste mit Namen zeigen' });
		await expect.element(zurueck).toHaveFocus();
		await zurueck.click();
		expect(leiste.modus).toBe('offen');
	});

	it('Leitung (Theresa): Organisation mit Verwaltung, kein Mein Bereich', async () => {
		anmelden('verantwortlich');
		await render(Seitenleiste);
		await expect
			.element(page.getByRole('link', { name: 'Organisation', exact: true }))
			.toHaveAttribute('href', expect.stringMatching(/\/organisation$/));
		await aufklappen('Organisation');
		await expect.element(page.getByRole('link', { name: 'Verwaltung' })).toBeVisible();
		await expect.element(page.getByRole('link', { name: 'Leitungsraum' })).toBeVisible();
		expect(page.getByRole('link', { name: 'Mein Bereich' }).elements()).toHaveLength(0);
	});

	it('GL zugleich Mutter (Katrin): Mein Bereich mit Meine Kinder', async () => {
		anmelden('leitung');
		await render(Seitenleiste);
		await expect
			.element(page.getByRole('link', { name: 'Mein Bereich', exact: true }))
			.toBeVisible();
		await aufklappen('Mein Bereich');
		await expect.element(page.getByRole('link', { name: 'Meine Kinder' })).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: 'Organisation', exact: true }))
			.toBeVisible();
	});

	it('Minis-Verantwortlicher (Markus): Organisation führt direkt zum Dienstplan', async () => {
		anmelden('minis');
		await render(Seitenleiste);
		await expect
			.element(page.getByRole('link', { name: 'Organisation', exact: true }))
			.toHaveAttribute('href', expect.stringMatching(/\/leitung\/minis$/));
		expect(page.getByRole('button', { name: /^Organisation/ }).elements()).toHaveLength(0);
	});
});
