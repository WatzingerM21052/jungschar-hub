import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { Ansicht } from '#lib/demo/konten.ts';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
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

	it('Leitung: alle Alben, mit Auswahl der Sichtbarkeit', async () => {
		await zeigen('leitung');
		expect(titel()).toEqual(['Erntedank', 'Jungschar-Start', 'Lager 2026']);
		expect(document.querySelectorAll('select')).toHaveLength(3);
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
