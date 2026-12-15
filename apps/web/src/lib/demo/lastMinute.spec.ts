import { describe, expect, it } from 'vitest';
import { kinderSpanne, spiele, tempoVon } from './spiele';
import { eingeteilteIds } from './spielTempo';
import { spielePruefen, startGruppenstunden } from './gruppenstunden';
import {
	lastMinute,
	lmPasst,
	neuWuerfeln,
	phasenMinuten,
	zufallAus,
	type LastMinuteEingabe
} from './lastMinute';

describe('Tempo der Startspiele (Block C)', () => {
	it('jedes Startspiel hat ein Tempo, jede eingeteilte ID gibt es, keine doppelt', () => {
		for (const s of spiele) expect(s.tempo, s.id).toMatch(/^(bewegt|mittel|ruhig)$/);
		const ids = new Set(spiele.map((s) => s.id));
		const eingeteilt = eingeteilteIds();
		for (const id of eingeteilt) expect(ids.has(id), id).toBe(true);
		expect(new Set(eingeteilt).size).toBe(eingeteilt.length);
	});

	it('was in einer Spielestunde den Abschluss macht, ist ruhig', () => {
		for (const g of startGruppenstunden.filter((x) => x.art === 'spielestunde')) {
			const letzte = g.phasen.at(-1)!;
			for (const id of letzte.spiele ?? []) {
				const s = spiele.find((x) => x.id === id)!;
				expect(tempoVon(s), `${g.id}: ${id}`).not.toBe('bewegt');
			}
		}
	});

	it('jede Tempo-Stufe hat genug Spiele für Vorschläge', () => {
		const zahl = (t: string) => spiele.filter((s) => tempoVon(s) === t).length;
		expect(zahl('bewegt')).toBeGreaterThan(40);
		expect(zahl('ruhig')).toBeGreaterThan(40);
		expect(zahl('mittel')).toBeGreaterThan(40);
	});
});

describe('Kinderzahl aus „Wie viele?“', () => {
	it.each([
		['8–30 Kinder', { von: 8, bis: 30 }],
		['6-20 Kinder, zwei Teams', { von: 6, bis: 20 }],
		['Alle Minis, ca. 10–20', { von: 10, bis: 20 }],
		['Ab 8 Kinder, mehrere Leiter', { von: 8, bis: Infinity }],
		['bis 12 Kinder', { von: 1, bis: 12 }]
	])('%s', (text, erwartet) => expect(kinderSpanne(text)).toEqual(erwartet));

	it('ohne Zahl unbekannt; jedes Startspiel mit Zahl liefert eine sinnvolle Spanne', () => {
		expect(kinderSpanne('beliebig viele')).toBeNull();
		for (const s of spiele) {
			const k = kinderSpanne(s.gruppe);
			if (!k) continue;
			expect(k.von, s.id).toBeGreaterThanOrEqual(1);
			expect(k.bis, s.id).toBeGreaterThanOrEqual(k.von);
		}
	});
});

