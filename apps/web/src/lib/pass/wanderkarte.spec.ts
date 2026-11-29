import { describe, expect, it } from 'vitest';
import { MONAT, jahreszeit, monatJahr, wanderkarte, wegX } from './wanderkarte';

/* Wanderkarte des Abenteuer-Passes (Entwurfsrunde 30.11.). */
describe('wanderkarte', () => {
	const abzeichen = [
		{ id: 'rallye', datum: '2026-09-26' },
		{ id: 'sternsingen', datum: '2026-01-05' },
		{ id: 'lager-1', datum: '2026-07-18' }
	];
	const karte = wanderkarte('2025-09-20', '2026-11-29', abzeichen, 'k-lena');

	it('ordnet Monate meteorologisch den Jahreszeiten zu', () => {
		expect([11, 0, 1].map(jahreszeit)).toEqual(['winter', 'winter', 'winter']);
		expect([2, 5, 8].map(jahreszeit)).toEqual(['fruehling', 'sommer', 'herbst']);
	});

	it('beschriftet jede Jahreszeit vom Beitritt bis heute einmal', () => {
		expect(karte.zeitmarken.map((z) => z.titel)).toEqual([
			'Herbst 2025',
			'Winter 2025/26',
			'Frühling 2026',
			'Sommer 2026',
			'Herbst 2026'
		]);
	});

	it('legt die Abzeichen nach Datum auf den Weg, ältestes oben', () => {
		expect(karte.stationen.map((s) => s.id)).toEqual(['sternsingen', 'lager-1', 'rallye']);
		for (const s of karte.stationen) expect(s.x).toBeCloseTo(wegX(s.y));
		const y = karte.stationen.map((s) => s.y);
		expect(y[1] - y[0]).toBeGreaterThan(5 * MONAT);
		expect(karte.ende.y).toBeGreaterThan(y[2]);
	});

	it('hält Abzeichen am selben Tag auseinander', () => {
		const eng = wanderkarte(
			'2026-09-01',
			'2026-11-29',
			[
				{ id: 'a', datum: '2026-10-01' },
				{ id: 'b', datum: '2026-10-01' }
			],
			'x'
		);
		expect(eng.stationen[1].y - eng.stationen[0].y).toBeGreaterThanOrEqual(90);
	});

	it('mischt die Jahreszeiten an der Grenze unregelmäßig (User 30.11.)', () => {
		const grenze = karte.zeitmarken[1].y; // Beginn Winter
		const nah = karte.deko.filter((d) => Math.abs(d.y - grenze) < MONAT * 0.6);
		const herbstlich = nah.filter((d) =>
			['blatt', 'herbstbaum', 'pilz', 'kuerbis'].includes(d.art)
		);
		const winterlich = nah.filter((d) =>
			['schneefleck', 'flocke', 'tanne-schnee', 'schneemann'].includes(d.art)
		);
		expect(herbstlich.length).toBeGreaterThan(0);
		expect(winterlich.length).toBeGreaterThan(0);
		// Kein gerader Schnitt: Schnee liegt auch über, Laub auch unter der Grenze.
		expect(winterlich.some((d) => d.y < grenze)).toBe(true);
		expect(herbstlich.some((d) => d.y > grenze)).toBe(true);
	});

	it('höchstens ein Schneemann je Winter, keine Deko auf dem Weg', () => {
		expect(karte.deko.filter((d) => d.art === 'schneemann').length).toBeLessThanOrEqual(1);
		for (const d of karte.deko) expect(Math.abs(d.x - wegX(d.y))).toBeGreaterThan(44);
	});

	it('ist für dasselbe Kind immer gleich, für ein anderes anders', () => {
		expect(wanderkarte('2025-09-20', '2026-11-29', abzeichen, 'k-lena')).toEqual(karte);
		expect(wanderkarte('2025-09-20', '2026-11-29', abzeichen, 'k-ben').deko).not.toEqual(
			karte.deko
		);
	});

	it('schreibt den Beitritt als Monat und Jahr', () => {
		expect(monatJahr('2026-01-05')).toBe('Jänner 2026');
	});
});
