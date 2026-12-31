import { describe, expect, it } from 'vitest';
import { aktionstag, alsUhrzeit } from './aktionstag';

const ausflug = {
	beginn: '2026-11-07T08:30',
	ende: '2026-11-07T17:00',
	ort: 'Tierpark',
	ablauf: [
		{ wann: '8:30', was: 'Treffpunkt' },
		{ wann: '10:00', was: 'Rallye' },
		{ wann: '17:00', was: 'Rückkehr' }
	]
};
const lager = {
	beginn: '2027-07-12T09:00',
	ende: '2027-07-18T16:00',
	ort: 'Zeltplatz',
	ablauf: [{ wann: '12. Juli', was: 'Abfahrt' }]
};

describe('aktionstag', () => {
	it('zeigt nichts an anderen Tagen und nach dem Ende', () => {
		expect(aktionstag(ausflug, '2026-11-06T23:59')).toBeNull();
		expect(aktionstag(ausflug, '2026-11-07T17:00')).toBeNull();
		expect(aktionstag(ausflug, '2026-11-08T08:00')).toBeNull();
	});
	it('vor dem Beginn: Treffpunkt und Rückkehr', () => {
		expect(aktionstag(ausflug, '2026-11-07T07:00')).toEqual({
			lage: 'vorher',
			marke: 'Heute',
			zeile: 'Um 8:30 geht’s los',
			gross: 'Treffpunkt',
			danach: 'Um 17:00: Rückkehr'
		});
	});
	it('unterwegs: jetzt, danach und der Fortschritt', () => {
		expect(aktionstag(ausflug, '2026-11-07T10:00')).toMatchObject({
			zeile: 'Seit 10:00',
			gross: 'Rallye',
			danach: 'Danach um 17:00: Rückkehr',
			schritte: { alle: 3, bisher: 2 }
		});
	});
	it('ohne lesbare Uhrzeiten rät sie nicht', () => {
		const a = { ...ausflug, ablauf: [...ausflug.ablauf, { wann: 'abends', was: 'Feuer' }] };
		expect(aktionstag(a, '2026-11-07T12:00')).toEqual({
			lage: 'laeuft',
			marke: 'Heute',
			zeile: 'Ende um 17:00',
			gross: 'Tierpark'
		});
		const verdreht = { ...ausflug, ablauf: [...ausflug.ablauf].reverse() };
		expect(aktionstag(verdreht, '2026-11-07T12:00')?.schritte).toBeUndefined();
	});
	it('mehrere Tage: zählt mit', () => {
		expect(aktionstag(lager, '2027-07-12T07:00')).toMatchObject({
			marke: 'Heute · Tag 1 von 7',
			gross: 'Zeltplatz'
		});
		expect(aktionstag(lager, '2027-07-13T07:00')?.zeile).toBe('Läuft gerade');
		expect(aktionstag(lager, '2027-07-18T12:00')).toMatchObject({
			marke: 'Heute · Tag 7 von 7',
			zeile: 'Ende um 16:00'
		});
	});
	it('zählt über die Zeitumstellung und den Jahreswechsel richtig', () => {
		const lang = { ...lager, beginn: '2026-10-24T09:00', ende: '2026-10-26T12:00' };
		expect(aktionstag(lang, '2026-10-26T08:00')?.marke).toBe('Heute · Tag 3 von 3');
		const silvester = { ...lager, beginn: '2026-12-30T09:00', ende: '2027-01-02T12:00' };
		expect(aktionstag(silvester, '2027-01-01T08:00')?.marke).toBe('Heute · Tag 3 von 4');
	});
	it('liest nur echte Uhrzeiten', () => {
		expect(['8:30', '08.30', '8:30 Uhr', '24:00', '2. Jän', ''].map(alsUhrzeit)).toEqual([
			'08:30',
			'08:30',
			'08:30',
			null,
			null,
			null
		]);
	});
});
