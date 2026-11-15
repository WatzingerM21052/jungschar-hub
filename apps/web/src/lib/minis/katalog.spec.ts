import { describe, expect, it } from 'vitest';
import { tagPlus, type Ausgabe } from './dienstwochen';
import {
	ARCHIV_MONATE,
	GRUSS_MAX,
	archivGrenze,
	ausgabeAm,
	ausgabeTitelVon,
	katalog,
	wochenDerAusgabe
} from './katalog';

/*
 * Rework P9c (Spez. §4): Ausgaben des Minis-Plans, Archiv 12 Monate und
 * „Gehe zu“.
 */
const A: Ausgabe = { id: 'a', beginn: '2026-04-05', ende: '2026-07-04' };
const B: Ausgabe = { id: 'b', beginn: '2026-07-05', ende: '2026-10-10' };
const C: Ausgabe = { id: 'c', beginn: '2026-10-11', ende: '2027-01-09', gruss: 'Probe' };
const D: Ausgabe = { id: 'd', beginn: '2027-01-10', ende: '2027-04-10' };
const ausgaben = [C, A, B];

const wochenAb = (beginn: string, n: number) =>
	Array.from({ length: n }, (_, i) => ({ id: `w${i}`, beginn: tagPlus(beginn, 7 * i) }));

describe('Konstanten', () => {
	it('12 Monate Archiv, 140 Zeichen Gruß', () => {
		expect(ARCHIV_MONATE).toBe(12);
		expect(GRUSS_MAX).toBe(140);
	});
});

describe('archivGrenze', () => {
	it('gleicher Tag zwölf Monate früher', () => {
		expect(archivGrenze('2026-11-15')).toBe('2025-11-15');
		expect(archivGrenze('2027-01-20')).toBe('2026-01-20');
	});
	it('29.2. gibt es nicht: letzter Tag des Monats', () => {
		expect(archivGrenze('2028-02-29')).toBe('2027-02-28');
	});
});

describe('katalog', () => {
	it('heute in C: aktuell C, Archiv B, A (neueste zuerst), nichts künftig', () => {
		expect(katalog({ ausgaben, heute: '2026-11-15' })).toEqual({
			archiv: [B, A],
			aktuell: C,
			kuenftig: []
		});
	});
	it('am ersten und letzten Tag gehört C dazu', () => {
		expect(katalog({ ausgaben, heute: '2026-10-11' }).aktuell).toBe(C);
		expect(katalog({ ausgaben, heute: '2027-01-09' }).aktuell).toBe(C);
	});
	it('nach C ohne neuen Plan: aktuell null, Archiv C, B, A', () => {
		expect(katalog({ ausgaben, heute: '2027-01-20' })).toEqual({
			archiv: [C, B, A],
			aktuell: null,
			kuenftig: []
		});
	});
	it('künftige Ausgabe D: kuenftig [D]', () => {
		const k = katalog({ ausgaben: [...ausgaben, D], heute: '2026-11-15' });
		expect(k.aktuell).toBe(C);
		expect(k.kuenftig).toEqual([D]);
	});
	it('zwischen zwei Plänen: aktuell ist die nächste künftige, nicht zusätzlich künftig', () => {
		const E: Ausgabe = { id: 'e', beginn: '2027-05-02', ende: '2027-06-26' };
		const k = katalog({ ausgaben: [...ausgaben, E, D], heute: '2027-04-20' });
		expect(k.aktuell).toBe(E);
		expect(k.kuenftig).toEqual([]);
		expect(k.archiv[0]).toBe(D);
	});
	it('älter als 12 Monate fällt weg: A bei heute 10.7.2027', () => {
		expect(katalog({ ausgaben, heute: '2027-07-10' }).archiv).toEqual([C, B]);
	});
	it('ohne Ausgaben: alles leer', () => {
		expect(katalog({ ausgaben: [], heute: '2026-11-15' })).toEqual({
			archiv: [],
			aktuell: null,
			kuenftig: []
		});
	});
});

describe('ausgabeAm', () => {
	it('Treffer in C und im Archiv', () => {
		expect(ausgabeAm(ausgaben, '2026-12-24', '2026-11-15')).toEqual({ ausgabe: C });
		expect(ausgabeAm(ausgaben, '2026-04-05', '2026-11-15')).toEqual({ ausgabe: A });
	});
	it('noch kein Plan am 3.3.2027', () => {
		expect(ausgabeAm(ausgaben, '2027-03-03', '2026-11-15')).toEqual({
			ausgabe: null,
			grund: 'kein-plan'
		});
	});
	it('vor der 12-Monats-Grenze: zu alt', () => {
		expect(ausgabeAm(ausgaben, '2025-01-01', '2026-11-15')).toEqual({
			ausgabe: null,
			grund: 'zu-alt'
		});
	});
	it('ausgelaufene Ausgabe zählt nicht mehr, auch wenn der Tag drin liegt', () => {
		// Archivgrenze 10.7.2026: A endet am 4.7. und ist weg.
		expect(ausgabeAm(ausgaben, '2026-07-01', '2027-07-10')).toEqual({
			ausgabe: null,
			grund: 'zu-alt'
		});
		// 6.7.2026 liegt vor der Grenze, B endet aber danach und gilt noch.
		expect(ausgabeAm(ausgaben, '2026-07-06', '2027-07-10')).toEqual({ ausgabe: B });
	});
	it('Lücke ohne Plan nach der Grenze: kein Plan', () => {
		expect(ausgabeAm([A, C], '2026-08-01', '2026-11-15')).toEqual({
			ausgabe: null,
			grund: 'kein-plan'
		});
	});
});

describe('wochenDerAusgabe und ausgabeTitelVon', () => {
	it('Wochen, deren Beginn im Zeitraum liegt, geordnet', () => {
		const wochen = [...wochenAb('2026-10-04', 16)].reverse();
		const drin = wochenDerAusgabe(C, wochen);
		expect(drin).toHaveLength(13);
		expect(drin[0].beginn).toBe('2026-10-11');
		expect(drin.at(-1)!.beginn).toBe('2027-01-03');
	});
	it('ohne eigenen Titel der automatische, sonst der eigene', () => {
		const wochen = wochenAb('2026-10-11', 13);
		expect(ausgabeTitelVon(C, wochen)).toBe('Advent & Weihnachten');
		expect(ausgabeTitelVon({ ...C, titel: 'Minis im Advent' }, wochen)).toBe('Minis im Advent');
		expect(ausgabeTitelVon(A, wochenAb('2026-04-05', 13))).toBe('Osterzeit');
	});
});
