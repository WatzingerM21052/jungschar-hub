import { describe, expect, it } from 'vitest';
import {
	bandText,
	teamFarbe,
	teamJetzt,
	teamUebersicht,
	wochenband,
	type BandWoche
} from './wochenband';

/*
 * Wochenband der Mini-Karten (P9f2c Teil B): die letzten 8 Dienstwochen bis
 * einschließlich der laufenden, älteste zuerst. Dienst = Teamfarbe,
 * Abwesenheit = rosa, sonst leer.
 */
const heute = '2026-11-22'; // Sonntag: die laufende Woche beginnt heute
const woche = (beginn: string, minis: string[], extra: Partial<{ dienen: string[] }> = {}) => ({
	id: `w-${beginn}`,
	beginn,
	minis,
	veroeffentlicht: true,
	...extra
});

describe('Wochenband', () => {
	it('acht Wochen, älteste zuerst, die laufende zuletzt', () => {
		const band = wochenband({ miniId: 'k-elias', heute, wochen: [], zeitraeume: [] });
		expect(band.map((b) => b.beginn)).toEqual([
			'2026-10-04',
			'2026-10-11',
			'2026-10-18',
			'2026-10-25',
			'2026-11-01',
			'2026-11-08',
			'2026-11-15',
			'2026-11-22'
		]);
		expect(band.every((b) => b.art === 'frei')).toBe(true);
	});

	it('mitten in der Woche zählt die laufende Woche (ab ihrem Sonntag)', () => {
		const band = wochenband({ miniId: 'k-elias', heute: '2026-11-25', wochen: [], zeitraeume: [] });
		expect(band.at(-1)?.beginn).toBe('2026-11-22');
	});

	it('eingeteilte Wochen sind Dienst, andere Minis zählen nicht', () => {
		const band = wochenband({
			miniId: 'k-elias',
			heute,
			wochen: [woche('2026-10-04', ['k-elias']), woche('2026-10-11', ['k-hannah'])],
			zeitraeume: []
		});
		expect(band[0].art).toBe('dienst');
		expect(band[1].art).toBe('frei');
	});

	it('nur veröffentlichte Wochen, Wochen für alle bleiben leer', () => {
		const band = wochenband({
			miniId: 'k-elias',
			heute,
			wochen: [
				{ ...woche('2026-10-04', ['k-elias']), veroeffentlicht: false },
				{ ...woche('2026-10-11', []), alle: true }
			],
			zeitraeume: []
		});
		expect(band[0].art).toBe('frei');
		expect(band[1].art).toBe('frei');
	});

	it('Abwesenheit, wenn ein Zeitraum die Woche berührt', () => {
		const band = wochenband({
			miniId: 'k-jonas',
			heute,
			wochen: [],
			zeitraeume: [{ miniId: 'k-jonas', von: '2026-10-24', bis: '2026-10-26' }]
		});
		// berührt die Woche ab 18.10. (Samstag 24.) und die ab 25.10.
		expect(band.map((b) => b.art)).toEqual([
			'frei',
			'frei',
			'abwesend',
			'abwesend',
			'frei',
			'frei',
			'frei',
			'frei'
		]);
	});

	it('eingeteilt, aber vertreten: Abwesenheit; eingesprungen: Dienst', () => {
		const band = wochenband({
			miniId: 'k-jonas',
			heute,
			wochen: [
				woche('2026-11-01', ['k-jonas', 'k-julia'], { dienen: ['k-julia', 'k-laura'] }),
				woche('2026-11-08', ['k-laura'], { dienen: ['k-laura', 'k-jonas'] })
			],
			zeitraeume: []
		});
		expect(band[4].art).toBe('abwesend');
		expect(band[5].art).toBe('dienst');
	});

	it('Dienst geht vor Abwesenheit (z. B. Abwesenheit nur am Samstag nach dem Dienst)', () => {
		const band = wochenband({
			miniId: 'k-jonas',
			heute,
			wochen: [woche('2026-11-15', ['k-jonas'])],
			zeitraeume: [{ miniId: 'k-jonas', von: '2026-11-21', bis: '2026-11-21' }]
		});
		expect(band[6].art).toBe('dienst');
	});
});

