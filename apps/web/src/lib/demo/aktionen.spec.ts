import { describe, expect, it } from 'vitest';
import { anmeldeStatus } from './aktionen';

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
