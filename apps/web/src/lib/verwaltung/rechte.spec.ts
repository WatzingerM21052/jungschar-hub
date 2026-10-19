import { describe, expect, it } from 'vitest';
import type { Einteilung, Kind, Person, Verwaltungsgruppe } from './modell';
import { darfKindSehen, eigeneGruppenIds, sichtbareGruppen } from './rechte';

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

describe('Rechte: Gruppen', () => {
	it('kennt die eigenen Gruppen einer GL', () => {
		expect(eigeneGruppenIds(gl, gruppen)).toEqual(['a']);
	});

	it('zeigt der GL nur die eigenen, Verantwortlichen und Admin alle Gruppen', () => {
		expect(sichtbareGruppen(gl, gruppen).map((g) => g.id)).toEqual(['a']);
		expect(sichtbareGruppen(verantwortlich, gruppen).map((g) => g.id)).toEqual(['a', 'b']);
		expect(sichtbareGruppen(admin, gruppen).map((g) => g.id)).toEqual(['a', 'b']);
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
			{ personId: 'p-gl', kinder: ['k3'], von: '2027-07-12', bis: '2027-07-18' }
		];
		const k = kind('k3', ['b']);
		expect(darfKindSehen(gl, k, gruppen, lager, '2027-07-11')).toBe(false);
		expect(darfKindSehen(gl, k, gruppen, lager, '2027-07-12')).toBe(true);
		expect(darfKindSehen(gl, k, gruppen, lager, '2027-07-18')).toBe(true);
		expect(darfKindSehen(gl, k, gruppen, lager, '2027-07-19')).toBe(false);
	});

	it('Einteilungen anderer Personen zählen nicht', () => {
		const fremd: Einteilung[] = [
			{ personId: 'p-anders', kinder: ['k3'], von: '2026-01-01', bis: '2026-12-31' }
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
});
