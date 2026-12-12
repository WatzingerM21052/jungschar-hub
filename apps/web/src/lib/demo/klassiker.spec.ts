import { beforeEach, describe, expect, it } from 'vitest';
import { EIGENER_ORT, klassikerKurz, klassikerOrte, klassikerText, ordneOrte } from './orte';
import { demo, demoZuruecksetzen, spielSpeichern, type SpielDaten } from './zustand.svelte';

/* Klassiker je Ort (12.12.): jede Leitung für jeden Ort, Herkunft am Spiel. */
describe('Orte und Klassiker-Texte', () => {
	it('Wort vor „Klassiker“ steht fest, unbekannt nur „Klassiker“', () => {
		expect(klassikerText('hofkirchen')).toBe('Hofkirchner Klassiker');
		expect(klassikerText('kallham')).toBe('Kallhamer Klassiker');
		expect(klassikerText('gibts-nicht')).toBe('Klassiker');
	});
	it('eigener Ort zuerst, Unbekanntes fällt weg, alter Wert true = eigener Ort', () => {
		expect(ordneOrte(['linz', 'gibts-nicht', EIGENER_ORT])).toEqual([EIGENER_ORT, 'linz']);
		expect(klassikerOrte(true)).toEqual([EIGENER_ORT]);
		expect(klassikerOrte(undefined)).toEqual([]);
		expect(klassikerOrte([{ ort: 'linz' }, { ort: 'hofkirchen' }])).toEqual(['hofkirchen', 'linz']);
	});
	it('Band auf der Karte: erster Ort ausgeschrieben, weitere als Zahl', () => {
		expect(klassikerKurz([])).toBe('');
		expect(klassikerKurz(['linz'])).toBe('Linzer Klassiker');
		expect(klassikerKurz(['hofkirchen', 'linz', 'wels'])).toBe('Hofkirchner Klassiker +2');
	});
});

describe('Spiel speichern mit Klassikern', () => {
	const daten = (orte: string[]): SpielDaten => ({
		titel: 'Testspiel',
		kurz: '',
		ablauf: 'So geht es.',
		alterVon: 6,
		alterBis: 12,
		dauer: 10,
		ort: 'drinnen',
		gruppe: '',
		material: [],
		klassikerOrte: orte
	});
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-markus';
	});

	it('neu: Orte geordnet, mit wer und wann', () => {
		const id = spielSpeichern(daten(['linz', 'hofkirchen']))!;
		const k = demo.spiele.find((s) => s.id === id)!.klassiker!;
		expect(k.map((e) => e.ort)).toEqual(['hofkirchen', 'linz']);
		expect(k.every((e) => e.von === 'p-markus' && /^\d{4}-\d{2}-\d{2}$/.test(e.am!))).toBe(true);
	});
	it('ändern: bestehende behalten ihre Herkunft, entfernte fallen weg, leer = kein Klassiker', () => {
		const spiel = demo.spiele.find((s) => klassikerOrte(s.klassiker).length)!;
		demo.ichId = 'p-katrin';
		const {
			id,
			regeln: _r,
			klassiker: _k,
			...rest
		} = structuredClone(JSON.parse(JSON.stringify(spiel))) as typeof spiel;
		void _r;
		void _k;
		spielSpeichern({ ...rest, klassikerOrte: ['hofkirchen', 'linz'] }, id);
		expect(spiel.klassiker).toEqual([
			{ ort: 'hofkirchen' },
			expect.objectContaining({ ort: 'linz', von: 'p-katrin' })
		]);
		spielSpeichern({ ...rest, klassikerOrte: [] }, id);
		expect(spiel.klassiker).toBeUndefined();
	});
	it('Familien dürfen nichts kennzeichnen', () => {
		demo.rolle = 'eltern';
		expect(spielSpeichern(daten(['linz']))).toBeNull();
	});
});
