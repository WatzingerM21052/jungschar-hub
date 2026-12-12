import { describe, expect, it } from 'vitest';
import {
	jahresFenster,
	filtern,
	filterMoeglich,
	istGefiltert,
	OHNE_FILTER,
	blattMit,
	erstesBlatt,
	jahrText,
	jungscharjahr,
	neuAb,
	passBlaetter,
	passJahre,
	stempelDatum,
	suchEintraege,
	type PassAbzeichen
} from './blaetter';

/** n Abzeichen, gleichmäßig über die Jahre ab September 2020 verteilt. */
function viele(n: number): PassAbzeichen[] {
	const start = Date.UTC(2020, 8, 1);
	const spanne = Date.UTC(2026, 11, 1) - start;
	return Array.from({ length: n }, (_, i) => {
		const datum = new Date(start + Math.floor((spanne * i) / Math.max(1, n))).toISOString();
		return { id: `a-${i}`, titel: `Abzeichen ${i}`, datum: datum.slice(0, 10), wofuer: 'x' };
	});
}

const HEUTE = '2026-12-12';

describe('Abenteuer-Pass in Blättern', () => {
	it('Jungscharjahr beginnt im September', () => {
		expect(jungscharjahr('2026-08-31')).toBe(2025);
		expect(jungscharjahr('2026-09-01')).toBe(2026);
		expect(jahrText(2025)).toBe('2025/26');
		expect(jahrText(2099)).toBe('2099/00');
		expect(stempelDatum('2026-03-07')).toBe('07 MÄR 2026');
	});

	it('ohne Abzeichen: ein leeres Blatt des aktuellen Jahres mit freiem Platz', () => {
		expect(passBlaetter([], 6, HEUTE)).toEqual([
			{ jahr: 2026, nr: 0, imJahr: 1, abzeichen: [], frei: true }
		]);
	});

	it('ältestes zuerst, je Jahr eigene Blätter, freier Platz nur am Ende', () => {
		const liste: PassAbzeichen[] = [
			{ id: 'r', titel: 'Rallye', datum: '2026-09-26', wofuer: '' },
			{ id: 's', titel: 'Sternsingen', datum: '2026-01-05', wofuer: '' },
			{ id: 'l', titel: 'Lager', datum: '2026-07-18', wofuer: '' }
		];
		const b = passBlaetter(liste, 6, HEUTE);
		expect(b.map((x) => [x.jahr, x.abzeichen.map((a) => a.id), x.frei])).toEqual([
			[2025, ['s', 'l'], false],
			[2026, ['r'], true]
		]);
	});

	it('liegt das aktuelle Jahr danach, folgt ein leeres Blatt für dieses Jahr', () => {
		const b = passBlaetter([{ id: 's', titel: 'S', datum: '2024-01-05', wofuer: '' }], 6, HEUTE);
		expect(b.map((x) => [x.jahr, x.abzeichen.length, x.frei])).toEqual([
			[2023, 1, false],
			[2026, 0, true]
		]);
	});

	it('volles letztes Blatt: kein freier Platz, kein leeres Extrablatt', () => {
		const liste = Array.from({ length: 6 }, (_, i) => ({
			id: `x${i}`,
			titel: `X${i}`,
			datum: `2026-10-0${i + 1}`,
			wofuer: ''
		}));
		const b = passBlaetter(liste, 6, HEUTE);
		expect(b).toHaveLength(1);
		expect(b[0].frei).toBe(false);
	});

	for (const n of [1, 5, 10, 50, 100, 5000, 100_000]) {
		it(`${n} Abzeichen: jedes genau einmal, kein Blatt zu voll, Jahre aufsteigend`, () => {
			const liste = viele(n);
			const b = passBlaetter(liste, 6, HEUTE);
			const ids = b.flatMap((x) => x.abzeichen.map((a) => a.id));
			expect(ids).toHaveLength(n);
			expect(new Set(ids).size).toBe(n);
			expect(b.every((x) => x.abzeichen.length <= 6)).toBe(true);
			expect(b.filter((x) => x.frei).length).toBeLessThanOrEqual(1);
			const jahre = passJahre(b);
			expect(jahre).toEqual([...jahre].sort((x, y) => x - y));
			for (const x of b) expect(x.nr).toBeLessThan(x.imJahr);
			// Suche und Sprung finden auch das letzte Abzeichen.
			const letztes = liste[n - 1];
			expect(b[blattMit(b, letztes.id)].abzeichen.some((a) => a.id === letztes.id)).toBe(true);
			expect(b[erstesBlatt(b, jahre[0])].nr).toBe(0);
		});
	}

	it('Suche: neueste zuerst, nach Jungscharjahr gruppiert, ohne Trennzeichen', () => {
		const e = suchEintraege([
			{ id: 'a', titel: 'Stern­singen', datum: '2026-01-05', wofuer: '' },
			{ id: 'b', titel: 'Rallye', datum: '2026-09-26', wofuer: '' }
		]);
		expect(e.map((x) => x.id)).toEqual(['b', 'a']);
		expect(e[1]).toEqual({
			id: 'a',
			wert: 'Sternsingen · 5. Jänner 2026',
			gruppe: 'Jungscharjahr 2025/26'
		});
	});

	it('neu sind die letzten 30 Tage', () => {
		expect(neuAb(new Date('2026-12-12T12:00'))).toBe('2026-11-12');
	});

	describe('Filter', () => {
		const liste = [
			{ id: 'h', titel: 'Rallye', datum: '2025-10-04', wofuer: '' },
			{ id: 'w', titel: 'Sternsingen', datum: '2026-01-05', wofuer: '' },
			{ id: 's', titel: 'Lager', datum: '2026-07-18', wofuer: '' },
			{ id: 'h2', titel: 'Martinsfest', datum: '2026-11-11', wofuer: '' }
		];
		it('Jahr, Jahreszeit und Monat greifen zusammen', () => {
			expect(filtern(liste, { ...OHNE_FILTER, jahr: 2025 }).map((a) => a.id)).toEqual([
				'h',
				'w',
				's'
			]);
			expect(filtern(liste, { ...OHNE_FILTER, zeit: 'herbst' }).map((a) => a.id)).toEqual([
				'h',
				'h2'
			]);
			expect(filtern(liste, { jahr: 2026, zeit: 'herbst', monat: 10 }).map((a) => a.id)).toEqual([
				'h2'
			]);
			expect(istGefiltert(OHNE_FILTER)).toBe(false);
		});
		it('sperrt Wahlmöglichkeiten, die nichts ergeben', () => {
			const m = filterMoeglich(liste, { ...OHNE_FILTER, zeit: 'herbst' });
			expect(m.jahre).toEqual([2026, 2025]);
			expect([...m.monate].sort((a, b) => a - b)).toEqual([9, 10]);
			// Die Jahreszeit selbst bleibt frei wählbar (ihr eigener Filter zählt nicht).
			expect(m.zeiten.size).toBe(3);
		});
		it('gefiltert ohne freien Platz und ohne leeres Blatt', () => {
			const b = passBlaetter(filtern(liste, { ...OHNE_FILTER, jahr: 2025 }), 6, '2026-12-12', {
				frei: false
			});
			expect(b).toHaveLength(1);
			expect(b[0].frei).toBe(false);
		});
	});
});

describe('jahresFenster (100 Jahre)', () => {
	const jahre = Array.from({ length: 100 }, (_, i) => 2000 + i);
	it('zeigt höchstens n Jahre rund um das offene, am Rand bündig', () => {
		expect(jahresFenster(jahre, 2050, 5)).toEqual([2048, 2049, 2050, 2051, 2052]);
		expect(jahresFenster(jahre, 2000, 5)).toEqual([2000, 2001, 2002, 2003, 2004]);
		expect(jahresFenster(jahre, 2099, 5)).toEqual([2095, 2096, 2097, 2098, 2099]);
		expect(jahresFenster([2024, 2025], 2024, 5)).toEqual([2024, 2025]);
	});
});
