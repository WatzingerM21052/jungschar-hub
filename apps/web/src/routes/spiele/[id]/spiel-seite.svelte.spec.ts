import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { schritte, spiele } from '#lib/demo/spiele.ts';
import Seite from './+page.svelte';

/*
 * Spiel-Detailseite (Paket 4, Designplan 29.11.): fester Aufbau mit
 * Eckdaten, Material zum Abhaken und Ablauf in Schritten.
 */
const spiel = spiele.find((s) => s.id === 'schatzsuche-pfarrgarten')!;
const props = { data: { spiel }, params: { id: spiel.id } } as never;

describe('Spiel-Detailseite', () => {
	it('zeigt Titel, Eckdaten und den Ablauf als nummerierte Schritte', async () => {
		await render(Seite, props);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent(spiel.titel);
		await expect.element(page.getByRole('list', { name: 'Eckdaten' })).toBeVisible();
		expect(document.querySelector('.eckdaten')!.textContent).toMatch(/45\s+Min/);
		const ablauf = [...document.querySelectorAll('ol.schritte li')].map((l) =>
			l.textContent?.trim()
		);
		expect(ablauf).toEqual(schritte(spiel));
	});

	it('Material lässt sich abhaken, dann heißt es „Alles da.“', async () => {
		await render(Seite, props);
		await expect.element(page.getByRole('status')).not.toBeInTheDocument();
		for (const m of spiel.material) await page.getByRole('checkbox', { name: m }).click();
		await expect.element(page.getByRole('status')).toHaveTextContent('Alles da.');
	});
});
