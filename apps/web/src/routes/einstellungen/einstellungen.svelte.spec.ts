import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { meineMeldungen } from '#lib/demo/meldungenAktionen.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoJetzt, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { tagPlus, wochenBeginn } from '#lib/minis/dienstwochen.ts';
import Einstellungen from './+page.svelte';

/* Design-Runde D2: Fotos sind nur noch im Stammblatt geregelt, hier steht der Weg dorthin. */
describe('Einstellungen ohne Foto-Schalter (Spez. D2 §3)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('je Kind ein Link „Fotos von … im Stammblatt“, keine Foto-Schalter mehr', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		render(Einstellungen);
		const lena = page.getByRole('link', { name: 'Fotos von Lena im Stammblatt' });
		await expect
			.element(lena)
			.toHaveAttribute('href', expect.stringMatching(/\/mehr\/kinder\/k-lena#fotos$/));
		await expect
			.element(page.getByRole('link', { name: 'Fotos von Jonas im Stammblatt' }))
			.toBeVisible();
		expect(page.getByRole('switch').elements()).toHaveLength(4); // Push, Gruppenstunden, zwei für Minis
		expect(document.body.textContent).not.toContain('Darf fotografiert werden');
	});
});

describe('Erinnerungen an Mini-Dienste (P9e)', () => {
	beforeEach(() => demoZuruecksetzen());

	const minisMeldungen = () => meineMeldungen().filter((m) => m.id.startsWith('minis-woche:'));

	it('Schalter „Minis: eine Woche vorher“ nimmt die Meldung aus der Glocke', async () => {
		anmelden('eltern');
		// Jonas ist in der Woche nach der laufenden dran: heute gilt „eine Woche vorher“.
		const naechste = tagPlus(wochenBeginn(tagSchluessel(demoJetzt())), 7);
		demo.dienstwochen = [
			{
				id: 'dw-test',
				beginn: naechste,
				minis: ['k-jonas'],
				veroeffentlicht: true
			}
		];
		render(Einstellungen);
		expect(minisMeldungen()).toHaveLength(1);
		expect(minisMeldungen()[0].text).not.toContain('Jonas');

		const woche = page.getByRole('switch', {
			name: /Minis: eine Woche vorher/
		});
		await expect.element(woche).toBeChecked();
		await woche.click();
		await expect.element(woche).not.toBeChecked();
		expect(minisMeldungen()).toHaveLength(0);

		await expect.element(page.getByRole('switch', { name: /Minis: am Vortag/ })).toBeChecked();
		await expect
			.element(page.getByRole('switch', { name: /Gruppenstunden: am Vortag/ }))
			.toBeVisible();
		await expect
			.element(page.getByText(/Erinnerungen erscheinen derzeit in der Glocke/))
			.toBeVisible();
	});

	it('ohne eigene Minis keine Minis-Schalter', async () => {
		anmelden('eltern');
		for (const k of demo.kinder) k.gruppen = k.gruppen.filter((gr) => gr !== 'minis');
		render(Einstellungen);
		await expect
			.element(page.getByRole('switch', { name: /Gruppenstunden: am Vortag/ }))
			.toBeVisible();
		expect(page.getByRole('switch').elements()).toHaveLength(2);
	});
});

describe('App installieren (P9e2)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('hat einen eigenen Abschnitt mit dem Satz zur Nutzung ohne Internet', async () => {
		anmelden('eltern');
		await render(Einstellungen);
		await expect.element(page.getByRole('heading', { name: 'App installieren' })).toBeVisible();
		await expect.element(page.getByText(/funktioniert auch ohne Internet/)).toBeVisible();
	});
});
