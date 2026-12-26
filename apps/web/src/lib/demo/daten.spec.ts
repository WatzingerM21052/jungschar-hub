import { describe, expect, it } from 'vitest';
import { belegung, platzText } from './daten';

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

describe('platzText', () => {
	it('zählt die Warteliste extra', () => {
		expect(platzText({ plaetze: 40, angemeldet: 24 })).toBe('24 von 40 Plätzen vergeben');
		expect(platzText({ plaetze: 40, angemeldet: 43 })).toBe(
			'40 von 40 Plätzen vergeben · 3 auf der Warteliste'
		);
	});
});
