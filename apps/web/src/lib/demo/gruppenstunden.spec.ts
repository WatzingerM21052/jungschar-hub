import { describe, expect, it } from 'vitest';
import {
	filterGruppenstunden,
	gruppenstundenMitSpiel,
	phasenMinuten,
	startGruppenstunden as alle
} from './gruppenstunden';
import { spiele } from './spiele';

const ids = (liste: { id: string }[]) => liste.map((g) => g.id);

describe('Gruppenstunden und Basteln (Ausbau 13.12.)', () => {
	it('eindeutige IDs und Titel, kurze Sätze, beide Arten vorhanden', () => {
		expect(new Set(ids(alle)).size).toBe(alle.length);
		expect(new Set(alle.map((g) => g.titel)).size).toBe(alle.length);
		expect(alle.filter((g) => g.art === 'gruppenstunde').length).toBeGreaterThanOrEqual(12);
		expect(alle.filter((g) => g.art === 'basteln').length).toBeGreaterThanOrEqual(6);
		for (const g of alle) {
			expect(g.kurz.length).toBeLessThanOrEqual(70);
			expect(g.titel.length).toBeLessThanOrEqual(40);
			expect(g.alterVon).toBeLessThanOrEqual(g.alterBis);
			expect(g.phasen.length).toBeGreaterThan(0);
		}
	});

	it('jedes verlinkte Spiel gibt es in der Spielesammlung', () => {
		const vorhanden = new Set(ids(spiele));
		for (const g of alle)
			for (const p of g.phasen)
				for (const s of p.spiele ?? []) expect(vorhanden.has(s), `${g.id} → ${s}`).toBe(true);
	});

	it('die Phasen ergeben die angegebene Dauer', () => {
		for (const g of alle) expect(phasenMinuten(g), g.id).toBe(g.dauer);
	});

	it('filtert nach Suche, Art, Zeit im Jahr und Alter', () => {
		expect(ids(filterGruppenstunden(alle, { suche: 'KRIPPE' }))).toContain('gs-krippe');
		expect(filterGruppenstunden(alle, { art: 'basteln' }).every((g) => g.art === 'basteln')).toBe(
			true
		);
		expect(filterGruppenstunden(alle, { zeit: 'advent' }).every((g) => g.zeit === 'advent')).toBe(
			true
		);
		for (const g of filterGruppenstunden(alle, { alter: 13 }))
			expect(g.alterVon <= 13 && g.alterBis >= 13).toBe(true);
	});

	it('findet die Gruppenstunden, in denen ein Spiel vorkommt', () => {
		expect(ids(gruppenstundenMitSpiel(alle, 'licht-weitergeben'))).toEqual(
			expect.arrayContaining(['gs-advent-warten', 'gs-ostern'])
		);
		expect(gruppenstundenMitSpiel(alle, 'gibt-es-nicht')).toEqual([]);
	});
});

describe('Gruppenstunde speichern (Ausbau 13.12.)', () => {
	it('doppelte Materialzeilen fallen weg, Dauer ist die Summe der Phasen', async () => {
		const { demo, demoZuruecksetzen, gruppenstundeSpeichern } = await import('./zustand.svelte');
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		const id = gruppenstundeSpeichern({
			titel: ' Test ',
			kurz: '',
			art: 'basteln',
			zeit: 'ganzjaehrig',
			alterVon: 9,
			alterBis: 6,
			ziel: '',
			material: ['Schere', ' Schere', ''],
			phasen: [
				{ titel: 'A', minuten: 10, text: '' },
				{ titel: '', minuten: 5, text: '' }
			],
			dauer: 0
		})!;
		const g = demo.gruppenstunden.find((x) => x.id === id)!;
		expect(g.material).toEqual(['Schere']);
		expect(g.phasen).toHaveLength(1);
		expect(g.dauer).toBe(10);
		expect([g.alterVon, g.alterBis]).toEqual([6, 9]);
	});
});
