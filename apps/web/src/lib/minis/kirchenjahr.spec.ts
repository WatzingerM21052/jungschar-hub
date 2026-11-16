import { describe, expect, it } from 'vitest';
import {
	ausgabeTitel,
	leitendeZeit,
	ostersonntag,
	zeitAm,
	zeitDerWoche,
	zeitenDerWoche,
	zeitFarbe,
	zeitKurz,
	zeitName
} from './kirchenjahr';
import { tagPlus } from './dienstwochen';

/*
 * Rework P9c (Spez. §3): Zeiten des Kirchenjahrs je Woche und der
 * automatische Titel einer Plan-Ausgabe.
 */
const wochenAb = (beginn: string, n: number) =>
	Array.from({ length: n }, (_, i) => tagPlus(beginn, 7 * i));

describe('ostersonntag', () => {
	it.each([
		[2025, '2025-04-20'],
		[2026, '2026-04-05'],
		[2027, '2027-03-28'],
		[2028, '2028-04-16'],
		[2029, '2029-04-01'],
		[2030, '2030-04-21']
	])('%i → %s', (j, t) => expect(ostersonntag(j)).toBe(t));
});

describe('zeitAm', () => {
	it('Advent 2026 beginnt am 29.11.', () => {
		expect(zeitAm('2026-11-28')).toBe('jahreskreis');
		expect(zeitAm('2026-11-29')).toBe('advent');
		expect(zeitAm('2026-12-23')).toBe('advent');
		expect(zeitAm('2026-12-24')).toBe('weihnachten');
	});
	it('1. Adventsonntag liegt zwischen 27.11. und 3.12.', () => {
		expect(zeitAm('2027-11-27')).toBe('jahreskreis');
		expect(zeitAm('2027-11-28')).toBe('advent');
		expect(zeitAm('2028-12-02')).toBe('jahreskreis');
		expect(zeitAm('2028-12-03')).toBe('advent');
	});
	it('Taufe des Herrn 2027 (10.1.) ist noch Weihnachtszeit', () => {
		expect(zeitAm('2027-01-01')).toBe('weihnachten');
		expect(zeitAm('2027-01-10')).toBe('weihnachten');
		expect(zeitAm('2027-01-11')).toBe('jahreskreis');
	});
	it('6.1. an einem Sonntag (2030) → Taufe des Herrn am 13.1.', () => {
		expect(zeitAm('2030-01-13')).toBe('weihnachten');
		expect(zeitAm('2030-01-14')).toBe('jahreskreis');
	});
	it('Fastenzeit, Ostern, Pfingsten 2027', () => {
		expect(zeitAm('2027-02-09')).toBe('jahreskreis');
		expect(zeitAm('2027-02-10')).toBe('fastenzeit'); // Aschermittwoch
		expect(zeitAm('2027-03-27')).toBe('fastenzeit'); // Karsamstag
		expect(zeitAm('2027-03-28')).toBe('ostern');
		expect(zeitAm('2027-05-15')).toBe('ostern');
		expect(zeitAm('2027-05-16')).toBe('pfingsten');
		// Nur der Pfingstsonntag ist rot, ab Pfingstmontag gilt der Jahreskreis.
		expect(zeitAm('2027-05-17')).toBe('jahreskreis');
		expect(zeitAm('2027-05-23')).toBe('jahreskreis');
	});
	it('zeitDerWoche richtet sich nach dem Sonntag', () => {
		// Woche mit Aschermittwoch 2027: Der Sonntag (7.2.) ist noch Jahreskreis.
		expect(zeitDerWoche('2027-02-07')).toBe('jahreskreis');
		expect(zeitDerWoche('2027-02-14')).toBe('fastenzeit');
	});
});

