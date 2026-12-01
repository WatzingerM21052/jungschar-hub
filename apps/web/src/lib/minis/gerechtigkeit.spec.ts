import { describe, expect, it } from 'vitest';
import type { Dienstwoche, Gottesdienst, Mini, Vertretung } from './dienstwochen';
import {
	darfAbhaken,
	durchschnitt,
	einsaetze,
	imAbhakFenster,
	nichtDaText,
	vergleich,
	vertretungsVorschlaege,
	vorschlagGrund,
	zuErfassen,
	type MinisAnwesenheit
} from './gerechtigkeit';

/*
 * Rework P9f1 (Spez. §6): Zählung je Mini, Vertretungsvorschläge und wer
 * abhaken darf. Alle Daten sind erfunden und fest, `jetzt` kommt von außen:
 * Die Tests hängen nicht am echten Datum.
 */
const mini = (id: string, extra: Partial<Mini> = {}): Mini => ({
	id,
	name: id,
	obermini: false,
	...extra
});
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

const w1 = woche('2026-11-01', ['a', 'b', 'c']);
const w2 = woche('2026-11-08', ['d', 'e', 'f']);
const w3 = woche('2026-11-15', ['a', 'b', 'c']);
const g1 = gd('g1', '2026-11-01T09:30');
const g1b = gd('g1b', '2026-11-04T18:30');
const g2 = gd('g2', '2026-11-08T09:30');
const g3 = gd('g3', '2026-11-15T09:30');
const gottesdienste = [g1, g1b, g2, g3];
const JETZT = '2026-11-12T12:00';

