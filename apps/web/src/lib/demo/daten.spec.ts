import { describe, expect, it } from 'vitest';
import { belegung } from './daten';

describe('belegung', () => {
	it('rechnet den Anteil in Prozent', () => {
		expect(belegung({ plaetze: 40, angemeldet: 23 })).toBe(58);
	});

	it('überschreitet nie 100 Prozent', () => {
		expect(belegung({ plaetze: 10, angemeldet: 12 })).toBe(100);
	});

	it('kommt mit null Plätzen zurecht', () => {
		expect(belegung({ plaetze: 0, angemeldet: 3 })).toBe(0);
	});
});
