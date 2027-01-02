import type { MinisZustand } from './minisZeilen';

/** Nur für Tests, hier und am Server: ein Minis-Plan, in dem alles einmal vorkommt. */
export const beispielplan = (): MinisZustand => ({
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
	minisPatrone: ['florian', '', 'eigen:Pfarrpatron'],
	minisFuehrerschein: [{ id: 'glocken', text: 'Glocken läuten', mehr: 'Am Seil' }],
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