describe('Zählung (einsaetze)', () => {
	// P9f2b T0g (vorgezogen aus Task 9): `seit` ersetzt die Archivgrenze.
	it('ein Gottesdienst vor 14 Monaten zählt ohne `seit` nicht, mit `seit: 0000-01-01` schon', () => {
		const alt = woche('2025-09-14', ['a']);
		const galt = gd('g-alt', '2025-09-14T09:30');
		const e = {
			wochen: [alt],
			gottesdienste: [galt],
			vertretungen: [],
			anwesenheiten: [],
			jetzt: JETZT
		};
		expect(einsaetze(e).get('a')).toBeUndefined();
		expect(einsaetze({ ...e, seit: '0000-01-01' }).get('a')).toEqual({
			da: 1,
			nichtDa: 0,
			erfasst: 0
		});
		const extra = { start: '2025-09-20T14:00', minis: ['a'] };
		expect(einsaetze({ ...e, extraDienste: [extra] }).get('a')).toBeUndefined();
		expect(einsaetze({ ...e, seit: '0000-01-01', extraDienste: [extra] }).get('a')?.da).toBe(2);
	});

	it('ohne Erfassung zählt, wer eingeteilt war; künftige Gottesdienste zählen nicht', () => {
		const z = einsaetze({
			wochen: [w1, w2, w3],
			gottesdienste,
			vertretungen: [],
			anwesenheiten: [],
			jetzt: JETZT
		});
		expect(z.get('a')).toEqual({ da: 2, nichtDa: 0, erfasst: 0 });
		expect(z.get('d')).toEqual({ da: 1, nichtDa: 0, erfasst: 0 });
		// g3 liegt nach `jetzt`.
		expect(z.get('a')?.da).toBe(2);
	});

	it('mit Erfassung zählt, wer da war, auch wer nicht eingeteilt war', () => {
		const z = einsaetze({
			wochen: [w1, w2],
			gottesdienste,
			vertretungen: [],
			anwesenheiten: [erfasst(g1, w1, ['a', 'b', 'd'])],
			jetzt: JETZT
		});
		expect(z.get('a')).toEqual({ da: 2, nichtDa: 0, erfasst: 1 });
		expect(z.get('c')).toEqual({ da: 1, nichtDa: 1, erfasst: 1 });
		// d war zusätzlich da und in der eigenen Woche eingeteilt.
		expect(z.get('d')).toEqual({ da: 2, nichtDa: 0, erfasst: 1 });
	});

	it('bestätigte Vertretungen zählen für den, der einspringt', () => {
		const v: Vertretung = {
			id: 'v1',
			dienstwocheId: w2.id,
			gottesdienstId: g2.id,
			von: 'd',
			uebernimmt: 'a',
			bestaetigt: true
		};
		const z = einsaetze({
			wochen: [w2],
			gottesdienste,
			vertretungen: [v],
			anwesenheiten: [],
			jetzt: JETZT
		});
		expect(z.get('a')?.da).toBe(1);
		expect(z.get('d')).toBeUndefined();
		// Unbestätigt zählt der Plan.
		const offen = einsaetze({
			wochen: [w2],
			gottesdienste,
			vertretungen: [{ ...v, bestaetigt: false }],
			anwesenheiten: [],
			jetzt: JETZT
		});
		expect(offen.get('d')?.da).toBe(1);
		expect(offen.get('a')).toBeUndefined();
	});

	it('Wochen für alle zählen nur mit Erfassung', () => {
		const alle = woche('2026-11-08', [], { alle: true });
		const ohne = einsaetze({
			wochen: [alle],
			gottesdienste,
			vertretungen: [],
			anwesenheiten: [],
			jetzt: JETZT
		});
		expect(ohne.size).toBe(0);
		const mit = einsaetze({
			wochen: [alle],
			gottesdienste,
			vertretungen: [],
			anwesenheiten: [erfasst(g2, alle, ['a', 'e'])],
			jetzt: JETZT
		});
		expect(mit.get('a')).toEqual({ da: 1, nichtDa: 0, erfasst: 1 });
		expect(mit.get('b')).toBeUndefined();
	});

	it('nur die letzten 12 Monate; unveröffentlichte Wochen zählen nicht', () => {
		const alt = woche('2025-11-02', ['a']);
		const gAlt = gd('g-alt', '2025-11-02T09:30');
		const gGrenze = gd('g-grenze', '2025-11-12T09:30');
		const grenzWoche = woche('2025-11-09', ['b']);
		const entwurf = woche('2026-11-01', ['x'], { veroeffentlicht: false });
		const z = einsaetze({
			wochen: [alt, grenzWoche, entwurf],
			gottesdienste: [gAlt, gGrenze, g1],
			vertretungen: [],
			anwesenheiten: [],
			jetzt: JETZT
		});
		expect(z.get('a')).toBeUndefined();
		// Genau 12 Monate vor dem 12.11.2026 zählt noch.
		expect(z.get('b')?.da).toBe(1);
		expect(z.get('x')).toBeUndefined();
	});

	it('P9f2a: vergangene bestätigte Extra-Dienste zählen als Dienst, kommende nicht', () => {
		const z = einsaetze({
			wochen: [],
			gottesdienste: [],
			vertretungen: [],
			anwesenheiten: [],
			jetzt: '2026-11-18T12:00',
			extraDienste: [
				{ start: '2026-10-30T10:00', minis: ['k-a', 'k-b'] },
				{ start: '2026-11-28T14:00', minis: ['k-a'] },
				{ start: '2025-10-01T10:00', minis: ['k-a'] } // vor der Archivgrenze
			]
		});
		expect(z.get('k-a')).toEqual({ da: 1, nichtDa: 0, erfasst: 0 });
		expect(z.get('k-b')?.da).toBe(1);
	});
});

describe('Vergleich mit dem Schnitt', () => {
	it('unter 75 % seltener, über 125 % öfter, sonst im Schnitt', () => {
		expect(vergleich(7, 10)).toBe('seltener');
		expect(vergleich(7.5, 10)).toBe('schnitt');
		expect(vergleich(12.5, 10)).toBe('schnitt');
		expect(vergleich(13, 10)).toBe('oefter');
		expect(vergleich(0, 0)).toBe('schnitt');
	});
	it('der Schnitt zählt nur fixe Minis', () => {
		const minis = [mini('a'), mini('b'), mini('n', { inVorbereitung: true })];
		expect(durchschnitt(new Map([['a', 4]]), minis)).toBe(2);
	});
	it('Texte', () => {
		expect(nichtDaText(2)).toBe('2× nicht da');
		expect(vorschlagGrund({ vergleich: 'seltener', dienste: 6 })).toBe('seltener dran · 6 Dienste');
		expect(vorschlagGrund({ vergleich: 'schnitt', dienste: 1 })).toBe('im Schnitt · 1 Dienst');
	});
});

