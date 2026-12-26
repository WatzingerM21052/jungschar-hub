import { describe, expect, it } from 'vitest';
import { BETRIEB_SAMMLUNGEN } from '../testraum/sammlungen';
import { unterschied, zeilenAus as zerlegen, zustandAus, type MinisZustand } from './minisZeilen';

const zeilenAus = (z: MinisZustand) => zerlegen(z, (t) => (t === 't1' ? '2027-01-03' : ''));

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
	minisGeaendert: ['w1'],
	minisExtras: [
		{
			...{ terminId: 'x1', art: 'hochzeit', gesucht: 2, notiz: 'Weißes Gewand' },
			meldungen: [
				{ miniId: 'lena', bestaetigt: true, eingeteilt: true },
				{ miniId: 'emil', bestaetigt: false, abgelehnt: true }
			],
			abgesprungen: ['ben']
		}
	],
	minisProbenAntworten: [{ terminId: 'p1', miniId: 'lena', kommt: false }],
	minisAnwesenheit: [
		{
			...{ gottesdienstId: 't1', dienstwocheId: 'w1', erfasstVon: 'obermini', erfasstAm: 'x' },
			da: ['emil', 'lena']
		}
	],
	minisFerien: [{ id: 'f1', name: 'Semesterferien', von: '2027-02-15', bis: '2027-02-21' }],
	minisFerienAbfragen: [
		{
			...{ id: 'q1', wochen: ['2027-02-14'], frist: '2027-01-20', gestartet: '2027-01-02' },
			antworten: [{ familie: 'f', miniId: 'lena', wochen: ['2027-02-14'], am: '2027-01-03' }]
		}
	],
	minisGewandMeldungen: [{ id: 'g1', miniId: 'lena', am: '2027-01-02', groesse: '140' }],
	minisGewandVerlauf: [{ id: 'gv1', miniId: 'lena', am: '2026-12-01', groesse: '140' }],
	minisMerkmalVerlauf: [
		{ id: 'mv1', miniId: 'lena', am: '2026-12-01', art: 'obermini', wert: true }
	],
	minisGewaender: [
		{ id: 'k1', nummer: 4, groesse: '140', zustand: 'gut', miniId: 'lena' },
		{ id: 'k2', nummer: 7, groesse: '150', zustand: 'reparieren' }
	],
	minisVorDienstText: 'Bitte 15 Minuten vorher da sein.',
	minisAbschiede: [
		{
			...{ id: 'b1', miniId: 'emil', ab: '2027-06-01', von: 'familie', stand: 'offen' },
			gemeldetAm: '2027-01-02'
		}
	],
	minisVertretungenZurueck: [
		{
			...{ id: 'r1', dienstwocheId: 'w1', gottesdienstId: 't1', von: 'emil', uebernimmt: 'lena' },
			...{ bestaetigt: true, zurueckgenommen: '2027-01-02', betrifft: 'uebernimmt' }
		}
	]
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
		expect(JSON.stringify(ohneEntwurf)).not.toMatch(/\b(lena|emil|ben)\b/);
	});

	it('ein Kind bleibt mit Meldung und Absprung zugleich erhalten', () => {
		const z = plan();
		z.minisExtras[0].abgesprungen = ['lena'];
		expect(hinUndHer(z).minisExtras).toEqual(z.minisExtras);
	});

	it('ein verschobener Termin allein ist keine Änderung am Plan', () => {
		const spaeter = zerlegen(plan(), () => '2027-05-05');
		expect(unterschied(zeilenAus(plan()), spaeter)).toBeNull();
	});

	it('nichts davon läuft über den allgemeinen Abgleich', () => {
		const minis = [...Object.keys(plan()), 'kinder'];
		expect(BETRIEB_SAMMLUNGEN.filter((s) => minis.includes(s) || s.startsWith('minis'))).toEqual(
			[]
		);
	});
});
