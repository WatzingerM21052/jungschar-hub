import { describe, expect, it } from 'vitest';
import { teamFarbe, teamJetzt, teamsJetzt, teamUebersicht } from './wochenband';

/* Team und Teamfarbe der Mini-Karten (P9f2c Teil B). */
const heute = '2026-11-22'; // Sonntag: die laufende Woche beginnt heute
const woche = (beginn: string, minis: string[]) => ({
	id: `w-${beginn}`,
	beginn,
	minis,
	veroeffentlicht: true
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
	it('teamsJetzt rechnet für alle Minis dasselbe wie teamJetzt', () => {
		const mehr = [...wochen, woche('2026-12-06', ['k-hannah', 'k-moritz'])];
		const nr = (w: { id: string }) => (w.id === 'w-2026-12-06' ? undefined : nummer(w));
		const alle = teamsJetzt(heute, mehr, nr);
		for (const id of ['k-hannah', 'k-elias', 'k-moritz', 'k-niemand'])
			expect(alle.get(id)).toBe(teamJetzt(id, heute, mehr, nr));
		expect(teamsJetzt('2026-11-29', mehr, nr).get('k-hannah')).toBeUndefined();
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
