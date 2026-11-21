/**
 * Erfundene Testdaten für den Verlauf je Mini (P9f2b §4): gemeinsam für
 * `verlauf.spec.ts` und den Komponententest von `MiniVerlauf`. „Jetzt“ ist
 * der 10.3.2026. Kein Teil der App.
 */
import type { VerlaufDaten } from './verlauf';

const g = (id: string, start: string, titel = 'Sonntagsmesse') => ({
	id,
	start,
	titel,
	ort: 'Pfarrkirche'
});

export const VERLAUF_TESTDATEN: VerlaufDaten = {
	jetzt: '2026-03-10T12:00',
	wochen: [
		{ id: 'dw-0', beginn: '2023-10-01', minis: ['k-elias'], veroeffentlicht: true }, // älter als 12 Monate
		{ id: 'dw-1', beginn: '2025-09-14', minis: ['k-elias'], veroeffentlicht: true },
		{ id: 'dw-2', beginn: '2026-03-01', minis: ['k-elias', 'k-mia'], veroeffentlicht: true },
		{ id: 'dw-3', beginn: '2026-03-15', minis: ['k-mia'], veroeffentlicht: true },
		{ id: 'dw-4', beginn: '2026-03-22', minis: ['k-elias'], veroeffentlicht: false }
	],
	gottesdienste: [
		g('g-0', '2023-10-01T09:30'),
		g('g-1', '2025-09-14T09:30'),
		g('g-2', '2026-03-01T09:30'),
		g('g-2b', '2026-03-04T19:00', 'Abendmesse'),
		g('g-3', '2026-03-15T09:30')
	],
	vertretungen: [
		{
			id: 'v-1',
			dienstwocheId: 'dw-3',
			gottesdienstId: 'g-3',
			von: 'k-mia',
			uebernimmt: 'k-elias',
			bestaetigt: true
		},
		{
			id: 'v-2',
			dienstwocheId: 'dw-2',
			gottesdienstId: 'g-2b',
			von: 'k-elias',
			uebernimmt: 'k-mia',
			bestaetigt: true
		}
	],
	vertretungenZurueck: [],
	anwesenheiten: [
		{
			gottesdienstId: 'g-1',
			dienstwocheId: 'dw-1',
			da: ['k-elias'],
			erfasstVon: 'leitung',
			erfasstAm: '2025-09-14T12:00'
		},
		{
			gottesdienstId: 'g-2',
			dienstwocheId: 'dw-2',
			da: ['k-mia'],
			erfasstVon: 'obermini',
			erfasstAm: '2026-03-01T12:00'
		}
	],
	extras: [
		{
			terminId: 'x-1',
			art: 'sonstiges',
			gesucht: 4,
			notiz: 'GEHEIME NOTIZ',
			meldungen: [{ miniId: 'k-elias', bestaetigt: true }]
		},
		{
			terminId: 'x-2',
			art: 'hochzeit',
			gesucht: 2,
			meldungen: [{ miniId: 'k-elias', bestaetigt: false, abgelehnt: true }]
		},
		{ terminId: 'x-3', art: 'begraebnis', gesucht: 2, meldungen: [], abgesprungen: ['k-elias'] }
	],
	extraTermine: [
		{ id: 'x-1', start: '2026-02-01T10:00', titel: 'Ratschen', ort: 'Kirche' },
		{ id: 'x-2', start: '2026-01-25T10:00', titel: 'Hochzeit', ort: 'Wallfahrtskirche' },
		{ id: 'x-3', start: '2026-01-18T10:00', titel: 'Begräbnis', ort: 'Friedhof' }
	],
	abgesagt: [],
	proben: [
		{
			id: 'p-1',
			start: '2026-02-20T17:00',
			titel: 'Probe für Ostern',
			ort: 'Pfarrsaal',
			art: 'probe'
		}
	],
	probenAntworten: [{ terminId: 'p-1', miniId: 'k-elias', kommt: true }],
	ferienAbfragen: [],
	gewandVerlauf: [{ id: 'gv-1', miniId: 'k-elias', am: '2026-01-10T10:00', groesse: '145' }],
	gewandMeldungen: [],
	merkmalVerlauf: [
		{ id: 'mv-1', miniId: 'k-elias', am: '2025-08-20T10:00', art: 'inVorbereitung', wert: false },
		{ id: 'mv-2', miniId: 'k-elias', am: '2026-02-01T09:00', art: 'obermini', wert: true }
	],
	abschiede: [
		{
			id: 'a1',
			miniId: 'k-elias',
			ab: '2026-04-01',
			grund: 'GEHEIMER GRUND',
			von: 'familie',
			gemeldetAm: '2026-03-05T18:00',
			stand: 'bestaetigt',
			entschiedenAm: '2026-03-06T08:00'
		}
	]
};
