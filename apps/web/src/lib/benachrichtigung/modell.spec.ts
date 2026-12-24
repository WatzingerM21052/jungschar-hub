import { describe, expect, it } from 'vitest';
import {
	STANDARD,
	STUNDE,
	TAG,
	WOCHE,
	ausserRuhe,
	eigeneZeit,
	terminErinnerungen,
	vorherText,
	zerlegen,
	type Benachrichtigung
} from './modell';

const ruhe = { an: true, von: '21:00', bis: '07:00' };
const t = {
	id: 'f',
	start: '2026-11-13T16:00',
	titel: 'Gruppenstunde',
	ort: 'Pfarrheim',
	pfad: '/kalender',
	bereich: 'termine' as const
};
const mit = (vorher: number[], an = true): Benachrichtigung => ({
	...STANDARD,
	termine: { an, vorher }
});
const ids = (e: Benachrichtigung, jetzt: string, termin = t) =>
	terminErinnerungen([termin], e, new Date(jetzt)).map((m) => m.id);

describe('Zeiten', () => {
	it('Text und Zerlegung nehmen die größte glatte Einheit', () => {
		expect([30, 60, 120, TAG, 3 * TAG, WOCHE].map(vorherText)).toEqual([
			'30 Minuten vorher',
			'1 Stunde vorher',
			'2 Stunden vorher',
			'1 Tag vorher',
			'3 Tage vorher',
			'1 Woche vorher'
		]);
		expect(zerlegen(90)).toEqual({ zahl: 90, einheit: 'minuten' });
	});
	it('eigene Zeit: ganze Zahl von 1 Minute bis 4 Wochen', () => {
		expect(eigeneZeit(3, 'stunden')).toBe(3 * STUNDE);
		expect(eigeneZeit(28, 'tage')).toBe(4 * WOCHE);
		for (const z of [0, -1, 1.5, NaN, null, undefined, 29])
			expect(eigeneZeit(z, 'tage')).toBeUndefined();
	});
});

describe('Ruhezeit', () => {
	const um = (zeit: string, r = ruhe) => ausserRuhe(new Date(zeit), r).getTime();
	const z = (zeit: string) => new Date(zeit).getTime();
	it('über Mitternacht: rückt an den Beginn der Ruhezeit', () => {
		expect(um('2026-11-13T05:30')).toBe(z('2026-11-12T21:00'));
		expect(um('2026-11-12T23:15')).toBe(z('2026-11-12T21:00'));
		expect(um('2026-11-13T07:00')).toBe(z('2026-11-13T07:00'));
		expect(um('2026-11-13T20:59')).toBe(z('2026-11-13T20:59'));
	});
	it('am selben Tag, ausgeschaltet oder leer', () => {
		const mittag = { an: true, von: '12:00', bis: '14:00' };
		expect(um('2026-11-13T13:00', mittag)).toBe(z('2026-11-13T12:00'));
		expect(um('2026-11-13T14:00', mittag)).toBe(z('2026-11-13T14:00'));
		for (const r of [
			{ ...ruhe, an: false },
			{ an: true, von: '08:00', bis: '08:00' },
			{ an: true, von: '', bis: '07:00' }
		])
			expect(um('2026-11-13T05:30', r)).toBe(z('2026-11-13T05:30'));
	});
});

describe('Erinnerungen an Termine', () => {
	it('erscheint ab der gewählten Zeit und verschwindet mit dem Beginn', () => {
		expect(ids(mit([TAG]), '2026-11-12T15:59')).toEqual([]);
		expect(ids(mit([TAG]), '2026-11-12T16:00')).toEqual(['erinnerung:f:1440']);
		expect(ids(mit([TAG]), '2026-11-13T16:00')).toEqual([]);
	});
	it('die spätere Erinnerung löst die frühere ab', () => {
		const e = mit([2 * STUNDE, WOCHE]);
		expect(ids(e, '2026-11-13T13:59')).toEqual(['erinnerung:f:10080']);
		expect(ids(e, '2026-11-13T14:00')).toEqual(['erinnerung:f:120']);
	});
	it('ausgeschaltet oder ohne Zeit kommt nichts', () => {
		expect(ids(mit([TAG], false), '2026-11-13T10:00')).toEqual([]);
		expect(ids(mit([]), '2026-11-13T10:00')).toEqual([]);
	});
	it('hält die Ruhezeit ein', () => {
		const frueh = { ...t, start: '2026-11-13T07:30' };
		expect(ids(mit([STUNDE]), '2026-11-12T21:00', frueh)).toEqual(['erinnerung:f:60']);
	});
});