describe('Vertretungsvorschläge', () => {
	const minis = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => mini(id));
	const davor = woche('2026-11-22', ['a', 'b']);
	const dieWoche = woche('2026-11-29', ['c', 'd']);
	const danach = woche('2026-12-06', ['e']);
	const g = gd('g-v', '2026-11-29T09:30');
	const v: Vertretung = {
		id: 'v',
		dienstwocheId: dieWoche.id,
		gottesdienstId: g.id,
		von: 'c',
		bestaetigt: false
	};
	const basis = {
		vertretung: v,
		minis: [...minis, mini('n', { inVorbereitung: true })],
		woche: dieWoche,
		gottesdienst: g,
		vertretungen: [v],
		wochen: [davor, dieWoche, danach]
	};

	it('wenigste Dienste zuerst, dann wer davor und danach frei ist, dann der Name', () => {
		const zaehlung = new Map([
			['a', 1],
			['b', 5],
			['e', 1],
			['f', 1],
			['g', 3],
			['h', 3]
		]);
		const v3 = vertretungsVorschlaege({ ...basis, zaehlung });
		// f ist frei (1 Dienst), a und e sind nebenan eingeteilt (auch 1).
		expect(v3.map((x) => x.miniId)).toEqual(['f', 'a', 'e']);
		expect(v3[0]).toMatchObject({ dienste: 1 });
	});

	it('schließt aus, wer nicht kann oder schon dient; nie „in Vorbereitung“', () => {
		const zaehlung = new Map<string, number>();
		const alle = vertretungsVorschlaege({
			...basis,
			zaehlung,
			anzahl: 20,
			zeitraeume: [{ miniId: 'h', von: '2026-11-29', bis: '2026-11-29' }]
		});
		const ids = alle.map((x) => x.miniId);
		expect(ids).not.toContain('c'); // hat sich abgemeldet
		expect(ids).not.toContain('d'); // dient schon
		expect(ids).not.toContain('h'); // kann an dem Tag nicht
		expect(ids).not.toContain('n'); // in Vorbereitung
		expect(ids).toHaveLength(5);
	});

	it('höchstens drei, mit Vergleich zum Schnitt', () => {
		const zaehlung = new Map(minis.map((m) => [m.id, 4]));
		zaehlung.set('g', 0);
		const v3 = vertretungsVorschlaege({ ...basis, zaehlung });
		expect(v3).toHaveLength(3);
		expect(v3[0]).toEqual({ miniId: 'g', dienste: 0, vergleich: 'seltener' });
		expect(v3[1].vergleich).toBe('schnitt');
	});
});

