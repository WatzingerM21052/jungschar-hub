import { describe, expect, it } from 'vitest';
import type { PlanGottesdienst } from '../demo/minis';
import type { Dienstwoche, Vertretung } from './dienstwochen';
import { dran } from './dran';
import {
	oberminisDerWoche,
	VOR_DIENST_MAX,
	VOR_DIENST_STANDARD,
	vorDemDienst,
	vorDienstFehler,
	vorDienstText
} from './vordienst';

const w = (beginn: string, minis: string[], mehr: Partial<Dienstwoche> = {}): Dienstwoche => ({
	id: `dw-${beginn}`,
	beginn,
	minis,
	veroeffentlicht: true,
	...mehr
});
const g = (id: string, start: string): PlanGottesdienst => ({
	id,
	start,
	titel: 'Pfarrgottesdienst',
	ort: 'Pfarrkirche'
});
// 22.11., 29.11. und 6.12.2026 sind Sonntage.
const gottesdienste = [
	g('g1', '2026-11-22T09:30'),
	g('g2', '2026-11-26T19:00'),
	g('g3', '2026-11-29T09:30'),
	g('g4', '2026-12-06T09:30'),
	g('g5', '2026-12-20T09:30')
];
const wochen = [
	w('2026-11-22', ['k-elias', 'k-hannah']),
	w('2026-11-29', ['k-jonas']),
	w('2026-12-06', ['k-elias'])
];
const minis = [
	{ id: 'k-elias', obermini: true },
	{ id: 'k-hannah', obermini: true },
	{ id: 'k-jonas', obermini: false }
];
const vertretung = (mehr: Partial<Vertretung>): Vertretung => ({
	id: 'v1',
	dienstwocheId: 'dw-2026-11-29',
	gottesdienstId: 'g3',
	von: 'k-jonas',
	uebernimmt: 'k-elias',
	bestaetigt: true,
	...mehr
});
const e = (jetzt: string, mehr: Partial<Parameters<typeof vorDemDienst>[0]> = {}) =>
	vorDemDienst({ wochen, gottesdienste, vertretungen: [], miniIds: ['k-elias'], jetzt, ...mehr });

describe('Karte „Vor dem Dienst“ (P9f2b §1.2)', () => {
	it('ab dem Sonntag vor der Dienstwoche bis zum Beginn ihres letzten Gottesdienstes', () => {
		expect(e('2026-11-14T12:00')).toBeUndefined();
		expect(e('2026-11-15T08:00')?.woche.beginn).toBe('2026-11-22');
		expect(e('2026-11-26T18:59')?.woche.beginn).toBe('2026-11-22');
		// Nach dem letzten Gottesdienst („Geschafft“) ist die Karte weg …
		expect(e('2026-11-26T19:00')).toBeUndefined();
		// … und kommt ab dem Sonntag vor der nächsten eigenen Woche wieder.
		expect(e('2026-11-29T10:00')?.woche.beginn).toBe('2026-12-06');
		expect(e('2026-12-06T09:30')).toBeUndefined();
	});
	it('dieselbe Woche wie die Dienst-Karte (`dran`), auch bei bestätigter Vertretung davor', () => {
		const vertretungen = [vertretung({})];
		for (const jetzt of ['2026-11-29T08:00', '2026-11-30T12:00']) {
			const d = dran({ wochen, gottesdienste, vertretungen, miniIds: ['k-elias'], jetzt });
			const v = e(jetzt, { vertretungen });
			expect(d.zustand).toBe('davor');
			if (d.zustand !== 'davor') throw new Error('falscher Zustand');
			expect(v?.woche.id).toBe(d.woche.id);
			expect(v?.woche.beginn).toBe('2026-12-06');
		}
	});
	it('nur eigene Kinder der Woche; Woche für alle: alle eigenen; Entwurf zählt nicht', () => {
		expect(e('2026-11-20T12:00', { miniIds: ['k-elias', 'k-mia'] })?.minis).toEqual(['k-elias']);
		expect(
			e('2026-12-14T12:00', {
				wochen: [w('2026-12-20', [], { alle: true })],
				miniIds: ['k-elias', 'k-mia']
			})?.minis
		).toEqual(['k-elias', 'k-mia']);
		expect(
			e('2026-11-20T12:00', { wochen: [w('2026-11-22', ['k-elias'], { veroeffentlicht: false })] })
		).toBeUndefined();
	});
	it('wer alle Gottesdienste der Woche abgegeben hat, bekommt keine Karte (K9)', () => {
		const vertretungen = ['g1', 'g2'].map((gid, i) =>
			vertretung({
				id: `v${i}`,
				dienstwocheId: 'dw-2026-11-22',
				gottesdienstId: gid,
				von: 'k-elias',
				uebernimmt: 'k-jonas'
			})
		);
		expect(e('2026-11-20T12:00', { vertretungen })).toBeUndefined();
		// Hannah dient weiter; Elias steht nicht mehr als Obermini auf der Karte.
		const h = e('2026-11-20T12:00', { vertretungen, miniIds: ['k-hannah'] });
		expect(h?.minis).toEqual(['k-hannah']);
		expect(oberminisDerWoche(h!, minis)).toEqual(['k-hannah']);
	});
	it('Text: Standard ohne eigenen Text, höchstens 300 Zeichen', () => {
		expect(vorDienstText(null)).toBe(VOR_DIENST_STANDARD);
		expect(vorDienstText('   ')).toBe(VOR_DIENST_STANDARD);
		expect(vorDienstText(' Bitte pünktlich. ')).toBe('Bitte pünktlich.');
		expect(vorDienstFehler('x'.repeat(VOR_DIENST_MAX))).toBeNull();
		expect(vorDienstFehler('x'.repeat(VOR_DIENST_MAX + 1))).toBe('Höchstens 300 Zeichen.');
	});
	it('Oberminis der Woche: nur eingeteilte; Woche für alle: keine', () => {
		const ohne = (x: { woche: Dienstwoche; dienende: string[] }) => oberminisDerWoche(x, minis);
		expect(
			ohne({ woche: w('2026-11-22', ['k-jonas', 'k-hannah']), dienende: ['k-jonas', 'k-hannah'] })
		).toEqual(['k-hannah']);
		expect(ohne({ woche: w('2026-12-20', [], { alle: true }), dienende: [] })).toEqual([]);
	});
});
