import { describe, expect, it } from 'vitest';
import type { Dienstwoche, Gottesdienst, Vertretung } from './dienstwochen';
import { einsaetze, type MinisAnwesenheit } from './gerechtigkeit';
import { dranText, zuletztDran } from './zuletzt';

/*
 * „Zuletzt dran“ auf den Mini-Karten (P9f2c Nachschliff, ersetzt das
 * Wochenband): letzter erbrachter Dienst nach denselben Regeln wie die
 * Zählung „N Dienste in 12 Monaten“ (`einsaetze`), dazu der nächste geplante.
 * Alle Daten sind erfunden und fest, `jetzt` kommt von außen.
 */
const woche = (beginn: string, minis: string[], extra: Partial<Dienstwoche> = {}): Dienstwoche => ({
	id: `dw-${beginn}`,
	beginn,
	minis,
	veroeffentlicht: true,
	...extra
});
const gd = (id: string, start: string): Gottesdienst => ({ id, start, titel: 'Pfarrgottesdienst' });
const erfasst = (g: Gottesdienst, w: Dienstwoche, da: string[]): MinisAnwesenheit => ({
	gottesdienstId: g.id,
	dienstwocheId: w.id,
	da,
	erfasstVon: 'leitung',
	erfasstAm: `${g.start.slice(0, 10)}T12:00`
});

const w1 = woche('2026-11-01', ['a', 'b']);
const w2 = woche('2026-11-08', ['c']);
const w3 = woche('2026-11-15', ['a', 'c']);
const g1 = gd('g1', '2026-11-01T09:30');
const g1b = gd('g1b', '2026-11-04T18:30');
const g2 = gd('g2', '2026-11-08T09:30');
const g3 = gd('g3', '2026-11-15T09:30');
const gottesdienste = [g1, g1b, g2, g3];
const JETZT = '2026-11-12T12:00';
const basis = {
	wochen: [w1, w2, w3],
	gottesdienste,
	vertretungen: [] as Vertretung[],
	anwesenheiten: [] as MinisAnwesenheit[],
	jetzt: JETZT
};

describe('zuletztDran', () => {
	it('letzter vergangener Dienst und nächster geplanter je Mini', () => {
		const z = zuletztDran(basis);
		expect(z.get('a')).toEqual({ zuletzt: '2026-11-04T18:30', naechster: '2026-11-15T09:30' });
		expect(z.get('c')).toEqual({ zuletzt: '2026-11-08T09:30', naechster: '2026-11-15T09:30' });
		expect(z.get('b')).toEqual({ zuletzt: '2026-11-04T18:30', naechster: undefined });
	});

	it('Mini ohne Dienst fehlt in der Karte', () => {
		expect(zuletztDran(basis).has('x')).toBe(false);
	});

	it('nur veröffentlichte Wochen; Wochen für alle zählen nur mit Erfassung', () => {
		const z = zuletztDran({
			...basis,
			wochen: [
				woche('2026-11-01', ['a'], { veroeffentlicht: false }),
				woche('2026-11-08', ['c'], { alle: true })
			],
			anwesenheiten: []
		});
		expect(z.has('a')).toBe(false);
		expect(z.has('c')).toBe(false);
	});

	it('mit Erfassung zählt nur, wer da war (auch nicht Eingeteilte)', () => {
		const z = zuletztDran({
			...basis,
			wochen: [w1, w3],
			anwesenheiten: [erfasst(g1, w1, ['a', 'y']), erfasst(g1b, w1, ['y'])]
		});
		expect(z.get('a')?.zuletzt).toBe('2026-11-01T09:30');
		expect(z.get('b')).toBeUndefined();
		expect(z.get('y')?.zuletzt).toBe('2026-11-04T18:30');
	});

	it('bestätigte Vertretung: wer einspringt, dient; wer vertreten wird, nicht', () => {
		const v: Vertretung = {
			id: 'v1',
			dienstwocheId: w3.id,
			gottesdienstId: g3.id,
			von: 'a',
			uebernimmt: 'b',
			bestaetigt: true
		};
		const z = zuletztDran({ ...basis, vertretungen: [v] });
		expect(z.get('a')?.naechster).toBeUndefined();
		expect(z.get('b')?.naechster).toBe('2026-11-15T09:30');
	});

	it('Extra-Dienste: vergangene zählen als zuletzt, künftige als nächster', () => {
		const z = zuletztDran({
			...basis,
			extraDienste: [
				{ start: '2026-11-10T16:00', minis: ['a'] },
				{ start: '2026-11-13T16:00', minis: ['c'] }
			]
		});
		expect(z.get('a')?.zuletzt).toBe('2026-11-10T16:00');
		expect(z.get('c')?.naechster).toBe('2026-11-13T16:00');
	});

	it('ohne Archivgrenze: auch ein Dienst vor 14 Monaten ist „zuletzt dran“', () => {
		const alt = woche('2025-09-14', ['a']);
		const z = zuletztDran({
			...basis,
			wochen: [alt],
			gottesdienste: [gd('g-alt', '2025-09-14T09:30')]
		});
		expect(z.get('a')?.zuletzt).toBe('2025-09-14T09:30');
	});

	it('passt zur Zählung: Datum genau dann, wenn einsaetze Dienste zählt', () => {
		const e = {
			...basis,
			anwesenheiten: [erfasst(g1, w1, ['a', 'y']), erfasst(g2, w2, [])],
			extraDienste: [{ start: '2026-11-10T16:00', minis: ['z'] }],
			seit: '0000-01-01'
		};
		const zaehlung = einsaetze(e);
		const dran = zuletztDran(e);
		for (const id of ['a', 'b', 'c', 'y', 'z', 'x'])
			expect(!!dran.get(id)?.zuletzt, id).toBe((zaehlung.get(id)?.da ?? 0) > 0);
	});
});

describe('dranText', () => {
	// Geschützte Leerzeichen zum Lesen als normale zeigen.
	const lesbar = (t: string) => t.replaceAll('\u00a0', ' ');
	const tag = (iso: string) => `T${iso.slice(8, 10)}`;
	it('zuletzt und nächster', () => {
		expect(
			lesbar(dranText({ zuletzt: '2026-11-15T09:30', naechster: '2026-11-29T09:30' }, tag))
		).toBe('Zuletzt dran: T15 · nächster: T29');
	});
	it('nur zuletzt', () => {
		expect(lesbar(dranText({ zuletzt: '2026-11-15T09:30' }, tag))).toBe('Zuletzt dran: T15');
	});
	it('noch nie, aber geplant', () => {
		expect(lesbar(dranText({ naechster: '2026-11-29T09:30' }, tag))).toBe(
			'Noch kein Dienst · nächster: T29'
		);
	});
	it('nichts', () => {
		expect(lesbar(dranText(undefined, tag))).toBe('Noch kein Dienst');
	});
});
