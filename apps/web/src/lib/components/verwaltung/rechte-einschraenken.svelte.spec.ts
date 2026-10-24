import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { GL_RECHTE } from '#lib/verwaltung/modell.ts';
import RechteEinschraenken from './RechteEinschraenken.svelte';

/*
 * „Rechte einschränken…“ (Paket 5b Task 6): Die Schalter zeigen, was die GL
 * darf („an“ = erlaubt), Speichern ruft `rechteSetzen` mit den entzogenen
 * Rechten in der Reihenfolge von `GL_RECHTE`.
 */
const katrin = () => demo.personen.find((p) => p.id === 'p-katrin')!;
const schalter = (titel: string) => page.getByRole('switch', { name: new RegExp(`^${titel}`) });

describe('RechteEinschraenken', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-johanna';
	});

	it('Schalter stimmen mit `eingeschraenkt` überein', async () => {
		katrin().eingeschraenkt = ['abzeichen', 'planen'];
		render(RechteEinschraenken, { person: katrin(), offen: true });

		await expect
			.element(
				page.getByText('Nimm nur weg, was gerade nicht klappt. Ansehen bleibt immer erlaubt.')
			)
			.toBeVisible();
		for (const r of GL_RECHTE) {
			const s = schalter(r.titel);
			if (r.recht === 'abzeichen' || r.recht === 'planen')
				await expect.element(s).not.toBeChecked();
			else await expect.element(s).toBeChecked();
		}
	});

	it('Speichern ruft `rechteSetzen` mit den entzogenen Rechten', async () => {
		render(RechteEinschraenken, { person: katrin(), offen: true });

		await schalter('Anwesenheit').click();
		await schalter('Abzeichen').click();
		await page.getByRole('button', { name: 'Speichern' }).click();

		// Wirkung und Protokoll von `rechteSetzen`, sortiert wie `GL_RECHTE`.
		await expect.poll(() => katrin().eingeschraenkt).toEqual(['abzeichen', 'anwesenheit']);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'rechte-geaendert',
			zielPersonId: 'p-katrin'
		});
	});

	it('alles wieder an: `eingeschraenkt` ist weg', async () => {
		katrin().eingeschraenkt = ['abzeichen'];
		render(RechteEinschraenken, { person: katrin(), offen: true });
		await schalter('Abzeichen').click();
		await page.getByRole('button', { name: 'Speichern' }).click();
		await expect.poll(() => katrin().eingeschraenkt).toBeUndefined();
	});
});
