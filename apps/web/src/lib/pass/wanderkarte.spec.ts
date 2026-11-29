import { describe, expect, it } from 'vitest';
import { jahreszeit, monatJahr, wanderkarte, wegX, zeitmarkeBei } from './wanderkarte';

/* Wanderkarte des Abenteuer-Passes (Entwurfsrunde 30.11.). */
describe('wanderkarte', () => {
	const abzeichen = [
		{ id: 'rallye', datum: '2026-09-26' },
		{ id: 'sternsingen', datum: '2026-01-05' },
		{ id: 'lager-1', datum: '2026-07-18' }
	];
	const karte = wanderkarte('2025-09-20', '2026-11-29', abzeichen, 'k-lena');
	const MONAT = karte.monat;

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
		for (const s of karte.stationen) expect(s.x).toBeCloseTo(wegX(s.y, karte.breite));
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
		// Breite Karte: genug Deko an der Grenze für eine aussagekräftige Stichprobe.
		const breit = wanderkarte('2025-09-20', '2026-11-29', abzeichen, 'k-lena', 1200);
		const grenze = breit.zeitmarken[1].y; // Beginn Winter
		const nah = breit.deko.filter((d) => Math.abs(d.y - grenze) < breit.monat * 0.6);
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
		for (const d of karte.deko) expect(Math.abs(d.x - wegX(d.y, karte.breite))).toBeGreaterThan(40);
	});

	it('ist für dasselbe Kind immer gleich, für ein anderes anders', () => {
		expect(wanderkarte('2025-09-20', '2026-11-29', abzeichen, 'k-lena')).toEqual(karte);
		expect(wanderkarte('2025-09-20', '2026-11-29', abzeichen, 'k-ben').deko).not.toEqual(
			karte.deko
		);
	});

	it('ordnet jede Jahreszeit einem Jahr zu; ein Winter gehört zum Jahr seines Jänners', () => {
		expect(karte.zeitmarken.map((z) => `${z.jahreszeit} ${z.jahr}`)).toEqual([
			'herbst 2025',
			'winter 2026',
			'fruehling 2026',
			'sommer 2026',
			'herbst 2026'
		]);
		expect(zeitmarkeBei(karte, karte.zeitmarken[2].y + 5).titel).toBe('Frühling 2026');
		expect(zeitmarkeBei(karte, 0).titel).toBe('Herbst 2025');
	});

	it('am PC breiter und flacher: der Weg nutzt die ganze Breite', () => {
		const breit = wanderkarte('2025-09-20', '2026-11-29', abzeichen, 'k-lena', 1200);
		const xs = breit.stationen.map((s) => s.x).concat(breit.start.x, breit.ende.x);
		expect(breit.monat).toBeLessThan(karte.monat);
		expect(
			Math.max(...Array.from({ length: 60 }, (_, i) => wegX(150 + i * 20, 1200)))
		).toBeGreaterThan(950);
		expect(
			Math.min(...Array.from({ length: 60 }, (_, i) => wegX(150 + i * 20, 1200)))
		).toBeLessThan(250);
		expect(xs.every((x) => x > 0 && x < 1200)).toBe(true);
	});

	it('legt Brücken dorthin, wo der Weg einen Bach quert', () => {
		const breit = wanderkarte('2025-09-20', '2026-11-29', abzeichen, 'k-lena', 1200);
		expect(breit.baeche.length).toBeGreaterThan(0);
		for (const b of breit.baeche) expect(b.bruecke.x).toBeCloseTo(wegX(b.y, 1200), 0);
	});

	it('schreibt den Beitritt als Monat und Jahr', () => {
		expect(monatJahr('2026-01-05')).toBe('Jänner 2026');
	});
});
