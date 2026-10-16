import { describe, expect, it } from 'vitest';
import {
	eintragAktiv,
	fussNavigation,
	hauptNavigation,
	mehrNavigation,
	seitenNavigation,
	handyNavigation,
	istAktiv,
	leitungNavigation,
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

	it('hat je Kontoart genau fünf Punkte in der unteren Leiste', () => {
		for (const rolle of rollen) expect(hauptNavigation(rolle)).toHaveLength(5);
		expect(hauptNavigation('eltern').map((e) => e.label)).toEqual([
			'Start',
			'Kalender',
			'Aktionen',
			'Minis',
			'Mehr'
		]);
		expect(hauptNavigation('jugend').map((e) => e.label)).toEqual(
			hauptNavigation('eltern').map((e) => e.label)
		);
		expect(hauptNavigation('leitung').map((e) => e.label)).toEqual([
			'Übersicht',
			'Gruppe',
			'Planen',
			'Minis',
			'Mehr'
		]);
	});

	it('zeigt der Leitung am PC ihre fünf Bereiche, dann die Werkzeuge', () => {
		const [haupt, werkzeuge] = seitenNavigation('leitung');
		expect(haupt.eintraege.map((e) => e.label)).toEqual([
			'Übersicht',
			'Gruppe',
			'Planen',
			'Minis',
			'Aktionen'
		]);
		expect(werkzeuge.titel).toBe('Werkzeuge');
		expect(seitenNavigation('eltern')[0].eintraege.map((e) => e.id)).toEqual([
			'start',
			'kalender',
			'aktionen',
			'minis'
		]);
	});

	it('führt unter „Mehr“ nur, was nicht schon in der Leiste steht', () => {
		for (const rolle of rollen) {
			const leiste = hauptNavigation(rolle).map((e) => e.pfad);
			const mehr = mehrNavigation(rolle);
			expect(mehr.some((e) => leiste.includes(e.pfad))).toBe(false);
			expect(mehr.some((e) => e.pfad === '/hilfe')).toBe(true);
		}
		expect(mehrNavigation('leitung').map((e) => e.pfad)).toContain('/leitung/aktionen');
	});

	it('markiert Bereiche auch auf zugehörigen Seiten', () => {
		const gruppe = hauptNavigation('leitung').find((e) => e.label === 'Gruppe')!;
		expect(eintragAktiv(gruppe, '/leitung/gruppen')).toBe(true);
		expect(eintragAktiv(gruppe, '/leitung/abzeichen')).toBe(true);
		expect(eintragAktiv(gruppe, '/leitung/termine')).toBe(false);
		const uebersicht = hauptNavigation('leitung')[0];
		expect(eintragAktiv(uebersicht, '/leitung')).toBe(true);
		expect(eintragAktiv(uebersicht, '/leitung/minis')).toBe(false);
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
