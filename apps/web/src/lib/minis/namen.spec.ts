import { describe, expect, it } from 'vitest';
import { MINI_GELOESCHT, MINI_GELOESCHT_NAME, miniName } from './namen';

describe('miniName (Gesamt-Review K2)', () => {
	const namen = new Map([['k-jonas', 'Jonas']]);

	it('nimmt den Namen aus der Liste', () => {
		expect(miniName(namen, 'k-jonas')).toBe('Jonas');
	});

	it('nennt gelöschte Kinder mit dem Platzhalter', () => {
		expect(miniName(namen, MINI_GELOESCHT)).toBe(MINI_GELOESCHT_NAME);
	});

	it('sagt „Unbekannt“ bei fremder ID und nichts ohne ID', () => {
		expect(miniName(namen, 'k-fremd')).toBe('Unbekannt');
		expect(miniName(namen, undefined)).toBe('');
		expect(miniName(namen, '')).toBe('');
	});
});
