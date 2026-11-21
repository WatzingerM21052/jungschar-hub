import { describe, expect, it } from 'vitest';
import type { Dienstwoche } from './dienstwochen';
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
const wochen = [
	w('2026-11-22', ['k-elias', 'k-hannah']),
	w('2026-11-29', ['k-jonas']),
	w('2026-12-06', ['k-elias'])
];

describe('Karte „Vor dem Dienst“ (P9f2b §1.2)', () => {
	it('sichtbar ab dem Sonntag vor der Dienstwoche bis zu ihrem Samstag', () => {
		const e = { wochen, vertretungen: [], miniIds: ['k-elias'] };
		expect(vorDemDienst({ ...e, heute: '2026-11-14' })).toBeUndefined();
		expect(vorDemDienst({ ...e, heute: '2026-11-15' })?.woche.beginn).toBe('2026-11-22');
		expect(vorDemDienst({ ...e, heute: '2026-11-28' })?.woche.beginn).toBe('2026-11-22');
		expect(vorDemDienst({ ...e, heute: '2026-11-29' })?.woche.beginn).toBe('2026-12-06');
		expect(vorDemDienst({ ...e, heute: '2026-12-13' })).toBeUndefined();
	});
	it('nur eigene Kinder der Woche; Woche für alle: alle eigenen; Entwurf zählt nicht', () => {
		expect(
			vorDemDienst({ wochen, vertretungen: [], miniIds: ['k-elias', 'k-mia'], heute: '2026-11-20' })
				?.minis
		).toEqual(['k-elias']);
		expect(
			vorDemDienst({
				wochen: [w('2026-12-20', [], { alle: true })],
				vertretungen: [],
				miniIds: ['k-elias', 'k-mia'],
				heute: '2026-12-14'
			})?.minis
		).toEqual(['k-elias', 'k-mia']);
		expect(
			vorDemDienst({
				wochen: [w('2026-11-22', ['k-elias'], { veroeffentlicht: false })],
				vertretungen: [],
				miniIds: ['k-elias'],
				heute: '2026-11-20'
			})
		).toBeUndefined();
	});
	it('bestätigte Vertretung zählt als eigene Woche, die früheste gewinnt', () => {
		const v = [
			{
				id: 'v1',
				dienstwocheId: 'dw-2026-11-29',
				gottesdienstId: 'g1',
				von: 'k-jonas',
				uebernimmt: 'k-elias',
				bestaetigt: true
			}
		];
		const r = vorDemDienst({ wochen, vertretungen: v, miniIds: ['k-elias'], heute: '2026-11-29' });
		expect(r?.woche.beginn).toBe('2026-11-29');
		expect(r?.minis).toEqual(['k-elias']);
		expect(
			vorDemDienst({
				wochen,
				vertretungen: [{ ...v[0], bestaetigt: false }],
				miniIds: ['k-elias'],
				heute: '2026-11-29'
			})?.woche.beginn
		).toBe('2026-12-06');
	});
	it('Text: Standard ohne eigenen Text, höchstens 300 Zeichen', () => {
		expect(vorDienstText(null)).toBe(VOR_DIENST_STANDARD);
		expect(vorDienstText('   ')).toBe(VOR_DIENST_STANDARD);
		expect(vorDienstText(' Bitte pünktlich. ')).toBe('Bitte pünktlich.');
		expect(vorDienstFehler('x'.repeat(VOR_DIENST_MAX))).toBeNull();
		expect(vorDienstFehler('x'.repeat(VOR_DIENST_MAX + 1))).toBe('Höchstens 300 Zeichen.');
	});
	it('Oberminis der Woche: nur eingeteilte; Woche für alle: keine', () => {
		const minis = [
			{ id: 'k-elias', obermini: true },
			{ id: 'k-hannah', obermini: true },
			{ id: 'k-jonas', obermini: false }
		];
		expect(oberminisDerWoche({ minis: ['k-jonas', 'k-hannah'] }, minis)).toEqual(['k-hannah']);
		expect(oberminisDerWoche({ minis: [], alle: true }, minis)).toEqual([]);
	});
});
