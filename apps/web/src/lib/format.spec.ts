import { describe, expect, it } from 'vitest';
import { mehrzahl } from './format';

describe('mehrzahl (Fix-Runde 1, M8)', () => {
	it('Einzahl nur bei genau 1', () => {
		expect(mehrzahl(1, 'Kind', 'Kinder')).toBe('1 Kind');
		expect(mehrzahl(0, 'Kind', 'Kinder')).toBe('0 Kinder');
		expect(mehrzahl(2, 'Kind', 'Kinder')).toBe('2 Kinder');
	});
});
