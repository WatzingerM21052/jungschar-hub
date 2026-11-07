import { describe, expect, it } from 'vitest';
import type { Einteilung, Kind, Person, Stufe, Verwaltungsgruppe } from './modell';
import {
	darfKindSehen,
	eigeneGruppenIds,
	hatGlRecht,
	istAdmin,
	istEingeschraenkt,
	istVerwaltung,
	leitungsWerkzeuge,
	sichtbareGruppen,
	teamDarfKind
} from './rechte';
import { startPersonen } from '../demo/verwaltung';

const gl: Person = { id: 'p-gl', name: 'Gina', stufe: 'gl' };
const verantwortlich: Person = { id: 'p-v', name: 'Vera', stufe: 'verantwortlich' };
const admin: Person = { id: 'p-a', name: 'Ada', stufe: 'admin', ursprung: true };

const gruppen: Verwaltungsgruppe[] = [
	{ id: 'a', name: 'A', alterVon: 8, alterBis: 10, leitung: ['p-gl'] },
	{ id: 'b', name: 'B', alterVon: 6, alterBis: 7, leitung: ['p-x'] }
];

const kind = (id: string, gruppenIds: string[], status: Kind['status'] = 'aktiv'): Kind => ({
	id,
	vorname: id,
	nachname: 'Test',
	geburtsdatum: '2017-03-14',
	gruppen: gruppenIds,
	status,
	erlaubnisse: {},
	abholung: [],
	notfall: {
		kontakte: [{ name: 'Mama Test', beziehung: 'Mama', telefon: '0000 000 00 01' }],
		allergene: []
	},
	vorschlaege: [],
	eltern: [],
	einwilligung: {}
});

describe('Rechte: Positivliste istVerwaltung/istAdmin', () => {
	it('istVerwaltung: nur Verantwortliche und Admin, nicht GL oder eine unbekannte Stufe', () => {
		expect(istVerwaltung(gl)).toBe(false);
		expect(istVerwaltung(verantwortlich)).toBe(true);
		expect(istVerwaltung(admin)).toBe(true);
		expect(istVerwaltung({ id: 'p-x', name: 'X', stufe: 'irgendwas' as Stufe })).toBe(false);
	});

	it('istAdmin: nur Admin', () => {
		expect(istAdmin(gl)).toBe(false);
		expect(istAdmin(verantwortlich)).toBe(false);
		expect(istAdmin(admin)).toBe(true);
	});
});

describe('Rechte: Gruppen', () => {
	it('kennt die eigenen Gruppen einer GL', () => {
		expect(eigeneGruppenIds(gl, gruppen)).toEqual(['a']);
	});

	it('zeigt der GL nur die eigenen, Verantwortlichen und Admin alle Gruppen', () => {
		expect(sichtbareGruppen(gl, gruppen).map((g) => g.id)).toEqual(['a']);
		expect(sichtbareGruppen(verantwortlich, gruppen).map((g) => g.id)).toEqual(['a', 'b']);
		expect(sichtbareGruppen(admin, gruppen).map((g) => g.id)).toEqual(['a', 'b']);
	});

	it('eine unbekannte Stufe ohne eigene Gruppe sieht keine Gruppe (Positivliste, nicht „alles außer GL“)', () => {
		const fremd: Person = { id: 'p-fremd', name: 'Fremd', stufe: 'irgendwas' as Stufe };
		expect(sichtbareGruppen(fremd, gruppen)).toEqual([]);
	});
});

describe('Rechte: Kind sehen (Spez. §1)', () => {
	const ohne: Einteilung[] = [];

	it('GL sieht Kinder der eigenen Gruppe', () => {
		expect(darfKindSehen(gl, kind('k1', ['a']), gruppen, ohne, '2026-10-17')).toBe(true);
	});

	it('GL sieht Kinder, die auch in der eigenen Gruppe sind', () => {
		expect(darfKindSehen(gl, kind('k2', ['b', 'a']), gruppen, ohne, '2026-10-17')).toBe(true);
	});

	it('GL sieht keine fremden Kinder', () => {
		expect(darfKindSehen(gl, kind('k3', ['b']), gruppen, ohne, '2026-10-17')).toBe(false);
	});

	it('GL sieht fremde Kinder nur während einer Einteilung', () => {
		const lager: Einteilung[] = [
			{ id: 'e1', personId: 'p-gl', kinder: ['k3'], von: '2027-07-12', bis: '2027-07-18' }
		];
		const k = kind('k3', ['b']);
		expect(darfKindSehen(gl, k, gruppen, lager, '2027-07-11')).toBe(false);
		expect(darfKindSehen(gl, k, gruppen, lager, '2027-07-12')).toBe(true);
		expect(darfKindSehen(gl, k, gruppen, lager, '2027-07-18')).toBe(true);
		expect(darfKindSehen(gl, k, gruppen, lager, '2027-07-19')).toBe(false);
	});

	it('Einteilungen anderer Personen zählen nicht', () => {
		const fremd: Einteilung[] = [
			{ id: 'e2', personId: 'p-anders', kinder: ['k3'], von: '2026-01-01', bis: '2026-12-31' }
		];
		expect(darfKindSehen(gl, kind('k3', ['b']), gruppen, fremd, '2026-10-17')).toBe(false);
	});

	it('GL sieht gesperrte Kinder nicht mehr, auch in der eigenen Gruppe', () => {
		expect(darfKindSehen(gl, kind('k4', ['a'], 'gesperrt'), gruppen, ohne, '2026-10-17')).toBe(
			false
		);
	});

	it('Verantwortliche und Admin sehen alle Kinder, auch gesperrte', () => {
		const k = kind('k5', ['b'], 'gesperrt');
		expect(darfKindSehen(verantwortlich, k, gruppen, ohne, '2026-10-17')).toBe(true);
		expect(darfKindSehen(admin, k, gruppen, ohne, '2026-10-17')).toBe(true);
	});

	it('eine unbekannte Stufe ohne eigene Gruppe sieht kein Kind (Positivliste, nicht „alles außer GL“)', () => {
		const fremd: Person = { id: 'p-fremd', name: 'Fremd', stufe: 'irgendwas' as Stufe };
		expect(darfKindSehen(fremd, kind('k6', ['a']), gruppen, ohne, '2026-10-17')).toBe(false);
	});
});

