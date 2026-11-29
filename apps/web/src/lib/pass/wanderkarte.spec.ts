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

	it('am PC flacher, der Weg schwingt mäßig um die Mitte (User 30.11.)', () => {
		const breit = wanderkarte('2025-09-20', '2026-11-29', abzeichen, 'k-lena', 1600);
		const xs = Array.from({ length: 120 }, (_, i) => wegX(150 + i * 20, 1600));
		expect(breit.monat).toBeLessThan(karte.monat);
		// Nicht mehr über die ganze Breite: höchstens etwa 2 × 270 px Ausschlag um die Mitte.
		expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(760);
		expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(300);
		expect(xs.every((x) => x > 300 && x < 1300)).toBe(true);
	});

	it('legt Brücken dorthin, wo der Weg einen Bach quert', () => {
		const breit = wanderkarte('2025-09-20', '2026-11-29', abzeichen, 'k-lena', 1200);
		expect(breit.baeche.length).toBeGreaterThan(0);
		for (const b of breit.baeche)
			expect(Math.abs(b.bruecke.x - wegX(b.bruecke.y, 1200))).toBeLessThan(2);
	});

	it('schreibt den Beitritt als Monat und Jahr', () => {
		expect(monatJahr('2026-01-05')).toBe('Jänner 2026');
	});

	/*
	 * User 30.11.: „jeden Fall miteinberechnen“: vier Jahre, jedes Jahr mehrere
	 * Abzeichen, auch zwei bis drei in einem Monat, am Handy und am PC.
	 */
	describe('viele Abzeichen über Jahre', () => {
		const dicht = [
			['a1', '2023-09-23'],
			['a2', '2023-10-14'],
			['a3', '2023-10-21'],
			['a4', '2023-11-11'],
			['a5', '2024-01-05'],
			['a6', '2024-07-13'],
			['a7', '2024-10-05'],
			['a8', '2024-10-12'],
			['a9', '2024-10-26'],
			['a10', '2025-01-03'],
			['a11', '2025-01-06'],
			['a12', '2025-07-12'],
			['a13', '2025-07-26'],
			['a14', '2025-11-08'],
			['a15', '2025-11-15'],
			['a16', '2025-11-29'],
			['a17', '2026-01-05'],
			['a18', '2026-07-18'],
			['a19', '2026-09-26'],
			['a20', '2026-11-07']
		].map(([id, datum]) => ({ id, datum }));
		for (const breite of [360, 390, 700, 1200, 1900]) {
			const k = wanderkarte('2023-09-16', '2026-11-29', dicht, 'k-probe', breite);
			it(`${breite} px: jedes Abzeichen in seinem Monat, keine Überlappung, alles im Bild`, () => {
				expect(k.stationen).toHaveLength(dicht.length);
				for (const st of k.stationen) {
					const a = dicht.find((x) => x.id === st.id)!;
					const [j, m] = a.datum.split('-').map(Number);
					const i = (j - 2023) * 12 + (m - 9);
					expect(st.y).toBeGreaterThanOrEqual(k.monatsAnfang[i]);
					expect(st.y).toBeLessThan(k.monatsAnfang[i + 1] ?? Infinity);
					expect(st.x - 52).toBeGreaterThan(0);
					expect(st.x + 52).toBeLessThan(k.breite);
				}
				for (const a of k.stationen)
					for (const b of k.stationen)
						if (a !== b) expect(Math.abs(a.x - b.x) >= 104 || Math.abs(a.y - b.y) >= 90).toBe(true);
				// Reihenfolge am Weg bleibt die zeitliche.
				const ys = k.stationen.map((s) => s.y);
				expect([...ys].sort((p, q) => p - q)).toEqual(ys);
			});
			it(`${breite} px: Monatsschilder fast überall, nie unter einem Abzeichen`, () => {
				expect(k.monatssteine.length).toBeGreaterThan(36);
				for (const m of k.monatssteine)
					for (const st of k.stationen)
						expect(
							Math.abs(st.x - m.x) > 52 + m.breit / 2 || st.y - m.y > 48 || m.y - st.y > 80
						).toBe(true);
				expect(k.monatssteine.find((m) => m.text === 'Jän 2025')).toBeDefined();
			});
		}
		it('am Handy bleibt jedes Abzeichen auf dem Weg, am PC liegt im Gedränge eins daneben', () => {
			const handy = wanderkarte('2023-09-16', '2026-11-29', dicht, 'k-probe', 390);
			expect(handy.stationen.every((s) => !s.abzweig)).toBe(true);
			const pc = wanderkarte('2023-09-16', '2026-11-29', dicht, 'k-probe', 1400);
			expect(pc.stationen.some((s) => s.abzweig)).toBe(true);
		});
	});
});
