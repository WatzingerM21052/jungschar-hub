import { describe, expect, it } from 'vitest';
import { gottesdienstVergangen } from './minis';

describe('gottesdienstVergangen', () => {
	const g = { start: '2026-11-08T09:30' };

	it('vergangen, wenn der Gottesdienst vor dem Stichtag lag', () => {
		expect(gottesdienstVergangen(g, '2026-11-09')).toBe(true);
	});

	it('am selben Tag nicht vergangen, egal zu welcher Uhrzeit (nur der Tag zählt)', () => {
		expect(gottesdienstVergangen(g, '2026-11-08')).toBe(false);
		expect(gottesdienstVergangen({ start: '2026-11-08T00:00' }, '2026-11-08')).toBe(false);
	});

	it('am Vortag kommend', () => {
		expect(gottesdienstVergangen(g, '2026-11-07')).toBe(false);
	});
});
