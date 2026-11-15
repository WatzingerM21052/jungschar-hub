import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Minis-Plan im Leitungsraum (Rework P9a, Spez. §5): Vertretungen bestätigen
 * und ablehnen mit Rückfrage, der Plan nur lesend mit Hinweisen je Woche.
 * Startdaten: eine Vertretung wartet, eine ist noch offen (nach dem 12.12.).
 */
const v = (id: string) => demo.vertretungen.find((x) => x.id === id);
const dialog = (name: string) => page.getByRole('dialog', { name });

beforeEach(() => demoZuruecksetzen());

describe('Leitung: Minis-Plan', () => {
	it('Markus bestätigt eine wartende Vertretung nach Rückfrage', async () => {
		anmelden('minis');
		await render(Seite);
		await expect
			.element(page.getByRole('radio', { name: /^Vertretungen/ }))
			.toHaveAccessibleName('Vertretungen (1)');
		const wartet = v('v-start-wartet')!;
		const karte = page.getByRole('listitem').filter({ hasText: /übernimmt für/ });
		await expect.element(karte).toBeVisible();
		await karte.getByRole('button', { name: /^Bestätigen:/ }).click();
		const frage = dialog('Vertretung bestätigen?');
		await expect.element(frage).toBeVisible();
		await frage.getByRole('button', { name: 'Bestätigen' }).click();
		expect(v(wartet.id)?.bestaetigt).toBe(true);
		await expect.element(page.getByText('Nichts zu bestätigen')).toBeVisible();
	});

	it('Ablehnen macht die Abmeldung wieder offen, sie steht dann unter „Noch ohne Vertretung“', async () => {
		anmelden('minis');
		await render(Seite);
		await page.getByRole('button', { name: /^Ablehnen:/ }).click();
		await dialog('Übernahme ablehnen?').getByRole('button', { name: 'Ablehnen' }).click();
		expect(v('v-start-wartet')?.uebernimmt).toBeUndefined();
		expect(
			page
				.getByRole('listitem')
				.filter({ hasText: /kann nicht/ })
				.elements().length
		).toBe(2);
	});

	it('„Noch ohne Vertretung“ leise, automatische mit Vermerk', async () => {
		anmelden('minis');
		demo.vertretungen.find((x) => x.id === 'v-start-offen')!.automatisch = true;
		await render(Seite);
		await expect.element(page.getByRole('heading', { name: 'Noch ohne Vertretung' })).toBeVisible();
		await expect.element(page.getByText(/Aus einem Zeitraum „kann nicht“/)).toBeVisible();
	});

	it('Plan lesend, mit Hinweis-Pillen je Woche', async () => {
		anmelden('minis');
		// Eine Woche ohne Obermini und mit nur zwei Minis.
		demo.dienstwochen[1].minis = ['k-theo', 'k-marie'];
		await render(Seite);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		await expect.element(page.getByRole('table')).toBeVisible();
		expect(document.querySelectorAll('table tbody tr')).toHaveLength(13);
		await expect.element(page.getByText('Weniger als 5 Minis')).toBeVisible();
		await expect.element(page.getByText('Kein Obermini dabei')).toBeVisible();
		expect(page.getByRole('table').getByRole('button').elements()).toHaveLength(0);
	});

	it('Katrin (GL ohne Minis-Recht): kein Zugriff', async () => {
		anmelden('leitung');
		await render(Seite);
		await expect.element(page.getByText('Kein Zugriff')).toBeVisible();
		expect(page.getByRole('button', { name: /^Bestätigen/ }).elements()).toHaveLength(0);
	});
});

describe('Leitung: Minis-Plan, Fix-Runde', () => {
	it('vergangene Gottesdienste: keine Bestätigen-Knöpfe', async () => {
		anmelden('minis');
		const w = demo.dienstwochen[0];
		demo.vertretungen.push({
			id: 'v-alt',
			dienstwocheId: w.id,
			gottesdienstId: 'm-1011',
			von: w.minis[0],
			uebernimmt: 'k-theo',
			bestaetigt: false
		});
		await render(Seite);
		await expect
			.element(page.getByRole('radio', { name: /^Vertretungen/ }))
			.toHaveAccessibleName('Vertretungen (1)');
		expect(page.getByRole('button', { name: /^Bestätigen/ }).elements()).toHaveLength(1);
	});

	it('Oberminis im Plan gekennzeichnet, mit Legende; nirgends „wird protokolliert“', async () => {
		anmelden('minis');
		await render(Seite);
		expect(document.body.textContent).not.toMatch(/protokolliert/i);
		await page.getByRole('radio', { name: 'Plan', exact: true }).click();
		await expect.element(page.getByRole('table')).toBeVisible();
		expect(document.querySelector('table')!.textContent).toContain('(Obermini)');
		expect(document.querySelector('.legende')!.textContent).toContain('Obermini');
		expect(document.body.textContent).not.toMatch(/protokolliert/i);
	});
});
