import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { waehle } from '#lib/klappwahl-test.ts';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { alleAktionen } from '#lib/demo/aktionenJetzt.svelte.ts';
import type { Ansicht } from '#lib/demo/konten.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';
import Seite from './+page.svelte';

/*
 * Galerie (Entscheidung 11.11.2026, Review F2): Familien, Jugendliche und
 * Mitglieder sehen bis zum Backend nur Alben für alle Familien der Jungschar
 * und öffentliche. Die Leitung sieht alle und stellt die Sichtbarkeit ein.
 * Cover kommen aus der Bildwelt und sind reine Dekoration.
 */
const titel = () =>
	page
		.getByRole('heading', { level: 2 })
		.elements()
		.map((h) => h.textContent);

async function zeigen(ansicht: Ansicht) {
	anmelden(ansicht);
	render(Seite, {} as never);
	await expect.element(page.getByRole('heading', { level: 1 })).toBeVisible();
}

describe('Galerie: Sichtbarkeit der Alben je Konto', () => {
	beforeEach(() => demoZuruecksetzen());

	it.each(['eltern', 'jugend', 'mitglied'] as const)(
		'%s: nur Alben für alle Familien, keine „Nur wer dabei war“',
		async (ansicht) => {
			await zeigen(ansicht);
			expect(titel()).toEqual(['Erntedank']);
			expect(document.body.textContent).not.toContain('Jungschar-Start');
			expect(document.body.textContent).not.toContain('Lager 2026');
			// Familien stellen nichts ein.
			expect(document.querySelector('select')).toBeNull();
		}
	);

	it('Leitung: alle Alben, je eines mit Drei-Punkte-Menü (User 30.11.)', async () => {
		await zeigen('leitung');
		expect(titel()).toEqual(['Erntedank', 'Jungschar-Start', 'Lager 2026']);
		await expect
			.element(page.getByRole('button', { name: 'Weitere Aktionen: Lager 2026' }))
			.toBeVisible();
		expect(document.querySelectorAll('select')).toHaveLength(0);
	});

	it('öffentliches Album sehen auch Familien', async () => {
		await zeigen('eltern');
		demo.alben.find((a) => a.id === 'lager-2026')!.sichtbarkeit = 'oeffentlich';
		await expect.poll(titel).toEqual(['Erntedank', 'Lager 2026']);
	});

	it('kein sichtbares Album: ruhiger Leerzustand statt leerer Seite', async () => {
		await zeigen('eltern');
		demo.alben.find((a) => a.id === 'erntedank')!.sichtbarkeit = 'teilnehmende';
		await expect.element(page.getByText('Noch keine Alben für euch')).toBeVisible();
		expect(titel()).toEqual([]);
	});

	it('Cover sind Dekoration: Bild aus der Bildwelt mit leerem Alternativtext', async () => {
		await zeigen('leitung');
		const bilder = [...document.querySelectorAll<HTMLImageElement>('img.cover')];
		expect(bilder).toHaveLength(3);
		expect(bilder.map((b) => b.getAttribute('alt'))).toEqual(['', '', '']);
		expect(bilder[0].getAttribute('src')).toMatch(/bilder\/alben\/erntedank\.svg$/);
	});
});

describe('Galerie: Jahresleiste (User 30.11.)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('zeigt höchstens drei Jahre als Knöpfe, ältere in einer Auswahl', async () => {
		const basis = demo.alben[0];
		for (const jahr of ['2025', '2024', '2023', '2022'])
			demo.alben.push({
				...basis,
				id: `alt-${jahr}`,
				titel: `Album ${jahr}`,
				datum: `Juli ${jahr}`
			});
		await zeigen('leitung');
		const knoepfe = page.getByRole('group', { name: 'Jahr' }).getByRole('button');
		expect(knoepfe.elements().map((k) => k.textContent?.trim())).toEqual(['2026', '2025', '2024']);
		const auswahl = page.getByRole('combobox', { name: 'Älteres Jahr wählen' });
		await waehle(auswahl, '2022');
		await expect.poll(titel).toEqual(['Album 2022']);
		await page.getByRole('button', { name: '2025' }).click();
		await expect.poll(titel).toEqual(['Album 2025']);
	});

	it('„Bald hier“ nennt keine Aktion, die schon ein Album hat', async () => {
		demo.alben = demo.alben.slice(0, 1);
		await zeigen('leitung');
		const bald = () => document.querySelector('.bald strong')?.textContent ?? '';
		await expect.poll(bald).toMatch(/^Bald hier: /);
		const titel = bald().replace('Bald hier: ', '');
		demo.alben[0].aktion = alleAktionen().find((a) => a.titel === titel)!.id;
		await expect.poll(bald).not.toContain(titel);
	});

	it('jedes Album führt zur eigenen Seite', async () => {
		await zeigen('leitung');
		const link = page.getByRole('link', { name: 'Erntedank' });
		await expect
			.element(link)
			.toHaveAttribute('href', expect.stringMatching(/\/galerie\/erntedank$/));
	});
});

describe('Design „Pinnwand“ (User 6.12.)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		designsZuruecksetzen();
		anmelden('eltern');
	});
	afterEach(() => designsZuruecksetzen());

	it('Alben als Polaroids auf der Korkwand, Titel bleibt ein Link', async () => {
		designSetzen('galerie', 'pinnwand');
		await render(Seite);
		await expect.poll(() => document.querySelector('.bereich.pinnwand')).not.toBeNull();
		expect(document.querySelectorAll('.pinnwand .album').length).toBeGreaterThan(0);
		const link = document.querySelector<HTMLAnchorElement>('.pinnwand .album h2 a');
		expect(link?.getAttribute('href')).toMatch(/\/galerie\//);
	});
});