describe('Rechte einschränken (Paket 5b Task 2)', () => {
	it('hatGlRecht: die Verwaltung darf immer, auch ohne gl zu sein', () => {
		expect(hatGlRecht(verantwortlich, 'abzeichen')).toBe(true);
		expect(hatGlRecht(admin, 'abzeichen')).toBe(true);
	});

	it('hatGlRecht: eine GL ohne Einschränkung darf alles', () => {
		expect(hatGlRecht(gl, 'abzeichen')).toBe(true);
		expect(hatGlRecht(gl, 'planen')).toBe(true);
	});

	it('hatGlRecht: eine GL mit entzogenem Abzeichen-Recht darf das nicht mehr, Anwesenheit schon', () => {
		const eingeschraenkteGl: Person = { ...gl, eingeschraenkt: ['abzeichen'] };
		expect(hatGlRecht(eingeschraenkteGl, 'abzeichen')).toBe(false);
		expect(hatGlRecht(eingeschraenkteGl, 'anwesenheit')).toBe(true);
	});

	it('istEingeschraenkt: nur eine GL mit mindestens einem entzogenen Recht', () => {
		expect(istEingeschraenkt(gl)).toBe(false);
		expect(istEingeschraenkt({ ...gl, eingeschraenkt: [] })).toBe(false);
		expect(istEingeschraenkt({ ...gl, eingeschraenkt: ['planen'] })).toBe(true);
		expect(istEingeschraenkt({ ...verantwortlich, eingeschraenkt: ['planen'] })).toBe(false);
	});
});

describe('Rechte: im Team mithelfen (Paket 5c Task 1)', () => {
	const einteilung: Einteilung = {
		id: 'e-1',
		personId: 'p-gl',
		kinder: ['k-b'],
		von: '2026-12-05',
		bis: '2026-12-12',
		aktionId: 't-1'
	};

	it('GL der eigenen Gruppe: immer', () => {
		expect(teamDarfKind(gl, kind('k-a', ['a']), gruppen, [], '2026-10-13')).toBe(true);
	});

	it('eingeteilte GL: nur von ≤ Stichtag ≤ bis, nur die Kinder der Einteilung', () => {
		const b = kind('k-b', ['b']);
		expect(teamDarfKind(gl, b, gruppen, [einteilung], '2026-12-04')).toBe(false);
		expect(teamDarfKind(gl, b, gruppen, [einteilung], '2026-12-05')).toBe(true);
		expect(teamDarfKind(gl, b, gruppen, [einteilung], '2026-12-12')).toBe(true);
		expect(teamDarfKind(gl, b, gruppen, [einteilung], '2026-12-13')).toBe(false);
		expect(teamDarfKind(gl, kind('k-c', ['b']), gruppen, [einteilung], '2026-12-06')).toBe(false);
	});

	it('eine Einteilung einer anderen Person zählt nicht', () => {
		const fremd = { ...einteilung, personId: 'p-x' };
		expect(teamDarfKind(gl, kind('k-b', ['b']), gruppen, [fremd], '2026-12-06')).toBe(false);
	});

	it('gesperrte Kinder nie, auch nicht in der eigenen Gruppe oder aus der Einteilung', () => {
		expect(teamDarfKind(gl, kind('k-a', ['a'], 'gesperrt'), gruppen, [], '2026-10-13')).toBe(false);
		expect(
			teamDarfKind(gl, kind('k-b', ['b'], 'gesperrt'), gruppen, [einteilung], '2026-12-06')
		).toBe(false);
	});

	it('Verwaltung: immer, auch bei gesperrten Kindern', () => {
		for (const p of [verantwortlich, admin]) {
			expect(teamDarfKind(p, kind('k-c', ['b'], 'gesperrt'), gruppen, [], '2026-10-13')).toBe(true);
		}
	});
});

const person = (id: string) => startPersonen.find((p) => p.id === id)!;

describe('leitungsWerkzeuge (Rework P2)', () => {
	it('GL: Gruppe, Planen, Aktionen, kein Minis-Plan, keine Verwaltung', () => {
		expect(leitungsWerkzeuge(person('p-katrin'))).toEqual(['gruppe', 'planen', 'aktionen']);
	});
	it('GL mit Zusatzrolle Minis (Sarah): zusätzlich Minis-Plan', () => {
		expect(leitungsWerkzeuge(person('p-sarah'))).toEqual(['gruppe', 'planen', 'minis', 'aktionen']);
	});
	it('nur Minis (Markus): nur der Minis-Plan, nichts aus der Jungschar', () => {
		expect(leitungsWerkzeuge(person('p-markus'))).toEqual(['minis']);
	});
	it('Verantwortliche und Admin: alles', () => {
		const alle = ['gruppe', 'planen', 'minis', 'aktionen', 'verwaltung'];
		expect(leitungsWerkzeuge(person('p-theresa'))).toEqual(alle);
		expect(leitungsWerkzeuge(person('p-johanna'))).toEqual(alle);
	});
});
