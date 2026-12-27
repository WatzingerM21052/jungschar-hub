import { describe, expect, it } from 'vitest';
import { dateigroesse } from './dateigroesse';

describe('dateigroesse', () => {
	it.each([
		[0, '1 KB'],
		[340_400, '340 KB'],
		[999_600, '1 MB'],
		[2_440_000, '2,4 MB'],
		[10_000_000, '10 MB']
	])('%i Bytes', (bytes, text) => expect(dateigroesse(bytes)).toBe(text));
});
