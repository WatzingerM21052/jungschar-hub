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
const props = { data: { id: spiel.id }, params: { id: spiel.id } } as never;

describe('Spiel-Detailseite', () => {
	it('zeigt Titel, Eckdaten und den Ablauf als nummerierte Schritte', async () => {
		await render(Seite, props);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent(spiel.titel);
		await expect.element(page.getByRole('list', { name: 'Eckdaten' }).first()).toBeVisible();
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

describe('Spiel-Detailseite: Schritt für Schritt (Entwurfsrunde 30.11.)', () => {
	it('blättert die Schritte und endet mit „Los geht’s!“', async () => {
		const ablauf = schritte(spiel);
		await render(Seite, props);
		await page.getByRole('button', { name: 'Schritt für Schritt' }).click();
		const dialog = page.getByRole('dialog');
		await expect.element(dialog).toBeVisible();
		await expect.element(dialog.getByText(`Schritt 1 von ${ablauf.length}`)).toBeVisible();
		await expect.element(dialog.getByText(ablauf[0])).toBeVisible();
		for (let i = 1; i < ablauf.length; i++)
			await dialog.getByRole('button', { name: 'Weiter' }).click();
		await expect.element(dialog.getByText(ablauf.at(-1)!)).toBeVisible();
		await dialog.getByRole('button', { name: 'Los geht’s!' }).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	});
});

describe('Spiel-Detailseite: Sprung über die Stationen (User 30.11.)', () => {
	it('ein Klick auf eine Station springt zu ihrem Schritt', async () => {
		const ablauf = schritte(spiel);
		await render(Seite, props);
		await page.getByRole('button', { name: 'Schritt für Schritt' }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByRole('button', { name: `Zu Schritt ${ablauf.length}` }).click();
		await expect
			.element(dialog.getByText(`Schritt ${ablauf.length} von ${ablauf.length}`))
			.toBeVisible();
		await expect
			.element(dialog.getByRole('button', { name: `Zu Schritt ${ablauf.length}` }))
			.toHaveAttribute('aria-current', 'step');
	});
});

describe('Spiel-Detailseite: Ausbau 13.12.', () => {
	it('„Darauf achten“, „Passt auch“ mit drei anderen Spielen und Drucken', async () => {
		await render(Seite, props);
		const achtung = page.getByRole('region', { name: 'Darauf achten' });
		for (const a of spiel.achtung ?? []) await expect.element(achtung.getByText(a)).toBeVisible();
		const passt = page.getByRole('region', { name: 'Passt auch' });
		const links = passt.getByRole('link').elements() as HTMLAnchorElement[];
		expect(links).toHaveLength(3);
		expect(links.some((l) => l.href.endsWith(`/spiele/${spiel.id}`))).toBe(false);
		await expect.element(page.getByRole('button', { name: 'Spiel drucken' })).toBeVisible();
	});

	it('ohne Hinweise gibt es keinen Kasten „Darauf achten“', async () => {
		const ohne = spiele.find((s) => !s.achtung)!;
		await render(Seite, { data: { id: ohne.id }, params: { id: ohne.id } } as never);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent(ohne.titel);
		expect(page.getByRole('region', { name: 'Darauf achten' }).elements()).toHaveLength(0);
	});
});

describe('Spiel-Detailseite: Wechsel über „Passt auch“', () => {
	it('Häkchen vom vorigen Spiel bleiben nicht stehen', async () => {
		const [a, b] = spiele.filter((s) => s.material.includes('Augenbinden'));
		const ansicht = await render(Seite, { data: { id: a.id }, params: { id: a.id } } as never);
		await page.getByRole('checkbox', { name: 'Augenbinden' }).click();
		await expect.element(page.getByRole('checkbox', { name: 'Augenbinden' })).toBeChecked();
		await ansicht.rerender({ data: { id: b.id }, params: { id: b.id } } as never);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent(b.titel);
		await expect.element(page.getByRole('checkbox', { name: 'Augenbinden' })).not.toBeChecked();
	});
});
