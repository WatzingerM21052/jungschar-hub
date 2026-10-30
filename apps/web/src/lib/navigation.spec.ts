import { describe, expect, it } from 'vitest';
import {
	eintragAktiv,
	fussNavigation,
	hauptNavigation,
	mehrNavigation,
	seitenNavigation,
	handyNavigation,
	istAktiv,
	ohneBasis,
	pcNavigation
} from './navigation';
import { rollen } from './demo/konten';

describe('Navigation', () => {
	it('hat am Handy genau fünf feste Punkte', () => {
		expect(handyNavigation.map((e) => e.label)).toEqual([
			'Start',
			'Kalender',
			'Aktionen',
			'Minis',
			'Mehr'
		]);
	});

	it('enthält keine einzelnen Termine oder Aktionen als Menüpunkt', () => {
		const alle = [
			...handyNavigation,
			...pcNavigation.flatMap((g) => g.eintraege),
			...fussNavigation
		];
		for (const eintrag of alle) {
			expect(eintrag.label).not.toMatch(/\d{4}|Lager|Sternsingen/);
		}
	});

	it('führt Hilfe & Kinderschutz immer mit', () => {
		expect(fussNavigation.some((e) => e.pfad === '/hilfe')).toBe(true);
	});

	it('markiert Start nur auf der Startseite', () => {
		expect(istAktiv('/', '/')).toBe(true);
		expect(istAktiv('/', '/kalender')).toBe(false);
	});

	it('markiert Bereiche auch auf Unterseiten', () => {
		expect(istAktiv('/aktionen', '/aktionen/lager-2027')).toBe(true);
		expect(istAktiv('/minis', '/minis-archiv')).toBe(false);
	});

	it('markiert Übersichten nur exakt', () => {
		expect(istAktiv('/leitung', '/leitung', true)).toBe(true);
		expect(istAktiv('/leitung', '/leitung/minis', true)).toBe(false);
		expect(istAktiv('/leitung/minis', '/leitung/minis')).toBe(true);
	});

	it('entfernt den Basispfad von GitHub Pages', () => {
		expect(ohneBasis('/jungschar-hub/kalender', '/jungschar-hub/')).toBe('/kalender');
		expect(ohneBasis('/jungschar-hub', '/jungschar-hub')).toBe('/');
		expect(ohneBasis('/minis', '')).toBe('/minis');
	});

	it('hat je Kontoart genau fünf Punkte in der unteren Leiste', () => {
		for (const rolle of rollen) expect(hauptNavigation(rolle)).toHaveLength(5);
		expect(hauptNavigation('eltern').map((e) => e.label)).toEqual([
			'Start',
			'Kalender',
			'Aktionen',
			'Minis',
			'Mehr'
		]);
		expect(hauptNavigation('jugend')).toEqual(hauptNavigation('eltern'));
		expect(hauptNavigation('leitung').map((e) => e.label)).toEqual([
			'Leitungsraum',
			'Kalender',
			'Aktionen',
			'Minis',
			'Mehr'
		]);
	});

	it('gibt der Leitung am PC nur einen zusätzlichen Punkt statt eigener Gruppe', () => {
		const leitung = seitenNavigation('leitung');
		const eltern = seitenNavigation('eltern');
		expect(leitung.map((g) => g.titel)).toEqual([undefined, 'Werkzeuge']);
		expect(eltern.map((g) => g.titel)).toEqual([undefined, 'Familie', 'Werkzeuge']);
		expect(leitung[0].eintraege.map((e) => e.label)).toEqual([
			'Leitungsraum',
			'Kalender',
			'Aktionen & Anmeldungen',
			'Minis'
		]);
	});

	it('führt unter „Mehr“ nur, was nicht schon in der Leiste steht', () => {
		for (const rolle of rollen) {
			const leiste = hauptNavigation(rolle).map((e) => e.pfad);
			expect(mehrNavigation(rolle).some((e) => leiste.includes(e.pfad))).toBe(false);
			expect(mehrNavigation(rolle).some((e) => e.pfad === '/hilfe')).toBe(true);
		}
		expect(
			mehrNavigation('eltern')
				.map((e) => e.label)
				.slice(0, 3)
		).toEqual(['Meine Kinder', 'Infos', 'Abenteuer-Pass']);
		expect(mehrNavigation('jugend').some((e) => e.label === 'Infos')).toBe(false);
	});

	it('führt Eltern zu „Meine Kinder“, Jugendliche und Mitglieder zu „Meine Daten“ (Paket 4)', () => {
		const kinder = mehrNavigation('eltern').find((e) => e.label === 'Meine Kinder');
		expect(kinder?.pfad).toBe('/mehr/kinder');
		expect(mehrNavigation('jugend')[0]).toMatchObject({
			label: 'Meine Daten',
			pfad: '/mehr/kinder'
		});
		expect(mehrNavigation('eltern').some((e) => e.label === 'Meine Daten')).toBe(false);
		expect(mehrNavigation('jugend').some((e) => e.label === 'Meine Kinder')).toBe(false);
		expect(mehrNavigation('leitung').some((e) => e.pfad === '/mehr/kinder')).toBe(false);

		// Am PC: je eine kleine Gruppe, die untere Leiste bleibt bei fünf Punkten.
		expect(seitenNavigation('eltern')[1].eintraege[0].label).toBe('Meine Kinder');
		expect(seitenNavigation('jugend').map((g) => g.titel)).toEqual([undefined, 'Ich', 'Werkzeuge']);
		expect(seitenNavigation('jugend')[1].eintraege.map((e) => e.label)).toEqual(['Meine Daten']);
		expect(
			seitenNavigation('leitung')
				.flatMap((g) => g.eintraege)
				.some((e) => e.pfad === '/mehr/kinder')
		).toBe(false);
	});

	it('GL zugleich Elternteil: Familie-Gruppe am PC, Familien-Kacheln unter „Mehr“, untere Leiste 5', () => {
		const pc = seitenNavigation('leitung', true);
		expect(pc.map((g) => g.titel)).toEqual([undefined, 'Familie', 'Werkzeuge']);
		expect(pc[0].eintraege.map((e) => e.label)).toEqual([
			'Leitungsraum',
			'Kalender',
			'Aktionen & Anmeldungen',
			'Minis'
		]);
		expect(pc[1].eintraege.map((e) => e.label)).toEqual([
			'Meine Kinder',
			'Infos',
			'Abenteuer-Pass'
		]);
		expect(
			mehrNavigation('leitung', true)
				.map((e) => e.label)
				.slice(0, 3)
		).toEqual(['Meine Kinder', 'Infos', 'Abenteuer-Pass']);
		expect(mehrNavigation('leitung', true).slice(3)).toEqual(mehrNavigation('leitung'));
		expect(hauptNavigation('leitung')).toHaveLength(5);
		// Ohne Eltern-Konto (Standard) unverändert, bei Eltern und Jugend wirkungslos.
		expect(seitenNavigation('leitung', false)).toEqual(seitenNavigation('leitung'));
		expect(seitenNavigation('eltern', true)).toEqual(seitenNavigation('eltern'));
		expect(mehrNavigation('jugend', true)).toEqual(mehrNavigation('jugend'));
	});

	it('hält den Leitungsraum auf allen Leitungsseiten aktiv', () => {
		const raum = hauptNavigation('leitung')[0];
		expect(eintragAktiv(raum, '/leitung')).toBe(true);
		expect(eintragAktiv(raum, '/leitung/gruppe/k-lena')).toBe(true);
		expect(eintragAktiv(raum, '/kalender')).toBe(false);
	});

	it('enthält auch je Rolle keine einzelnen Termine oder Aktionen', () => {
		for (const rolle of rollen) {
			const alle = [
				...hauptNavigation(rolle),
				...seitenNavigation(rolle).flatMap((g) => g.eintraege),
				...mehrNavigation(rolle)
			];
			for (const e of alle) expect(e.label).not.toMatch(/\d{4}|Lager|Sternsingen/);
		}
	});
});
