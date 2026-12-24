import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { design, designSeitenFuer, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import {
	SCHRIFT_SCHLUESSEL,
	schriftgroesse,
	schriftgroesseAnwenden,
	schriftgroesseSetzen
} from '#lib/darstellung/schriftgroesse.svelte.ts';
import { benachrichtigung } from '#lib/demo/benachrichtigung.svelte.ts';
import { meineMeldungen } from '#lib/demo/meldungenAktionen.svelte.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoJetzt, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { tagPlus, wochenBeginn } from '#lib/minis/dienstwochen.ts';
import Einstellungen from './+page.svelte';

/** Den Bereich öffnen wie über die Adresse. */
async function zeigen(bereich: string) {
	location.hash = bereich;
	await render(Einstellungen);
}
afterEach(() => history.replaceState(history.state, '', location.pathname + location.search));

/*
 * Design-Runde D2: Fotos sind nur im Stammblatt geregelt. Seit dem
 * Struktur-Audit 30.11. (Nr. 3) steht hier auch kein Weg mehr dorthin.
 */
describe('Einstellungen ohne Fotos (Spez. D2 §3, Struktur-Audit Nr. 3)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('keine Foto-Schalter und keine Foto-Links', async () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		await zeigen('');
		for (const [bereich, name, schalter] of [
			['aussehen', 'Aussehen', 0],
			['listen', 'Listen und Seiten', 2],
			['benachrichtigungen', 'Benachrichtigungen', 6], // Termine, Aktionen, zwei für Minis, Neuigkeiten, Ruhezeit
			['geraet', 'App und Gerät', 0]
		] as const) {
			location.hash = bereich;
			await expect.element(page.getByRole('heading', { level: 2, name })).toBeVisible();
			expect(document.querySelectorAll('[role=switch]')).toHaveLength(schalter);
			expect(page.getByRole('link', { name: /Fotos von/ }).elements()).toHaveLength(0);
			expect(document.body.textContent).not.toContain('Darf fotografiert werden');
		}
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
		await zeigen('benachrichtigungen');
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
			.element(page.getByRole('switch', { name: /Termine und Gruppenstunden/ }))
			.toBeVisible();
		await expect
			.element(page.getByText(/Erinnerungen erscheinen derzeit in der Glocke/))
			.toBeVisible();
	});

	it('ohne eigene Minis keine Minis-Schalter', async () => {
		anmelden('eltern');
		for (const k of demo.kinder) k.gruppen = k.gruppen.filter((gr) => gr !== 'minis');
		await zeigen('benachrichtigungen');
		await expect
			.element(page.getByRole('switch', { name: /Termine und Gruppenstunden/ }))
			.toBeVisible();
		expect(page.getByRole('switch').elements()).toHaveLength(4); // Termine, Aktionen, Neuigkeiten, Ruhezeit
	});
});

describe('App installieren (P9e2)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('hat einen eigenen Abschnitt mit dem Satz zur Nutzung ohne Internet', async () => {
		anmelden('eltern');
		await zeigen('geraet');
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
		await zeigen('listen');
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

describe('Benachrichtigungen (User 24.12.)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('eltern');
	});

	it('Vorgabe, eigene Zeit und zweite Erinnerung werden gespeichert', async () => {
		await zeigen('benachrichtigungen');
		const erste = page.getByRole('combobox', { name: '1. Erinnerung, Termine und Gruppenstunden' });
		await expect.element(erste).toHaveTextContent('1 Tag vorher');
		await erste.click();
		await page.getByRole('option', { name: '2 Stunden vorher' }).click();
		expect(benachrichtigung().termine.vorher).toEqual([120]);

		await erste.click();
		await page.getByRole('option', { name: 'Eigene Zeit' }).click();
		const zahl = page.getByRole('spinbutton', { name: /1\. Erinnerung, Termine/ });
		await zahl.fill('3');
		expect(benachrichtigung().termine.vorher).toEqual([180]);
		// Ungültig: Hinweis am Feld, die letzte gültige Zeit bleibt.
		await zahl.fill('0');
		await expect.element(page.getByText(/Bitte eine ganze Zahl eingeben/)).toBeVisible();
		expect(benachrichtigung().termine.vorher).toEqual([180]);

		await page.getByRole('button', { name: 'Zweite Erinnerung' }).click();
		expect(benachrichtigung().termine.vorher).toEqual([180, 120]);
		await page.getByRole('button', { name: /^1\. Erinnerung, Termine.* entfernen/ }).click();
		expect(benachrichtigung().termine.vorher).toEqual([120]);
	});

	it('Neuigkeiten aus: keine Infos in der Glocke; je Konto getrennt', async () => {
		await zeigen('benachrichtigungen');
		const infos = () => meineMeldungen().filter((m) => m.art === 'info').length;
		expect(infos()).toBeGreaterThan(0);
		await page.getByRole('switch', { name: /^Neuigkeiten/ }).click();
		expect(infos()).toBe(0);
		expect(Object.keys(demo.benachrichtigung)).toHaveLength(1);
	});

	it('Schalter der Leitung nur für die Leitung', async () => {
		await zeigen('benachrichtigungen');
		expect(page.getByRole('switch', { name: /^Anfragen/ }).elements()).toHaveLength(0);
	});

	it('Leitung: Anfragen lassen sich abschalten', async () => {
		anmelden('leitung');
		await zeigen('benachrichtigungen');
		const anfragen = () => meineMeldungen().filter((m) => m.art === 'anfrage').length;
		expect(anfragen()).toBeGreaterThan(0);
		await page.getByRole('switch', { name: /^Anfragen/ }).click();
		expect(anfragen()).toBe(0);
	});
});

describe('Schriftgröße (User 24.12.)', () => {
	afterEach(() => schriftgroesseSetzen('normal'));

	it('wählt, merkt sich die Größe und steht in der Übersicht', async () => {
		await zeigen('aussehen');
		await page.getByText('Sehr groß', { exact: true }).click();
		expect(schriftgroesse()).toBe('sehr-gross');
		expect(localStorage.getItem(SCHRIFT_SCHLUESSEL)).toBe('sehr-gross');
		await expect.element(page.getByText(/Schrift Sehr groß/)).toBeInTheDocument();
		const el = document.createElement('div');
		schriftgroesseAnwenden('sehr-gross', el);
		expect(el.dataset.schrift).toBe('sehr-gross');
		schriftgroesseAnwenden('normal', el);
		expect(el.dataset.schrift).toBeUndefined();
	});
});