describe('zeitenDerWoche', () => {
	it('Woche ab 20.12.2026: 4 Tage Advent, 3 Tage Weihnachtszeit', () =>
		expect(zeitenDerWoche('2026-12-20')).toEqual([
			{ zeit: 'advent', tage: 4 },
			{ zeit: 'weihnachten', tage: 3 }
		]));
	it('Woche ab 7.2.2027 mit Aschermittwoch: 3 Jahreskreis, 4 Fastenzeit', () =>
		expect(zeitenDerWoche('2027-02-07')).toEqual([
			{ zeit: 'jahreskreis', tage: 3 },
			{ zeit: 'fastenzeit', tage: 4 }
		]));
	it('Woche ab 10.1.2027 (Taufe des Herrn): 1 Weihnachtszeit, 6 Jahreskreis', () =>
		expect(zeitenDerWoche('2027-01-10')).toEqual([
			{ zeit: 'weihnachten', tage: 1 },
			{ zeit: 'jahreskreis', tage: 6 }
		]));
	it('Pfingstwoche ab 16.5.2027: 1 Tag Pfingsten, 6 Jahreskreis', () =>
		expect(zeitenDerWoche('2027-05-16')).toEqual([
			{ zeit: 'pfingsten', tage: 1 },
			{ zeit: 'jahreskreis', tage: 6 }
		]));
	it('reine Woche: eine Zeit mit 7 Tagen', () =>
		expect(zeitenDerWoche('2026-11-15')).toEqual([{ zeit: 'jahreskreis', tage: 7 }]));
});

describe('Namen und Farben', () => {
	it('Namen, Kurznamen und liturgische Farben', () => {
		expect(zeitName.weihnachten).toBe('Weihnachtszeit');
		expect(zeitName.jahreskreis).toBe('Zeit im Jahreskreis');
		expect(zeitKurz.ostern).toBe('Ostern');
		expect(zeitFarbe).toEqual({
			advent: 'violett',
			weihnachten: 'weiss',
			jahreskreis: 'gruen',
			fastenzeit: 'violett',
			ostern: 'weiss',
			pfingsten: 'rot'
		});
	});
});

describe('ausgabeTitel', () => {
	it('Plan ab 11.10.2026, 13 Wochen → „Advent & Weihnachten“, leitend Advent', () => {
		const w = wochenAb('2026-10-11', 13);
		expect(ausgabeTitel(w)).toBe('Advent & Weihnachten');
		expect(leitendeZeit(w)).toBe('advent');
	});
	it('Ausgabe A ab Ostersonntag 2026 → „Osterzeit“', () => {
		const w = wochenAb('2026-04-05', 13);
		expect(ausgabeTitel(w)).toBe('Osterzeit');
		expect(leitendeZeit(w)).toBe('ostern');
	});
	it('Ausgabe B ab 5.7.2026, 14 Wochen → „Zeit im Jahreskreis“', () => {
		const w = wochenAb('2026-07-05', 14);
		expect(ausgabeTitel(w)).toBe('Zeit im Jahreskreis');
		expect(leitendeZeit(w)).toBe('jahreskreis');
	});
	it('Entwurf ab 10.1.2027 → „Fastenzeit & Ostern“', () => {
		const w = wochenAb('2027-01-10', 13);
		expect(ausgabeTitel(w)).toBe('Fastenzeit & Ostern');
		expect(leitendeZeit(w)).toBe('fastenzeit');
	});
	it('nur Jahreskreis', () =>
		expect(ausgabeTitel(wochenAb('2026-07-05', 10))).toBe('Zeit im Jahreskreis'));
	it('Fastenzeit & Ostern 2027', () =>
		expect(ausgabeTitel(wochenAb('2027-02-14', 10))).toBe('Fastenzeit & Ostern'));
	it('eine einzelne Festwoche verdrängt den Jahreskreis nicht', () =>
		// 4× Jahreskreis, 1× Advent (29.11.)
		expect(ausgabeTitel(wochenAb('2026-11-01', 5))).toBe('Zeit im Jahreskreis'));
	it('Gleichstand und Reihenfolge: zeitlich, die frühere zuerst', () => {
		// 2× Advent (13.12., 20.12.), 2× Weihnachten (27.12., 3.1.).
		const w = wochenAb('2026-12-13', 4);
		expect(ausgabeTitel(w)).toBe('Advent & Weihnachten');
		expect(leitendeZeit(w)).toBe('advent');
		// Ab 7.2.2027: 1 Jahreskreis, 6 Fastenzeit, 6 Ostern → Fastenzeit zuerst.
		expect(ausgabeTitel(wochenAb('2027-02-07', 13))).toBe('Fastenzeit & Ostern');
	});
	it('ein Plan nur in der Osterzeit heißt „Osterzeit“', () =>
		expect(ausgabeTitel(wochenAb('2027-04-04', 4))).toBe('Osterzeit'));
	it('leer → „Zeit im Jahreskreis“', () => {
		expect(ausgabeTitel([])).toBe('Zeit im Jahreskreis');
		expect(leitendeZeit([])).toBe('jahreskreis');
	});
});
