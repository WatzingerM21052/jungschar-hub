import { describe, expect, it } from 'vitest';
import { BETRIEB_SAMMLUNGEN } from '../testraum/sammlungen';
import { unterschied, zeilenAus, zustandAus, type MinisZustand } from './minisZeilen';

const leer = (): MinisZustand => zustandAus({ saetze: [], zeilen: [], vertretungen: [] });
const plan = (): MinisZustand => ({
	dienstwochen: [
		{ id: 'w1', beginn: '2027-01-03', minis: ['lena', 'emil'], veroeffentlicht: true, team: 2 },
		{ id: 'w2', beginn: '2027-01-10', minis: [], veroeffentlicht: true, alle: true }
	],
	ausgaben: [{ id: 'a1', beginn: '2027-01-03', ende: '2027-01-16', gruss: 'Danke euch!' }],
	vertretungen: [
		{ id: 'v1', dienstwocheId: 'w1', gottesdienstId: 't1', von: 'lena', bestaetigt: false }
	],
	zeitraeume: [{ id: 'z1', miniId: 'emil', von: '2027-02-01', bis: '2027-02-05' }],
	minisMerkmale: { lena: { obermini: true, gewand: '140' }, emil: {} },
	minisFamilien: { lena: 'h1', emil: 'h1' },
	minisEntwurf: {
		...{ id: 'e', ab: '2027-01-17', anzahl: 4, teams: [['lena'], ['emil']] },
		...{ wochen: [], teamJeWoche: {}, angepasst: [] }
	},
	minisEntwurfText: { titel: 'Fasching' },
	minisGeaendert: ['w1']
});
/** Einmal über den Server: So kommt der Stand wieder an. */
const hinUndHer = (z: MinisZustand) => zustandAus(JSON.parse(JSON.stringify(zeilenAus(z))));

describe('Minis-Plan als Zeilen', () => {
	it('kommt vollständig zurück, leere Merkmale fallen weg', () => {
		const soll = plan();
		delete soll.minisMerkmale.emil;
		expect(hinUndHer(plan())).toEqual(soll);
		expect(leer()).toMatchObject({ dienstwochen: [], minisEntwurf: null, minisGeaendert: [] });
	});

	it('nach dem Laden gibt es nichts zu speichern', () => {
		for (const z of [leer(), plan()]) {
			const da = zeilenAus(hinUndHer(z));
			expect(unterschied(da, zeilenAus(hinUndHer(hinUndHer(z))))).toBeNull();
		}
	});

	it('schickt nur, was sich geändert hat', () => {
		const alt = zeilenAus(plan());
		const z = plan();
		z.dienstwochen[0].minis = ['emil'];
		z.vertretungen[0] = { ...z.vertretungen[0], uebernimmt: 'emil', bestaetigt: true };
		z.zeitraeume = [];
		const a = unterschied(alt, zeilenAus(z))!;
		expect(a.saetze).toEqual([]);
		expect(a.zeilen).toMatchObject([{ sammlung: 'einteilung', id: 'w1', kind: 'emil', pos: 0 }]);
		expect(a.zeilenWeg).toEqual([
			{ sammlung: 'einteilung', id: 'w1', kind: 'lena' },
			{ sammlung: 'zeitraeume', id: 'z1', kind: 'emil' }
		]);
		expect(a.vertretungen).toEqual(z.vertretungen);
		expect(a.vertretungenWeg).toEqual([]);
	});

	it('Kinder stehen nur in eigenen Zeilen, außer im Entwurf', () => {
		const ohneEntwurf = zeilenAus(plan()).saetze.filter((s) => s.sammlung !== 'entwurf');
		expect(JSON.stringify(ohneEntwurf)).not.toMatch(/lena|emil/);
	});

	it('nichts davon läuft über den allgemeinen Abgleich', () => {
		const minis = [...Object.keys(plan()), 'kinder'];
		expect(BETRIEB_SAMMLUNGEN.filter((s) => minis.includes(s) || s.startsWith('minis'))).toEqual(
			[]
		);
	});
});
