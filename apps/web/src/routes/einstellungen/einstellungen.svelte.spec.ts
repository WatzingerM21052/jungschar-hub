import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { design, designSeitenFuer, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import { meineMeldungen } from '#lib/demo/meldungenAktionen.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoJetzt, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { tagPlus, wochenBeginn } from '#lib/minis/dienstwochen.ts';
import Einstellungen from './+page.svelte';

/*
 * Design-Runde D2: Fotos sind nur im Stammblatt geregelt. Seit dem
 * Struktur-Audit 30.11. (Nr. 3) steht hier auch kein Weg mehr dorthin.
 */
describe('Einstellungen ohne Fotos (Spez. D2 §3, Struktur-Audit Nr. 3)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('keine Foto-Schalter und keine Foto-Links', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		render(Einstellungen);
		await expect.element(page.getByRole('heading', { name: 'Darstellung' })).toBeVisible();
		expect(page.getByRole('link', { name: /Fotos von/ }).elements()).toHaveLength(0);
		expect(page.getByRole('switch').elements()).toHaveLength(5); // Push, Gruppenstunden, zwei für Minis, lebendiger Pass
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
		expect(page.getByRole('switch').elements()).toHaveLength(3); // Push, Gruppenstunden, lebendiger Pass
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

describe('Designs (User 6.12.): Werkstatt statt Liste', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		designsZuruecksetzen();
	});
	afterEach(() => designsZuruecksetzen());

	it('Karte mit Knopf, die Werkstatt öffnet sich als Dialog und wählt sofort', async () => {
		demo.rolle = 'eltern';
		render(Einstellungen);
		await expect
			.element(page.getByText(`${designSeitenFuer(false).length} Bereiche zum Gestalten`))
			.toBeVisible();
		await page.getByRole('button', { name: 'Designs gestalten' }).click();
		const dialog = page.getByRole('dialog', { name: 'Designs gestalten' });
		await expect.element(dialog).toBeVisible();
		await dialog
			.getByRole('navigation', { name: 'Bereiche' })
			.getByRole('button', { name: /Neuigkeiten/ })
			.click();
		const varianten = dialog.getByRole('radiogroup', { name: 'Neuigkeiten' });
		await expect.element(varianten.getByRole('radio', { name: /^Zeitleiste/ })).toBeChecked();
		await varianten.getByText('Anschlagbrett', { exact: true }).click();
		expect(design('neuigkeiten')).toBe('brett');
		await dialog.getByRole('button', { name: 'Fertig' }).click();
		await expect.element(dialog).not.toBeInTheDocument();
		await expect.element(page.getByText(/1 davon nach deinem Geschmack/)).toBeVisible();
	});
});