describe('Wer darf abhaken (darfAbhaken)', () => {
	const ober = woche('2026-11-15', ['o', 'a', 'b']);
	const g = gd('g-o', '2026-11-15T09:30');
	const basis = { woche: ober, gottesdienst: g, vertretungen: [], anwesenheiten: [] };
	const obermini = { art: 'obermini' as const, oberminis: ['o'] };

	it('erst ab Beginn, nur in veröffentlichten Wochen', () => {
		const leitung = { art: 'leitung' as const };
		expect(darfAbhaken({ ...basis, wer: leitung, jetzt: '2026-11-15T09:29' })).toBe(false);
		expect(darfAbhaken({ ...basis, wer: leitung, jetzt: '2026-11-15T09:30' })).toBe(true);
		expect(
			darfAbhaken({
				...basis,
				woche: { ...ober, veroeffentlicht: false },
				wer: leitung,
				jetzt: '2026-11-16T10:00'
			})
		).toBe(false);
		// Gottesdienst außerhalb der Woche.
		expect(
			darfAbhaken({
				...basis,
				gottesdienst: gd('g-x', '2026-11-22T09:30'),
				wer: leitung,
				jetzt: '2026-11-23T10:00'
			})
		).toBe(false);
	});

	it('Leitung immer im Archivzeitraum, auch korrigieren', () => {
		const leitung = { art: 'leitung' as const };
		const schon = [erfasst(g, ober, ['o'])];
		expect(
			darfAbhaken({ ...basis, anwesenheiten: schon, wer: leitung, jetzt: '2027-03-01T10:00' })
		).toBe(true);
		expect(darfAbhaken({ ...basis, wer: leitung, jetzt: '2027-11-16T10:00' })).toBe(false);
	});

	it('Obermini nur, wenn eingeteilt, binnen 7 Tagen und noch nicht erfasst', () => {
		expect(darfAbhaken({ ...basis, wer: obermini, jetzt: '2026-11-15T11:00' })).toBe(true);
		// Ganze Tage: bis zum Ende des 7. Tags danach.
		expect(darfAbhaken({ ...basis, wer: obermini, jetzt: '2026-11-22T23:59' })).toBe(true);
		expect(darfAbhaken({ ...basis, wer: obermini, jetzt: '2026-11-23T00:00' })).toBe(false);
		expect(
			darfAbhaken({
				...basis,
				anwesenheiten: [erfasst(g, ober, ['o'])],
				wer: obermini,
				jetzt: '2026-11-15T11:00'
			})
		).toBe(false);
	});

	it('fremder Obermini nein, Nicht-Obermini nein, abgegebener Dienst nein', () => {
		expect(
			darfAbhaken({
				...basis,
				wer: { art: 'obermini', oberminis: ['fremd'] },
				jetzt: '2026-11-15T11:00'
			})
		).toBe(false);
		expect(
			darfAbhaken({ ...basis, wer: { art: 'obermini', oberminis: [] }, jetzt: '2026-11-15T11:00' })
		).toBe(false);
		const abgegeben: Vertretung = {
			id: 'v',
			dienstwocheId: ober.id,
			gottesdienstId: g.id,
			von: 'o',
			uebernimmt: 'x',
			bestaetigt: true
		};
		expect(
			darfAbhaken({ ...basis, vertretungen: [abgegeben], wer: obermini, jetzt: '2026-11-15T11:00' })
		).toBe(false);
	});

	it('Woche für alle: Obermini nie (niemand eigens eingeteilt), Leitung schon', () => {
		const alle = woche('2026-11-15', [], { alle: true });
		expect(darfAbhaken({ ...basis, woche: alle, wer: obermini, jetzt: '2026-11-15T11:00' })).toBe(
			false
		);
		expect(
			darfAbhaken({ ...basis, woche: alle, wer: { art: 'leitung' }, jetzt: '2026-11-15T11:00' })
		).toBe(true);
	});
});

describe('„Wer war da?“ in „Bitte erledigen“ (zuErfassen)', () => {
	it('nur im Fenster von 7 Tagen, ohne Erfassung, nach Beginn', () => {
		const liste = zuErfassen({
			wochen: [w1, w2, w3],
			gottesdienste,
			anwesenheiten: [erfasst(g1b, w1, ['a'])],
			jetzt: '2026-11-09T08:00'
		});
		// g1 (1.11.) ist seit dem 9.11. zu alt, g1b erfasst, g3 kommt erst.
		expect(liste.map((x) => x.gottesdienst.id)).toEqual(['g2']);
		expect(liste[0].woche.id).toBe(w2.id);
	});
	it('das Fenster schließt die Lücke von 7 Tagen und ein paar Stunden', () => {
		expect(imAbhakFenster(gd('x', '2026-10-25T09:30'), '2026-11-01T13:00')).toBe(true);
		expect(imAbhakFenster(gd('x', '2026-10-25T09:30'), '2026-11-02T00:00')).toBe(false);
	});
});
