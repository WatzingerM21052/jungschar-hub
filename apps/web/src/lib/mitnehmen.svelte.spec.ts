import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Mitgenommen from './components/aktionen/Mitgenommen.svelte';
import Mitnehmen from './components/aktionen/Mitnehmen.svelte';
import { aktionVon } from './demo/aktionenJetzt.svelte';
import { anmelden } from './demo/sitzung.svelte';
import { demo, demoZuruecksetzen } from './demo/zustand.svelte';
import {
	allesAuspacken,
	altesAuspacken,
	einpacken,
	istMitgenommen,
	mitgenommen,
	mitnehmen,
	mitnehmenNeuLesen
} from './mitnehmen.svelte';

import { MITGENOMMEN } from './testraum/art';
import { kontoMerken } from './testraum/konto';

/* Lagermodus ohne Netz (Entscheidung 0051). */
const ID = 'lager-2027';
const roh = () => localStorage.getItem(MITGENOMMEN) ?? '';
beforeEach(() => {
	demoZuruecksetzen();
	allesAuspacken();
	anmelden('admin');
});

describe('Offline mitnehmen', () => {
	it('einpacken, nach dem Neuladen noch da, wieder auspacken', async () => {
		const aktion = aktionVon(ID)!;
		render(Mitnehmen, { aktion });
		await page.getByRole('button', { name: 'Offline mitnehmen' }).click();
		mitnehmenNeuLesen();
		expect(mitgenommen()[0]).toMatchObject({ id: ID, titel: aktion.titel });
		expect(mitgenommen()[0].tage).toHaveLength(demo.lagerplaene[ID].tage.length);
		await page.getByRole('button', { name: 'Offline dabei' }).click();
		expect(roh()).toBe('');
	});

	it('packt nie Namen von Kindern oder der Leitung ein', () => {
		mitnehmen(einpacken(aktionVon(ID)!, demo.lagerplaene[ID], new Date()));
		expect(roh()).not.toMatch(/"wer"|kindId|telefon|allerg/i);
		for (const p of demo.personen) expect(roh()).not.toContain(p.id);
	});

	it('Familien bekommen das Lagerprogramm der Leitung nicht mit', async () => {
		anmelden('eltern');
		render(Mitnehmen, { aktion: aktionVon(ID)! });
		await page.getByRole('button', { name: 'Offline mitnehmen' }).click();
		expect(mitgenommen()[0].tage).toEqual([]);
	});

	it('geht beim Ausloggen und mit einem anderen Konto weg', () => {
		kontoMerken('a@example.org');
		for (const danach of ['b@example.org', null]) {
			mitnehmen(einpacken(aktionVon(ID)!, undefined, new Date()));
			kontoMerken(danach === null ? 'b@example.org' : 'a@example.org');
			mitnehmen(einpacken(aktionVon(ID)!, undefined, new Date()));
			kontoMerken(danach);
			expect(roh()).toBe('');
		}
	});

	it('zeigt alles ohne Server und verschwindet am Tag nach der Aktion', async () => {
		mitnehmen(einpacken(aktionVon(ID)!, demo.lagerplaene[ID], new Date()));
		render(Mitgenommen);
		await expect.element(page.getByRole('heading', { name: 'Offline dabei' })).toBeVisible();
		await expect.element(page.getByRole('heading', { name: 'Mitbringen' })).toBeVisible();
		const { bis } = mitgenommen()[0];
		altesAuspacken(new Date(`${bis}T20:00`));
		expect(istMitgenommen(ID)).toBe(true);
		const danach = new Date(`${bis}T12:00`);
		danach.setDate(danach.getDate() + 1);
		altesAuspacken(danach);
		expect(istMitgenommen(ID)).toBe(false);
	});
});