describe('Text des Wochenbands (aria-label)', () => {
	const band = (arten: BandWoche['art'][]): BandWoche[] =>
		arten.map((art, i) => ({ beginn: `2026-10-${String(4 + i).padStart(2, '0')}`, art }));
	it('nennt Dienste und Abwesenheiten', () => {
		expect(bandText(band(['dienst', 'frei', 'abwesend', 'dienst', 'dienst']))).toBe(
			'Letzte 5 Wochen: 3 Dienste, 1 Abwesenheit'
		);
		expect(bandText(band(['dienst', 'abwesend', 'abwesend']))).toBe(
			'Letzte 3 Wochen: 1 Dienst, 2 Abwesenheiten'
		);
	});
	it('ohne alles: kein Dienst', () => {
		expect(bandText(band(['frei', 'frei']))).toBe('Letzte 2 Wochen: kein Dienst');
	});
});

describe('Team eines Minis', () => {
	const wochen = [
		woche('2026-11-08', ['k-elias']),
		woche('2026-11-22', ['k-hannah']),
		woche('2026-11-29', ['k-elias']),
		{ ...woche('2026-12-20', []), alle: true }
	];
	const nummer = (w: { id: string }) =>
		({ 'w-2026-11-08': 3, 'w-2026-11-22': 1, 'w-2026-11-29': 3 })[w.id];

	it('das Team der laufenden oder nächsten eigenen Woche', () => {
		expect(teamJetzt('k-hannah', heute, wochen, nummer)).toBe(1);
		expect(teamJetzt('k-elias', heute, wochen, nummer)).toBe(3);
	});
	it('ohne kommende Woche: kein Team', () => {
		expect(teamJetzt('k-moritz', heute, wochen, nummer)).toBeUndefined();
		expect(teamJetzt('k-hannah', '2026-11-29', wochen, nummer)).toBeUndefined();
	});
	it('Farben wiederholen sich nach vier Teams, ohne Team neutral', () => {
		expect(teamFarbe(1)).toEqual({ farbe: 'var(--team-1)', hell: 'var(--team-1-hell)' });
		expect(teamFarbe(4).farbe).toBe('var(--team-4)');
		expect(teamFarbe(5).farbe).toBe('var(--team-1)');
		expect(teamFarbe(undefined)).toEqual({
			farbe: 'var(--team-ohne)',
			hell: 'var(--team-ohne-hell)'
		});
	});
});

describe('Teams im Überblick', () => {
	const wochen = [
		woche('2026-11-15', ['k-a', 'k-b']),
		woche('2026-11-22', ['k-c', 'k-d', 'k-e']),
		woche('2026-11-29', ['k-a', 'k-b']),
		woche('2026-12-06', ['k-c', 'k-d', 'k-e']),
		{ ...woche('2026-12-20', []), alle: true },
		{ ...woche('2026-12-13', ['k-f']), veroeffentlicht: false }
	];
	const nummer = (w: { minis: readonly string[] }) =>
		w.minis.length === 2 ? 1 : w.minis.length === 3 ? 2 : undefined;

	it('je Team die Größe und die laufende oder nächste Woche, nach Nummer', () => {
		expect(teamUebersicht(wochen, nummer, heute)).toEqual([
			{ nr: 1, anzahl: 2, beginn: '2026-11-29', laeuft: false },
			{ nr: 2, anzahl: 3, beginn: '2026-11-22', laeuft: true }
		]);
	});
	it('ohne kommende Wochen: leer', () => {
		expect(teamUebersicht(wochen, nummer, '2027-01-10')).toEqual([]);
	});
});
