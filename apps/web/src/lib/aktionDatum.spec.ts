import { describe, expect, it } from 'vitest';
import {
	datumsAbriss,
	kalenderblatt,
	schlussText,
	uhrzeitText,
	zeitraumText
} from './aktionDatum.ts';

const ausflug = { beginn: '2026-11-07T08:30', ende: '2026-11-07T17:00' };
const sternsingen = { beginn: '2027-01-02T09:00', ende: '2027-01-05T17:00' };
const wechsel = { beginn: '2027-06-30T09:00', ende: '2027-07-03T16:00' };
const silvester = { beginn: '2026-12-30T09:00', ende: '2027-01-02T10:00' };

describe('Datum einer Aktion', () => {
	it('schreibt den Zeitraum so kurz wie möglich', () => {
		expect(zeitraumText(ausflug)).toBe('Sa, 7. November 2026');
		expect(zeitraumText(sternsingen)).toBe('2.–5. Jänner 2027');
		expect(zeitraumText(wechsel)).toBe('30. Juni – 3. Juli 2027');
		expect(zeitraumText(silvester)).toBe('30. Dezember 2026 – 2. Jänner 2027');
	});
	it('nennt Uhrzeiten, bei mehreren Tagen mit Datum', () => {
		expect(uhrzeitText(ausflug)).toBe('8:30 bis 17:00 Uhr');
		expect(uhrzeitText(sternsingen)).toBe('2. Jänner, 9:00 Uhr bis 5. Jänner, 17:00 Uhr');
	});
	it('nennt den Anmeldeschluss ohne Jahr', () => {
		expect(schlussText({ anmeldeschluss: '2026-10-30' })).toBe('30. Oktober');
	});
	it('füllt den Abriss der Eintrittskarte', () => {
		expect(datumsAbriss(ausflug)).toEqual({ oben: 'SAMSTAG', gross: '7.', unten: 'NOV 2026' });
		expect(datumsAbriss(sternsingen)).toEqual({ oben: 'JÄNNER', gross: '2.–5.', unten: '2027' });
		expect(datumsAbriss(wechsel)).toEqual({ oben: 'JUN – JUL', gross: '30.–3.', unten: '2027' });
		expect(datumsAbriss(silvester)).toEqual({
			oben: 'DEZ – JÄN',
			gross: '30.–2.',
			unten: '2026/27'
		});
	});
	it('füllt das Kalenderblatt', () => {
		expect(kalenderblatt(ausflug)).toEqual({ monat: 'NOVEMBER', tag: 'Sa 7.', jahr: '2026' });
		expect(kalenderblatt(sternsingen)).toEqual({ monat: 'JÄNNER', tag: '2.–5.', jahr: '2027' });
	});
});
