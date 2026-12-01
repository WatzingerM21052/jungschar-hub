import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import '#lib/design/tokens.css';
import type { PlanGottesdienst } from '#lib/demo/minis.ts';
import type { Dienstwoche } from '#lib/minis/dienstwochen.ts';
import type { Dran } from '#lib/minis/dran.ts';
import { icons, type IconName } from '#lib/icons.ts';
import DienstKarte from './DienstKarte.svelte';

/** Trägt die Überzeile genau dieses Icon? (Vergleich über den ersten Pfad.) */
const hatIcon = (el: Element, name: IconName) => {
	const erster = icons[name].find((t) => typeof t === 'string');
	return [...el.querySelectorAll('.ueber svg path')].some((p) => p.getAttribute('d') === erster);
};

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
/** D3: Die Bühne ist über ihren Titel benannt; die Dienst-Karte steckt in `.dienstkarte`. */
const buehne = () => document.querySelector<HTMLElement>('.dienstkarte section')!;
const hervor = () => buehne().classList.contains('hervor');

describe('DienstKarte', () => {
	it('davor: ruhig, Überzeile, Zeitraum als Titel, Abstand in Worten, erster Gottesdienst, Leuchter', async () => {
		const dran: Dran = {
			zustand: 'davor',
			woche,
			minis: ['k-jonas'],
			tageBis: 6,
			erster: g1
		};
		await render(DienstKarte, { dran, namen: ['Jonas'], heute: '2026-11-16' });
		const k = karte('22.–28. November');
		await expect.element(k).toBeVisible();
		expect(hervor()).toBe(false);
		expect(k.element().querySelector('.ueber')!.textContent).toBe('Nächste Dienstwoche von Jonas');
		expect(k.element().textContent).toContain('in 6 Tagen');
		expect(k.element().textContent).toContain('9:30');
		// Bild zeigt die Lage (markierte Woche), Icon + Wort sagen dasselbe.
		expect(k.element().querySelector('img')!.getAttribute('src')).toContain('kalender-dran.svg');
		expect(hatIcon(k.element(), 'calendar-clock')).toBe(true);
	});

	it('läuft: hervorgehoben, nächster Gottesdienst als Titel, weitere darunter', async () => {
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
		const k = karte('heute 9:30');
		await expect.element(k).toBeVisible();
		expect(hervor()).toBe(true);
		expect(k.element().querySelector('.ueber')!.textContent).toBe('Diese Woche ist Jonas dran');
		expect(k.element().querySelector('img')!.getAttribute('src')).toContain('kalender-dran.svg');
		expect(hatIcon(k.element(), 'star')).toBe(true);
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
		await expect.element(karte('morgen 9:30')).toBeVisible();
		expect(buehne().querySelector('.ueber')!.textContent).toBe('Diese Woche bist du dran');
		await unmount();
		const alle: Dran = {
			zustand: 'laeuft',
			woche: { ...woche, minis: [], alle: true },
			minis: [],
			naechster: g1,
			weitere: []
		};
		await render(DienstKarte, { dran: alle, namen: [], heute: '2026-11-22' });
		await expect.element(karte('heute 9:30')).toBeVisible();
		expect(buehne().querySelector('.ueber')!.textContent).toBe(
			'Diese Woche sind alle Minis gebeten'
		);
	});

	it('geschafft: Dank, die nächste Woche klein, Kirche klein', async () => {
		const dran: Dran = {
			zustand: 'geschafft',
			woche,
			minis: ['k-jonas'],
			danach: { ...woche, id: 'w9', beginn: '2026-12-13' }
		};
		await render(DienstKarte, { dran, namen: ['Jonas'], heute: '2026-11-27' });
		const k = karte('Für diese Woche geschafft. Danke!');
		await expect.element(k).toBeVisible();
		expect(hervor()).toBe(false);
		expect(k.element().querySelector('.ueber')!.textContent).toBe('Geschafft');
		expect(k.element().textContent).toContain('Nächste Dienstwoche: 13.–19. Dezember');
		const bild = k.element().querySelector('img')!;
		expect(bild.getAttribute('src')).toContain('kalender-erledigt.svg');
		expect(hatIcon(k.element(), 'circle-check')).toBe(true);
		expect(bild.classList.contains('klein')).toBe(true);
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

	it('„Mit wem“: Namensmarken der übrigen Minis; ohne Namen keine Zeile; Knöpfe in der Knopfzeile', async () => {
		const dran: Dran = {
			zustand: 'davor',
			woche,
			minis: ['k-jonas'],
			tageBis: 6,
			erster: g1
		};
		const knopf = createRawSnippet(() => ({
			render: () => '<button type="button">In meinen Kalender</button>'
		}));
		const { unmount } = await render(DienstKarte, {
			dran,
			namen: ['Jonas'],
			mitWem: ['Hannah', 'Laura W.'],
			heute: '2026-11-16',
			aktionen: knopf
		});
		const k = karte('22.–28. November');
		expect(k.element().textContent).toContain('Mit dabei');
		expect([...k.element().querySelectorAll('.marken li')].map((li) => li.textContent)).toEqual(
			expect.arrayContaining([
				expect.stringContaining('Hannah'),
				expect.stringContaining('Laura W.')
			])
		);
		expect(k.element().querySelector('img.namensmarke, .marken img')).toBeNull();
		await expect.element(k.getByRole('button', { name: 'In meinen Kalender' })).toBeVisible();
		await unmount();
		await render(DienstKarte, { dran, namen: ['Jonas'], heute: '2026-11-16' });
		expect(document.body.textContent).not.toContain('Mit dabei');
	});

	// P9f2b §0b.3: kompakt auf /minis – kleinerer Titel und Bild, Platz für „Vor dem Dienst“.
	it('kompakt: kleiner Titel und Bild, `zusatz` und `weitere` unter den Gottesdiensten', async () => {
		const dran: Dran = { zustand: 'davor', woche, minis: ['k-jonas'], tageBis: 2, erster: g1 };
		const kind = (text: string) =>
			createRawSnippet(() => ({ render: () => `<p class="probe-teil">${text}</p>` }));
		await render(DienstKarte, {
			dran,
			namen: ['Jonas'],
			heute: '2026-11-20',
			kompakt: true,
			children: kind('Gottesdienste'),
			zusatz: kind('Vor dem Dienst'),
			weitere: kind('Weitere Kinder (1)')
		});
		const k = karte('22.–28. November');
		await expect.element(k).toBeVisible();
		const teile = [...k.element().querySelectorAll('.probe-teil')].map((p) => p.textContent);
		expect(teile).toEqual(['Gottesdienste', 'Vor dem Dienst', 'Weitere Kinder (1)']);
		const titel = k.element().querySelector('.titel')!;
		expect(parseFloat(getComputedStyle(titel).fontSize)).toBeLessThanOrEqual(22);
		expect(k.element().querySelector('img')!.getBoundingClientRect().width).toBeLessThanOrEqual(48);
	});

	it('ohne kompakt bleibt die Bühne wie auf der Startseite (Titel 26 px, Bild 96 px)', async () => {
		const dran: Dran = { zustand: 'davor', woche, minis: ['k-jonas'], tageBis: 2, erster: g1 };
		await render(DienstKarte, { dran, namen: ['Jonas'], heute: '2026-11-20' });
		const k = karte('22.–28. November');
		expect(parseFloat(getComputedStyle(k.element().querySelector('.titel')!).fontSize)).toBe(26);
		expect(k.element().querySelector('img')!.getBoundingClientRect().width).toBe(96);
	});
});
