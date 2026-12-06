import { describe, expect, it } from 'vitest';
import { datumsAbriss, kalenderblatt } from './aktionDatum.ts';

describe('datumsAbriss', () => {
	it('Zeitraum: Monat oben, Tage groß, Jahr unten', () => {
		expect(datumsAbriss('2.–5. Jänner 2027')).toEqual({
			oben: 'JÄNNER',
			gross: '2.–5.',
			unten: '2027'
		});
		expect(datumsAbriss('12. - 18. Juli 2027').gross).toBe('12.–18.');
	});
	it('einzelner Tag mit Wochentag: Wochentag oben, Monat kurz unten', () => {
		expect(datumsAbriss('Sa, 7. November 2026')).toEqual({
			oben: 'SAMSTAG',
			gross: '7.',
			unten: 'NOV 2026'
		});
	});
	it('unbekanntes Format bleibt unverändert', () => {
		expect(datumsAbriss('Sommer 2027')).toEqual({ oben: '', gross: 'Sommer 2027', unten: '' });
	});
});

describe('kalenderblatt (Aktionen-Karte A)', () => {
	it('Zeitraum: Monat, Tage, Jahr', () => {
		expect(kalenderblatt('2.–5. Jänner 2027')).toEqual({
			monat: 'JÄNNER',
			tag: '2.–5.',
			jahr: '2027'
		});
	});
	it('Einzeltag mit Wochentag', () => {
		expect(kalenderblatt('Sa, 7. November 2026')).toEqual({
			monat: 'NOVEMBER',
			tag: 'Sa 7.',
			jahr: '2026'
		});
	});
	it('Unbekanntes Format bleibt stehen', () => {
		expect(kalenderblatt('Sommer')).toEqual({ monat: '', tag: 'Sommer', jahr: '' });
	});
});
