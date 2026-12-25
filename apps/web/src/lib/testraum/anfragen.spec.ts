import { describe, expect, it } from 'vitest';
import { ANFRAGE_TAGE as SERVER_TAGE } from '../../../../api/src/aufraeumen';
import { ablaufText, ANFRAGE_TAGE, tageUebrig, zumSelbenKind } from './anfragen.ts';

const TAG = 24 * 60 * 60_000;
const jetzt = 1_800_000_000_000;

describe('Offene Anfragen', () => {
	it('App und Server meinen dieselbe Frist', () => {
		expect(ANFRAGE_TAGE).toBe(SERVER_TAGE);
	});
	it('sagt erst in der letzten Woche, dass sie bald gelöscht wird', () => {
		expect(tageUebrig(jetzt, jetzt)).toBe(30);
		expect(ablaufText(jetzt - 22 * TAG, jetzt)).toBe('');
		expect(ablaufText(jetzt - 23 * TAG, jetzt)).toBe('Wird in 7 Tagen gelöscht');
		expect(ablaufText(jetzt - 29 * TAG, jetzt)).toBe('Wird bald gelöscht');
		expect(ablaufText(jetzt - 40 * TAG, jetzt)).toBe('Wird bald gelöscht');
	});
	it('findet dasselbe Kind trotz anderer Schreibweise, nie sich selbst oder leere Namen', () => {
		const a = (id: string, vorname: string, nachname: string) => ({
			id,
			name: id,
			art: 'eltern',
			vorname,
			nachname
		});
		const alle = [
			a('1', 'Lena', 'Muster'),
			a('2', 'lena ', ' MUSTER'),
			a('3', 'Leo', 'Muster'),
			a('4', '', ''),
			a('5', '', '')
		];
		expect(zumSelbenKind(alle[0], alle).map((x) => x.id)).toEqual(['2']);
		expect(zumSelbenKind(alle[2], alle)).toEqual([]);
		expect(zumSelbenKind(alle[3], alle)).toEqual([]);
	});
});
