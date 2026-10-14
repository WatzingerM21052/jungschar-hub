import { describe, expect, it } from 'vitest';
import {
	fussNavigation,
	handyNavigation,
	istAktiv,
	leitungNavigation,
	ohneBasis,
	pcNavigation
} from './navigation';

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
			...leitungNavigation,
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
});
