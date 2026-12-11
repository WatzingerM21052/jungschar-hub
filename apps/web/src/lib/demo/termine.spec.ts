import { describe, expect, it } from 'vitest';
import { DEMO_ERSTER_STICHTAG, DEMO_LETZTER_STICHTAG, demoStichtag } from './termine';

const wochentag = (tag: string) => new Date(`${tag}T12:00:00Z`).getUTCDay();

describe('demoStichtag', () => {
	it('lässt Tage innerhalb der Testdaten unverändert', () => {
		expect(demoStichtag('2026-10-13')).toBe('2026-10-13');
		expect(demoStichtag('2026-11-22')).toBe('2026-11-22');
		expect(demoStichtag('2026-12-12')).toBe('2026-12-12');
	});

	it('läuft nach den Testdaten in 8-Wochen-Schritten ab dem 13.10. weiter', () => {
		expect(demoStichtag('2026-12-13')).toBe('2026-10-18');
		expect(demoStichtag('2027-01-05')).toBe('2026-11-10');
		// 16 Wochen nach dem 13.10. beginnt der Kreis wieder dort.
		expect(demoStichtag('2027-02-02')).toBe('2026-10-13');
	});

	it('bleibt an jedem späteren Tag in den Testdaten, am selben Wochentag', () => {
		const start = Date.UTC(2026, 11, 13);
		// Gut drei Jahre, über Sommerzeit-Wechsel und Schaltjahr 2028 hinweg.
		for (let i = 0; i < 1200; i++) {
			const echt = new Date(start + i * 86_400_000).toISOString().slice(0, 10);
			const tag = demoStichtag(echt);
			expect(tag >= DEMO_ERSTER_STICHTAG && tag <= DEMO_LETZTER_STICHTAG, echt).toBe(true);
			expect(wochentag(tag), echt).toBe(wochentag(echt));
		}
	});
});
