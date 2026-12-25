import { describe, expect, it } from 'vitest';
import { startAktionen, angemeldeteKinder, anmeldeStatus, naechsteAktion } from './aktionen';
import type { KalenderTermin } from './termine';

const basis = { plaetze: 40, angemeldet: 23, anmeldeschluss: '2027-03-31' };

describe('anmeldeStatus', () => {
	it('ist offen, solange genug Plätze frei sind', () => {
		expect(anmeldeStatus(basis, '2026-10-13')).toBe('offen');
	});

	it('meldet „fast voll“ bei wenigen freien Plätzen', () => {
		expect(anmeldeStatus({ ...basis, angemeldet: 37 }, '2026-10-13')).toBe('fast-voll');
	});

	it('führt bei voller Aktion auf die Warteliste', () => {
		expect(anmeldeStatus({ ...basis, angemeldet: 40 }, '2026-10-13')).toBe('warteliste');
	});

	it('ist nach dem Anmeldeschluss geschlossen, der Schlusstag zählt noch', () => {
		expect(anmeldeStatus(basis, '2027-03-31')).toBe('offen');
		expect(anmeldeStatus(basis, '2027-04-01')).toBe('geschlossen');
	});
});

describe('angemeldeteKinder', () => {
	const termin = (id: string, aktionId: string | undefined, fuer?: string[]): KalenderTermin => ({
		id,
		start: '2026-11-07T08:30',
		titel: 'Termin',
		ort: 'Ort',
		gruppe: 'aktion',
		aktionId,
		fuer
	});
	const kinder = ['k-lena', 'k-jonas'];

	it('keins: kein Termin der Aktion nennt eines der Kinder', () => {
		expect(angemeldeteKinder('a', kinder, [termin('t1', 'a', ['k-ben'])])).toEqual([]);
		expect(angemeldeteKinder('a', kinder, [])).toEqual([]);
	});

	it('eins: nur das Kind aus `fuer`', () => {
		expect(angemeldeteKinder('a', kinder, [termin('t1', 'a', ['k-lena'])])).toEqual(['k-lena']);
	});

	it('mehrere, auch über mehrere Termine, in der Reihenfolge der Kinder und ohne Doppelte', () => {
		const termine = [termin('t1', 'a', ['k-jonas']), termin('t2', 'a', ['k-lena', 'k-jonas'])];
		expect(angemeldeteKinder('a', kinder, termine)).toEqual(['k-lena', 'k-jonas']);
	});

	it('fremde Aktion oder Termin ohne Aktion zählt nicht', () => {
		const termine = [termin('t1', 'b', ['k-lena']), termin('t2', undefined, ['k-jonas'])];
		expect(angemeldeteKinder('a', kinder, termine)).toEqual([]);
	});
});

describe('naechsteAktion (Rework P2)', () => {
	it('erste Aktion der Liste, deren Anmeldung noch nicht beendet ist', () => {
		// herbstausflug: Schluss 30.10., sternsingen-2027: 1.12., lager: 31.3.2027
		expect(naechsteAktion(startAktionen, '2026-11-07')?.id).toBe('sternsingen-2027');
		expect(naechsteAktion(startAktionen, '2026-10-20')?.id).toBe('herbstausflug');
	});
	it('keine offene Anmeldung: undefined', () => {
		expect(naechsteAktion(startAktionen, '2027-04-01')).toBeUndefined();
	});
});
