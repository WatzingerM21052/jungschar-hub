import type { Component } from 'svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { abmelden, anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Anleitung from './anleitung/+page.svelte';
import Datenschutz from './datenschutz/+page.svelte';
import Einstellungen from './einstellungen/+page.svelte';
import Impressum from './impressum/+page.svelte';
import Konto from './konto/+page.svelte';
import Nutzungsbedingungen from './nutzungsbedingungen/+page.svelte';
import Profil from './profil/+page.svelte';

/*
 * Zielseiten des Profilmenüs (Rework P4, Spez. §5): schlanke Seiten ohne
 * Backend, Testversions-Hinweise als InfoBox, nichts erfunden.
 */
function zeigen(Seite: Component) {
	for (const alt of document.querySelectorAll('main')) alt.remove();
	render(Seite, { target: document.body.appendChild(document.createElement('main')) });
}
const haupt = () => page.getByRole('main');

afterEach(() => designsZuruecksetzen());

describe('Profilseiten (Rework P4)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('/profil als Eltern: Name, E-Mail, Kinder mit Gruppe, Link „Meine Kinder“, keine Schalter', async () => {
		anmelden('eltern');
		zeigen(Profil);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Profil');
		await expect.element(haupt().getByText('Familie Berger').first()).toBeVisible();
		await expect.element(haupt().getByText('familie.berger@example.org')).toBeVisible();
		await expect.element(haupt().getByText('Elternteil', { exact: true })).toBeVisible();
		const familie = page.getByRole('region', { name: 'Familie' });
		await expect
			.element(familie.getByRole('link', { name: /^Lena · / }))
			.toHaveAttribute('href', expect.stringMatching(/\/mehr\/kinder\/k-lena$/));
		await expect.element(familie.getByRole('link', { name: /^Jonas · .*Minis/ })).toBeVisible();
		// Struktur-Audit 30.11. (Nr. 7, 8): keine „Deine Bereiche“, dafür Wege zu den zwei Nachbarseiten.
		expect(page.getByRole('region', { name: 'Deine Bereiche' }).elements()).toHaveLength(0);
		const wege = page.getByRole('navigation', { name: 'Weitere Seiten zu deinem Konto' });
		await expect.element(wege.getByRole('link', { name: /^Einstellungen/ })).toBeVisible();
		await expect.element(wege.getByRole('link', { name: /^Konto & Sicherheit/ })).toBeVisible();
		expect(wege.getByRole('link', { name: /^Profil/ }).elements()).toHaveLength(0);
		expect(page.getByRole('switch').elements()).toHaveLength(0);
	});

	it('/profil als Theresa: Kontoart und Gruppen', async () => {
		anmelden('verantwortlich');
		zeigen(Profil);
		await expect.element(haupt().getByText('Theresa', { exact: true })).toBeVisible();
		await expect
			.element(haupt().getByText('Jungschar-Verantwortliche*r', { exact: true }))
			.toBeVisible();
		await expect
			.element(
				haupt()
					.getByText(/Füchse/)
					.first()
			)
			.toBeVisible();
		expect(page.getByRole('region', { name: 'Familie' }).elements()).toHaveLength(0);
	});

	it('/profil als Sophie: eigene Gruppe, keine Familienkarte', async () => {
		anmelden('jugend');
		zeigen(Profil);
		await expect.element(haupt().getByText('sophie@example.org')).toBeVisible();
		expect(page.getByRole('region', { name: 'Familie' }).elements()).toHaveLength(0);
		await expect.element(haupt().getByText(/Kontoart/)).toBeVisible();
	});

	it('/einstellungen: Benachrichtigungen, App, Darstellung, Designs (ohne Fotos und Pass)', async () => {
		anmelden('eltern');
		zeigen(Einstellungen);
		const titel = page
			.getByRole('heading', { level: 2 })
			.elements()
			.map((e) => e.textContent?.trim());
		expect(titel).toEqual(['Benachrichtigungen', 'App installieren', 'Darstellung', 'Designs']);
		await expect
			.element(page.getByText('Woran dich die App erinnert und wie sie aussieht.'))
			.toBeVisible();
		const wege = page.getByRole('navigation', { name: 'Weitere Seiten zu deinem Konto' });
		await expect.element(wege.getByRole('link', { name: /^Profil/ })).toBeVisible();
	});

	it('/konto als Theresa: Testversions-Hinweis, nur „E-Mail ändern“ bedienbar, 2FA Pflicht', async () => {
		anmelden('verantwortlich');
		zeigen(Konto);
		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Konto & Sicherheit');
		await expect
			.element(page.getByText(/In der Testversion lässt sich hier nichts ändern/))
			.toBeVisible();
		await expect.element(haupt().getByText('theresa.verantwortlich@example.org')).toBeVisible();
		for (const name of ['Passwort ändern', 'Daten herunterladen', 'Konto löschen'])
			await expect
				.element(page.getByRole('button', { name }))
				.toHaveAttribute('aria-disabled', 'true');
		// Rework P13: Nur die Attrappe „E-Mail ändern“ ist bedienbar (E4).
		for (const knopf of page.getByRole('main').getByRole('button').elements())
			expect(knopf.getAttribute('aria-disabled') === 'true').toBe(
				knopf.textContent?.trim() !== 'E-Mail ändern'
			);
		// Roter-Faden-Audit: Gesperrtes erklärt sich beim Antippen.
		// `aria-disabled` hält Playwrights click() auf, der echte Tipp kommt trotzdem an.
		(page.getByRole('button', { name: 'Passwort ändern' }).element() as HTMLElement).click();
		await expect
			.element(page.getByRole('status').filter({ hasText: 'Kommt mit dem Echtbetrieb' }))
			.toBeInTheDocument();
		await expect.element(page.getByText('Pflicht für die Leitung')).toBeVisible();
		await expect
			.element(
				page.getByText(/Ein Passkey zählt als zweiter Faktor, ein Gerät bleibt 30 Tage gemerkt\./)
			)
			.toBeVisible();
	});

	it('/konto als Eltern: kein Pflicht-Hinweis', async () => {
		anmelden('eltern');
		zeigen(Konto);
		await expect.element(haupt().getByText('familie.berger@example.org')).toBeVisible();
		expect(page.getByText(/Pflicht für die Leitung/).elements()).toHaveLength(0);
	});

	it('/anleitung als Eltern: Reiter je Kontoart, „Eltern (du)“ gewählt, Schritte mit Lageplan und Link', async () => {
		anmelden('eltern');
		zeigen(Anleitung);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Anleitung');
		const wahl = page.getByRole('radiogroup', { name: 'Anleitung für' });
		expect(wahl.getByRole('radio').elements()).toHaveLength(4);
		await expect.element(wahl.getByRole('radio', { name: 'Eltern (du)' })).toBeChecked();
		await expect.element(page.getByRole('heading', { level: 2, name: 'Für Eltern' })).toBeVisible();
		const schritte = document.querySelectorAll('main .schritte > li');
		expect(schritte.length).toBeGreaterThanOrEqual(3);
		expect(schritte.length).toBeLessThanOrEqual(6);
		for (const s of schritte) expect(s.querySelectorAll('svg.plan')).toHaveLength(2);
		await expect
			.element(page.getByRole('link', { name: 'Zur Seite „Kalender“' }))
			.toHaveAttribute('href', '/kalender');
		// Fremde Kontoart: nur lesen, keine Links.
		await wahl.getByRole('radio', { name: 'Leitung' }).click();
		await expect
			.element(page.getByRole('heading', { level: 2, name: 'Für die Leitung' }))
			.toBeVisible();
		expect(document.querySelectorAll('main a.hin')).toHaveLength(0);
	});

	/** Text des Testversions-Hinweises oben auf /anleitung, Leerraum zusammengefasst. */
	async function anleitungsHinweis() {
		const hinweis = page.getByText(/Alle Namen und Termine sind erfunden/);
		await expect.element(hinweis).toBeVisible();
		return (hinweis.element().textContent ?? '').replace(/\s+/g, ' ');
	}

	it('/anleitung ohne Login: Hinweis ohne Profilbild, neutral (Review K8)', async () => {
		anmelden('eltern');
		abmelden();
		zeigen(Anleitung);
		const text = await anleitungsHinweis();
		expect(text).not.toContain('Profilbild');
		expect(text).toContain('Nach dem Einloggen kannst du ausprobieren');
	});

	it('/anleitung angemeldet: Hinweis nennt Profilbild und „Ansicht wechseln“', async () => {
		anmelden('eltern');
		zeigen(Anleitung);
		expect(await anleitungsHinweis()).toContain('Über dein Profilbild und „Ansicht wechseln“');
	});

	it('/anleitung als Leitung: „Leitung (du)“ ist gewählt', async () => {
		anmelden('leitung');
		zeigen(Anleitung);
		await expect.element(page.getByRole('radio', { name: 'Leitung (du)' })).toBeChecked();
		await expect
			.element(page.getByRole('heading', { level: 2, name: 'Für die Leitung' }))
			.toBeVisible();
	});

	for (const [titel, Seite] of [
		['Impressum', Impressum],
		['Datenschutz', Datenschutz],
		['Nutzungsbedingungen', Nutzungsbedingungen]
	] as const)
		it(`/${titel.toLowerCase()}: Mustertext, offene Stellen markiert, Platzhalter statt echter Angaben`, async () => {
			anmelden('eltern');
			zeigen(Seite);
			await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent(titel);
			await expect
				.element(page.getByText(/Mustertext: So sieht die Seite im Echtbetrieb aus/))
				.toBeVisible();
			expect(document.querySelectorAll('main mark').length).toBeGreaterThan(0);
			// Echte Angaben liegen nur privat, im Repo stehen Platzhalter (13.12.).
			expect(document.querySelector('main')?.textContent).not.toContain('@');
		});

	// Design-Runde 13.12.: vier Formen, Angaben bleiben Text, Kinder bleiben Links.
	for (const form of ['ausweis', 'tuerschild', 'steckbrief', 'karten'] as const)
		it(`/profil Form „${form}“: Angaben in einer Liste, Kinder als Links`, async () => {
			designSetzen('profil', form);
			anmelden('eltern');
			zeigen(Profil);
			await expect.element(haupt().getByText('Elternteil', { exact: true }).first()).toBeVisible();
			await expect.element(haupt().getByText('familie.berger@example.org')).toBeVisible();
			expect(document.querySelectorAll('main dl dt').length).toBeGreaterThanOrEqual(2);
			const familie = page.getByRole('region', { name: 'Familie' });
			await expect
				.element(familie.getByRole('link', { name: /^Lena · / }))
				.toHaveAttribute('href', expect.stringMatching(/\/mehr\/kinder\/k-lena$/));
		});
});
