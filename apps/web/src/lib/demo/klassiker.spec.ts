import { beforeEach, describe, expect, it } from 'vitest';
import {
	EIGENER_ORT,
	alleOrte,
	klassikerKurz,
	klassikerOrte,
	klassikerText,
	ortAus,
	wortSauber
} from './orte';
import { demo, demoZuruecksetzen, spielSpeichern, type SpielDaten } from './zustand.svelte';

/* Klassiker je Ort (12.12.): jeder Ort frei, jede Leitung, Herkunft am Spiel. */
describe('Orte und Klassiker-Texte', () => {
	it('freie Eingabe wird aufgeräumt, bekannte Orte behalten ihren Schlüssel', () => {
		expect(wortSauber('  st.  georgener Klassiker ')).toBe('St. Georgener');
		expect(ortAus('kallhamer')).toEqual({ ort: 'kallham', wort: 'Kallhamer' });
		expect(ortAus('Gramastettner')).toEqual({ ort: 'gramastettner', wort: 'Gramastettner' });
		expect(ortAus('Öpfinger')?.ort).toBe('oepfinger');
		expect(ortAus('   ')).toBeUndefined();
		expect(ortAus('!!!')).toBeUndefined();
		expect(wortSauber('x'.repeat(50))).toHaveLength(30);
	});
	it('eigener Ort zuerst, bekannte in Listenfolge, freie A bis Z; alter Wert true = eigener Ort', () => {
		expect(klassikerOrte(true)).toEqual([{ ort: EIGENER_ORT, wort: 'Hofkirchner' }]);
		expect(klassikerOrte(undefined)).toEqual([]);
		expect(
			klassikerOrte([
				{ ort: 'zell', wort: 'Zeller' },
				{ ort: 'linz' },
				{ ort: 'buch', wort: 'Bucher' },
				{ ort: 'hofkirchen' },
				{ ort: 'unbekannt-ohne-wort' }
			]).map((o) => o.wort)
		).toEqual(['Hofkirchner', 'Linzer', 'Bucher', 'Zeller']);
	});
	it('Band auf der Karte: erster Ort ausgeschrieben, weitere als Zahl', () => {
		const o = (wort: string) => ortAus(wort)!;
		expect(klassikerKurz([])).toBe('');
		expect(klassikerText(o('Linzer'))).toBe('Linzer Klassiker');
		expect(klassikerKurz([o('Hofkirchner'), o('Linzer'), o('Zeller')])).toBe(
			'Hofkirchner Klassiker +2'
		);
	});
	it('alle Orte: Vorschläge plus alles, was an Spielen steht, ohne Doppelte', () => {
		const orte = alleOrte([{ klassiker: [{ ort: 'zell', wort: 'Zeller' }, { ort: 'linz' }] }]);
		expect(orte.filter((o) => o.ort === 'linz')).toHaveLength(1);
		expect(orte.some((o) => o.wort === 'Zeller')).toBe(true);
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
		klassikerOrte: orte.map((w) => ({ ort: '', wort: w }))
	});
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-markus';
	});

	it('neu: freie und bekannte Orte geordnet, mit wer und wann', () => {
		const id = spielSpeichern(daten(['St. Georgener', 'Hofkirchner', 'hofkirchner']))!;
		const k = demo.spiele.find((s) => s.id === id)!.klassiker!;
		expect(k.map((e) => e.wort)).toEqual(['Hofkirchner', 'St. Georgener']);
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
		} = JSON.parse(JSON.stringify(spiel)) as typeof spiel;
		void _r;
		void _k;
		spielSpeichern(
			{ ...rest, klassikerOrte: daten(['Hofkirchner', 'Kallhamer']).klassikerOrte },
			id
		);
		expect(spiel.klassiker).toEqual([
			{ ort: 'hofkirchen' },
			expect.objectContaining({ ort: 'kallham', wort: 'Kallhamer', von: 'p-katrin' })
		]);
		spielSpeichern({ ...rest, klassikerOrte: [] }, id);
		expect(spiel.klassiker).toBeUndefined();
	});
	it('Familien dürfen nichts kennzeichnen', () => {
		demo.rolle = 'eltern';
		expect(spielSpeichern(daten(['Linzer']))).toBeNull();
	});
});
