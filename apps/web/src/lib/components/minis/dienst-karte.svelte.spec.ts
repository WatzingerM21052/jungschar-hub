import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { PlanGottesdienst } from '#lib/demo/minis.ts';
import type { Dienstwoche } from '#lib/minis/dienstwochen.ts';
import type { Dran } from '#lib/minis/dran.ts';
import DienstKarte from './DienstKarte.svelte';

const woche: Dienstwoche = {
	id: 'w1',
	beginn: '2026-11-22',
	minis: ['k-jonas'],
	veroeffentlicht: true
};
const g = (id: string, start: string, titel: string): PlanGottesdienst => ({
	id,
	start,
	titel,
	ort: 'Pfarrkirche'
});
const g1 = g('g1', '2026-11-22T09:30', 'Pfarrgottesdienst');
const g2 = g('g2', '2026-11-26T19:00', 'Abendmesse');
const karte = (name: string | RegExp) => page.getByRole('region', { name });

describe('DienstKarte', () => {
	it('davor: ruhig, Zeitraum, Abstand in Worten, erster Gottesdienst', async () => {
		const dran: Dran = {
			zustand: 'davor',
			woche,
			minis: ['k-jonas'],
			tageBis: 6,
			erster: g1
		};
		await render(DienstKarte, { dran, namen: ['Jonas'], heute: '2026-11-16' });
		const k = karte('Nächste Dienstwoche von Jonas');
		await expect.element(k).toBeVisible();
		expect(k.element().classList.contains('laeuft')).toBe(false);
		expect(k.element().textContent).toContain('22.–28. November');
		expect(k.element().textContent).toContain('in 6 Tagen');
		expect(k.element().textContent).toContain('9:30');
	});

	it('läuft: hervorgehoben mit Icon, nächster Gottesdienst groß, weitere darunter', async () => {
		const dran: Dran = {
			zustand: 'laeuft',
			woche,
			minis: ['k-jonas'],
			naechster: g1,
			weitere: [g2]
		};
		await render(DienstKarte, {
			dran,
			namen: ['Jonas'],
			heute: '2026-11-22',
			href: '/minis'
		});
		const k = karte('Diese Woche ist Jonas dran');
		await expect.element(k).toBeVisible();
		expect(k.element().classList.contains('laeuft')).toBe(true);
		expect(k.element().querySelector('svg')).not.toBeNull();
		await expect.element(k.getByText('heute 9:30')).toBeVisible();
		expect(k.element().textContent).toContain('Pfarrgottesdienst');
		expect(k.element().textContent).toContain('Pfarrkirche');
		expect(k.element().textContent).toContain('Abendmesse');
		await expect
			.element(k.getByRole('link', { name: 'Zu den Dienstwochen' }))
			.toHaveAttribute('href', '/minis');
	});

	it('du-Anrede und Woche für alle', async () => {
		const dran: Dran = {
			zustand: 'laeuft',
			woche,
			minis: ['k-sophie'],
			naechster: g1,
			weitere: []
		};
		const { unmount } = await render(DienstKarte, { dran, heute: '2026-11-21' });
		await expect.element(karte('Diese Woche bist du dran')).toBeVisible();
		await expect.element(page.getByText('morgen 9:30')).toBeVisible();
		await unmount();
		const alle: Dran = {
			zustand: 'laeuft',
			woche: { ...woche, minis: [], alle: true },
			minis: [],
			naechster: g1,
			weitere: []
		};
		await render(DienstKarte, { dran: alle, namen: [], heute: '2026-11-22' });
		await expect.element(karte('Diese Woche sind alle Minis gebeten')).toBeVisible();
	});

	it('geschafft: Dank und die nächste Woche klein', async () => {
		const dran: Dran = {
			zustand: 'geschafft',
			woche,
			minis: ['k-jonas'],
			danach: { ...woche, id: 'w9', beginn: '2026-12-13' }
		};
		await render(DienstKarte, { dran, namen: ['Jonas'], heute: '2026-11-27' });
		const k = karte('Für diese Woche geschafft. Danke!');
		await expect.element(k).toBeVisible();
		expect(k.element().classList.contains('laeuft')).toBe(false);
		expect(k.element().textContent).toContain('Nächste Dienstwoche: 13.–19. Dezember');
	});

	it('Vertretung in fremder Woche als ruhige Zeile; ohne alles keine Karte', async () => {
		const { unmount } = await render(DienstKarte, {
			dran: { zustand: 'keine', vertretung: g2 },
			heute: '2026-11-22'
		});
		const k = karte('Nächster Dienst');
		await expect.element(k).toBeVisible();
		expect(k.element().textContent).toContain('Vertretung:');
		expect(k.element().textContent).toContain('Abendmesse');
		await unmount();
		await render(DienstKarte, { dran: { zustand: 'keine' }, heute: '2026-11-22' });
		expect(document.querySelector('.dienstkarte')).toBeNull();
	});
});
