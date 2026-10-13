import { describe, expect, it } from 'vitest';
import { begruessung } from './begruessung';

describe('begruessung', () => {
	it('grüßt am Morgen', () => {
		expect(begruessung(new Date(2026, 9, 13, 8))).toBe('Guten Morgen!');
	});

	it('grüßt am Abend', () => {
		expect(begruessung(new Date(2026, 9, 13, 20))).toBe('Guten Abend!');
	});
});