describe('Last-Minute-Vorschlag', () => {
	it('teilt die Minuten in Aufwärmen, Hauptteil und Abschluss (Summe stimmt)', () => {
		for (const m of [15, 30, 45, 60, 75, 90, 120, 180]) {
			const p = phasenMinuten(m);
			expect(p.aufwaermen + p.haupt + p.abschluss, String(m)).toBe(m);
			expect(Math.min(p.aufwaermen, p.haupt, p.abschluss)).toBeGreaterThanOrEqual(5);
		}
	});

	// Raster über Alter × Ort × Minuten × Kinder × Dunkelheit, je mit mehreren Würfen.
	const alter: [number, number][] = [
		[6, 8],
		[6, 12],
		[8, 12],
		[10, 14]
	];
	const orte = ['drinnen', 'draussen', 'beides'] as const;
	const minuten = [15, 30, 60, 90, 180];
	const kinder = [5, 12, 25];
	const faelle: LastMinuteEingabe[] = [];
	for (const [alterVon, alterBis] of alter)
		for (const ort of orte)
			for (const m of minuten)
				for (const k of kinder)
					for (const abends of [false, true])
						faelle.push({ alterVon, alterBis, ort, minuten: m, kinder: k, abends });

	it(`Raster (${faelle.length} Eingaben × 3 Würfe): passt, Zeit reicht, nichts doppelt, kein bewegt auf bewegt`, () => {
		let leer = 0;
		faelle.forEach((e, n) => {
			for (const saat of [1, 2, 3]) {
				const r = lastMinute(e, spiele, zufallAus(n * 10 + saat));
				if (!r.ok) {
					leer++;
					// Leer nur bei sehr kurzer Zeit, dann mit dem Tipp „mehr Zeit“.
					expect(e.minuten, JSON.stringify(e)).toBeLessThan(30);
					expect(r.lockern).toContain('etwas mehr Zeit einplanen');
					continue;
				}
				const g = { ...e, phasen: r.phasen };
				expect(spielePruefen(g, spiele), JSON.stringify(e)).toEqual([]);
				expect(r.phasen.reduce((s, p) => s + p.minuten, 0)).toBe(e.minuten);
				const alle = r.phasen.flatMap((p) => p.spiele);
				expect(new Set(alle).size).toBe(alle.length);
				for (const id of alle)
					expect(
						lmPasst(
							spiele.find((s) => s.id === id)!,
							e
						)
					).toBe(true);
				const tempi = alle.map((id) => tempoVon(spiele.find((s) => s.id === id)!));
				for (let i = 1; i < tempi.length; i++)
					expect(tempi[i - 1] === 'bewegt' && tempi[i] === 'bewegt', JSON.stringify(e)).toBe(false);
				for (const id of r.phasen[2].spiele)
					expect(tempoVon(spiele.find((s) => s.id === id)!)).toBe('ruhig');
			}
		});
		// Ab 30 Minuten immer ein Vorschlag, insgesamt fast immer.
		expect(leer / (faelle.length * 3)).toBeLessThan(0.1);
	});

	it('übliche Stunde (6–12, 15 Kinder, drinnen, 60 Min) hat in jeder Phase ein Spiel', () => {
		const e: LastMinuteEingabe = {
			alterVon: 6,
			alterBis: 12,
			kinder: 15,
			ort: 'drinnen',
			minuten: 60,
			abends: false
		};
		for (const saat of [1, 2, 3, 4, 5]) {
			const r = lastMinute(e, spiele, zufallAus(saat));
			expect(r.ok).toBe(true);
			if (r.ok) for (const p of r.phasen) expect(p.spiele.length, p.titel).toBeGreaterThan(0);
		}
	});

	it('nichts passt: freundlich mit Tipps, was man lockern kann', () => {
		const e: LastMinuteEingabe = {
			alterVon: 3,
			alterBis: 4,
			kinder: 2,
			ort: 'drinnen',
			minuten: 15,
			abends: false
		};
		const r = lastMinute(e, spiele.slice(0, 3), zufallAus(1));
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.lockern.join(' ')).toMatch(/Beides|Kinderzahl|Altersspanne|Zeit/);
	});

	it('Neu würfeln tauscht die Spiele einer Phase, die anderen bleiben', () => {
		const e: LastMinuteEingabe = {
			alterVon: 6,
			alterBis: 12,
			kinder: 15,
			ort: 'beides',
			minuten: 60,
			abends: false
		};
		const r = lastMinute(e, spiele, zufallAus(7));
		if (!r.ok) throw new Error('kein Vorschlag');
		const neu = neuWuerfeln(r.phasen, 1, e, spiele, zufallAus(8));
		expect(neu[0]).toEqual(r.phasen[0]);
		expect(neu[2]).toEqual(r.phasen[2]);
		expect(neu[1].spiele).not.toEqual(r.phasen[1].spiele);
		const alle = neu.flatMap((p) => p.spiele);
		expect(new Set(alle).size).toBe(alle.length);
		expect(spielePruefen({ ...e, phasen: neu }, spiele)).toEqual([]);
	});
});
