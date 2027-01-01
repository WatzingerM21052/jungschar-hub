import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { aktionVon } from '#lib/demo/aktionenJetzt.svelte.ts';
import { demoTeamStand, teamVomKind } from '#lib/demo/aktionTeams.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import AktionTeams from './AktionTeams.svelte';

/* Gruppen beim Sternsingen (Entscheidung 0045) im Testbereich. */
const ID = 'sternsingen-2027';
const zahl = (team: string) => demoTeamStand(ID).kinder.filter((k) => k.team === team).length;
const aktion = () => aktionVon(ID)!;

beforeEach(() => {
	demoZuruecksetzen();
	demo.rolle = 'leitung';
});

describe('Gruppen einer Aktion', () => {
	it('teilt alle gleichmäßig auf und nimmt es zurück', async () => {
		render(AktionTeams, { aktion: aktion() });
		const gesamt = demoTeamStand(ID).kinder.length;
		expect(gesamt).toBeGreaterThan(5);
		await page.getByRole('button', { name: 'Aufteilen' }).click();
		await expect.poll(() => zahl('team-caspar') + zahl('team-melchior')).toBe(gesamt);
		expect(Math.abs(zahl('team-caspar') - zahl('team-melchior'))).toBeLessThanOrEqual(1);
		await expect.element(page.getByText('Noch ohne Gruppe')).not.toBeInTheDocument();
	});

	it('wählt Kinder für eine Gruppe, die Familie sieht sie dann', async () => {
		render(AktionTeams, { aktion: aktion() });
		const lena = demoTeamStand(ID).kinder.find((k) => k.name.startsWith('Lena'))!;
		await page.getByRole('button', { name: 'Kinder für Gruppe Caspar wählen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Gruppe Caspar' });
		await dialog.getByRole('checkbox', { name: new RegExp(`^${lena.name}`) }).click();
		await dialog.getByRole('button', { name: 'Speichern (1)' }).click();
		await expect.poll(() => zahl('team-caspar')).toBe(1);
		const kind = demo.kinder.find((k) => k.vorname === 'Lena')!;
		expect(teamVomKind(ID, kind.id)?.name).toBe('Gruppe Caspar');
		// Gibt es die Gruppe nicht mehr, ist das Kind wieder ohne.
		demo.aktionen = demo.aktionen.map((a) => (a.id === ID ? { ...a, teams: [] } : a));
		expect(teamVomKind(ID, kind.id)).toBeUndefined();
	});

	it('legt eine Gruppe an, ohne Namen geht es nicht', async () => {
		render(AktionTeams, { aktion: aktion() });
		await page.getByRole('button', { name: 'Neue Gruppe' }).click();
		const dialog = page.getByRole('dialog', { name: 'Neue Gruppe' });
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		await expect.element(dialog.getByText('Wie heißt die Gruppe?')).toBeVisible();
		await dialog.getByLabelText('Name').fill('Gruppe Balthasar');
		await dialog.getByRole('button', { name: 'Speichern' }).click();
		await expect.poll(() => aktion().teams?.length).toBe(3);
	});
});
