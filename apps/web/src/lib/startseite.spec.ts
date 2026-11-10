import { describe, expect, it } from 'vitest';
import { hauptNavigation, menueNavigation } from './navigation';
import { aufgabenKurz, erlebnisKarten } from './startseite';

describe('aufgabenKurz (Rework P6, Spez. §2 Nr. 3)', () => {
	it('ohne Aufgaben leer', () => {
		expect(aufgabenKurz([])).toBe('');
	});

	it('„dringend“ steht nur, wenn etwas dringend ist', () => {
		expect(aufgabenKurz([{}])).toBe('1 offen');
		expect(aufgabenKurz([{}, {}, {}])).toBe('3 offen');
		expect(aufgabenKurz([{ dringend: false }])).toBe('1 offen');
	});

	it('zählt Dringendes zusätzlich', () => {
		expect(aufgabenKurz([{ dringend: true }, {}, {}])).toBe('3 offen · 1 dringend');
		expect(aufgabenKurz([{ dringend: true }, { dringend: true }])).toBe('2 offen · 2 dringend');
	});
});

describe('erlebnisKarten (Rework P6, Spez. §2 Nr. 5)', () => {
	const ids = (...a: Parameters<typeof erlebnisKarten>) => erlebnisKarten(...a).map((k) => k.id);

	it('Eltern: Aktivitäten, Galerie, Abenteuer-Pass, Spielesammlung', () => {
		expect(ids('eltern', true)).toEqual(['aktivitaeten', 'galerie', 'pass', 'spiele']);
		expect(ids('eltern', false)).toEqual(['aktivitaeten', 'galerie', 'pass', 'spiele']);
	});

	it('Jugend und Mitglied: Minis nur mit Minis-Bezug, kein Abenteuer-Pass', () => {
		expect(ids('jugend', true)).toEqual(['minis', 'aktivitaeten', 'galerie', 'spiele']);
		expect(ids('jugend', false)).toEqual(['aktivitaeten', 'galerie', 'spiele']);
	});

	it('die Leitung bekommt keine Karten', () => {
		expect(ids('leitung', true)).toEqual([]);
	});

	it('Pfade, Namen und Icons sind dieselben wie in der Navigation', () => {
		const navigation = [
			...hauptNavigation('eltern'),
			...menueNavigation('eltern', false, []).flatMap((k) => k.eintraege),
			{ id: 'minis', label: 'Minis', pfad: '/minis', icon: 'minis' }
		];
		for (const karte of [...erlebnisKarten('eltern', true), ...erlebnisKarten('jugend', true)]) {
			const punkt = navigation.find((n) => n.pfad === karte.pfad);
			expect(punkt, karte.pfad).toBeDefined();
			expect(karte.label).toBe(punkt!.label);
			expect(karte.icon).toBe(punkt!.icon);
		}
	});

	it('kein Icon doppelt je Rolle', () => {
		for (const liste of [erlebnisKarten('eltern', true), erlebnisKarten('jugend', true)]) {
			const icons = liste.map((k) => k.icon);
			expect(new Set(icons).size).toBe(icons.length);
		}
	});
});
