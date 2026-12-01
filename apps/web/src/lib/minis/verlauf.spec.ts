import { describe, expect, it } from 'vitest';
import {
	miniSeit,
	schuljahre,
	schuljahrVon,
	VERLAUF_ARTEN,
	verlauf,
	verlaufFiltern,
	verlaufSumme,
	verlaufSummeText,
	type VerlaufDaten
} from './verlauf';
import { VERLAUF_TESTDATEN as daten } from './verlauf.testdaten';

const mit = (teil: Partial<VerlaufDaten>): VerlaufDaten => ({ ...daten, ...teil });
const nachId = (d: VerlaufDaten, mini = 'k-elias') =>
	Object.fromEntries(verlauf(mini, d).map((e) => [e.id, e]));

describe('Verlauf je Mini (P9f2b §4)', () => {
	it('Schuljahr beginnt im September', () => {
		expect(schuljahrVon('2026-09-01')).toBe('2026/27');
		expect(schuljahrVon('2026-08-31')).toBe('2025/26');
		expect(schuljahrVon('2000-01-05T10:00')).toBe('1999/00');
	});
	it('Arten in der Reihenfolge der Filter-Chips', () => {
		expect(VERLAUF_ARTEN.map((a) => a.wort)).toEqual([
			'Dienste',
			'Vertretungen',
			'Extra-Dienste',
			'Proben',
			'Ferien',
			'Meilensteine'
		]);
	});
	it('alle Arten, neueste zuerst, nur Elias, ohne Entwurf, ohne 12-Monats-Grenze', () => {
		const v = verlauf('k-elias', daten);
		expect(v.map((e) => e.id)).toEqual([
			'vertretung-v-1',
			'abschied-a1-bestaetigt',
			'abschied-a1-gemeldet',
			'vertretung-v-2',
			'woche-dw-2',
			'probe-p-1',
			'extra-x-1',
			'merkmal-mv-2',
			'extra-x-2',
			'extra-x-3',
			'gewand-gv-1',
			'woche-dw-1',
			'merkmal-mv-1',
			'woche-dw-0'
		]);
	});
	it('Texte und Töne je Art', () => {
		const v = nachId(daten);
		expect(v['woche-dw-2']).toMatchObject({
			art: 'dienstwoche',
			titel: 'Dienstwoche 1.3.–7.3.',
			status: 'eingeteilt',
			ton: 'alle'
		});
		expect(v['woche-dw-2'].teile).toEqual([
			{ titel: 'Sonntagsmesse, 1.3.', status: 'nicht da', ton: 'fehlt' },
			{ titel: 'Abendmesse, 4.3.', status: 'abgemeldet', ton: 'abgesagt' } // Ersatz bestätigt, kein Rot
		]);
		expect(v['woche-dw-1'].teile).toEqual([
			{ titel: 'Sonntagsmesse, 14.9.', status: 'da', ton: 'gut' }
		]);
		// Vorbei, aber nie abgehakt: zählt als Dienst, heißt aber nicht „offen“.
		expect(v['woche-dw-0'].teile).toEqual([
			{ titel: 'Sonntagsmesse, 1.10.', status: 'nicht erfasst', ton: 'alle' }
		]);
		expect(v['vertretung-v-2']).toMatchObject({
			titel: 'Abgemeldet: Abendmesse',
			status: 'Ersatz bestätigt',
			ton: 'gut'
		});
		expect(v['vertretung-v-1']).toMatchObject({
			art: 'vertretung',
			titel: 'Übernommen: Sonntagsmesse',
			ort: 'Pfarrkirche',
			status: 'bestätigt',
			ton: 'gut'
		});
		expect(v['extra-x-1']).toMatchObject({
			art: 'extra',
			titel: 'Ratschen',
			ort: 'Kirche',
			status: 'dabei',
			ton: 'gut'
		});
		expect(v['extra-x-2']).toMatchObject({ status: 'nicht nötig', ton: 'abgesagt' });
		expect(v['extra-x-3']).toMatchObject({ status: 'doch nicht', ton: 'fehlt' });
		expect(v['probe-p-1']).toMatchObject({
			art: 'probe',
			titel: 'Probe für Ostern',
			ort: 'Pfarrsaal',
			status: 'kommt',
			ton: 'gut'
		});
		expect(v['gewand-gv-1']).toMatchObject({
			art: 'meilenstein',
			titel: 'Gewandgröße 145',
			status: 'geändert',
			ton: 'alle'
		});
		expect(v['merkmal-mv-1']).toMatchObject({
			titel: 'Aufnahme als Mini',
			ton: 'gut'
		});
		expect(v['merkmal-mv-2']).toMatchObject({
			titel: 'Obermini',
			status: 'ab jetzt'
		});
		expect(v['abschied-a1-gemeldet']).toMatchObject({
			titel: 'Abschied gemeldet',
			status: 'von der Familie',
			ton: 'wartet'
		});
		expect(v['abschied-a1-bestaetigt']).toMatchObject({
			titel: 'Abschied bestätigt (ab 1. April)',
			status: 'bestätigt',
			ton: 'gut'
		});
	});
	it('weder Grund noch Notiz, keine fremden Namen', () => {
		const text = JSON.stringify(verlauf('k-elias', daten));
		expect(text).not.toContain('GEHEIM');
		expect(text).not.toContain('k-mia');
	});
	it('Mia sieht nur ihre eigenen Einträge', () => {
		const v = verlauf('k-mia', daten);
		expect(v.map((e) => e.id)).toEqual([
			'vertretung-v-1',
			'woche-dw-3',
			'vertretung-v-2',
			'woche-dw-2'
		]);
		expect(JSON.stringify(v)).not.toContain('k-elias');
		const w = Object.fromEntries(v.map((e) => [e.id, e]));
		// g-3 hat Mia abgegeben (bestätigt), g-2 war sie da, g-2b hat sie übernommen.
		expect(w['woche-dw-3'].teile).toEqual([
			{ titel: 'Sonntagsmesse, 15.3.', status: 'abgemeldet', ton: 'abgesagt' }
		]);
		expect(w['woche-dw-2'].teile).toEqual([
			{ titel: 'Sonntagsmesse, 1.3.', status: 'da', ton: 'gut' },
			{ titel: 'Abendmesse, 4.3.', status: 'nicht erfasst', ton: 'alle' }
		]);
	});
	it('jede ID kommt nur einmal vor (auch mit Archiv, Ferien, Gewand-Meldungen)', () => {
		const d = mit({
			vertretungenZurueck: [
				{
					id: 'v-1',
					dienstwocheId: 'dw-3',
					gottesdienstId: 'g-3',
					von: 'k-mia',
					uebernimmt: 'k-elias',
					bestaetigt: false,
					zurueckgenommen: '2026-03-08T10:00',
					betrifft: 'uebernimmt'
				}
			],
			gewandMeldungen: [{ id: 'gm-1', miniId: 'k-elias', am: '2026-01-05T10:00', groesse: '140' }],
			ferienAbfragen: [
				{
					id: 'fa-1',
					wochen: ['2026-03-29'],
					frist: '2026-03-01',
					gestartet: '2026-02-10T10:00',
					antworten: [
						{ familie: 'f', miniId: 'k-elias', wochen: ['2026-03-29'], am: '2026-02-12T10:00' }
					]
				}
			]
		});
		for (const mini of ['k-elias', 'k-mia']) {
			const ids = verlauf(mini, d).map((e) => e.id);
			expect(new Set(ids).size).toBe(ids.length);
		}
	});
	it('zurückgenommene Vertretungen (Archiv) stehen beim Betroffenen, nicht doppelt beim anderen', () => {
		const zurueck = {
			dienstwocheId: 'dw-3',
			gottesdienstId: 'g-3',
			bestaetigt: false,
			zurueckgenommen: '2026-03-08T10:00'
		};
		const d = mit({
			vertretungen: [],
			vertretungenZurueck: [
				// Elias hatte Mia vertreten, das fällt mit seinem Abschied weg.
				{ ...zurueck, id: 'v-a', von: 'k-mia', uebernimmt: 'k-elias', betrifft: 'uebernimmt' },
				// Elias' eigene Abmeldung, die Theo übernehmen wollte.
				{ ...zurueck, id: 'v-b', von: 'k-elias', uebernimmt: 'k-theo', betrifft: 'von' }
			]
		});
		const e = nachId(d);
		expect(e['vertretung-v-a-zurueck-2026-03-08T10:00-0']).toMatchObject({
			art: 'vertretung',
			titel: 'Übernommen: Sonntagsmesse',
			status: 'zurückgenommen',
			ton: 'abgesagt',
			am: '2026-03-15T09:30'
		});
		expect(e['vertretung-v-b-zurueck-2026-03-08T10:00-1']).toMatchObject({
			titel: 'Abgemeldet: Sonntagsmesse',
			status: 'zurückgenommen'
		});
		// Mia: ihre Abmeldung gilt weiter (neue Vertretung), kein Archiv-Eintrag.
		expect(verlauf('k-mia', d).some((x) => x.id.includes('zurueck'))).toBe(false);
		// Theo: sein Angebot wird nicht mehr gebraucht.
		expect(nachId(d, 'k-theo')['vertretung-v-b-zurueck-2026-03-08T10:00-1']).toMatchObject({
			titel: 'Übernommen: Sonntagsmesse',
			status: 'nicht mehr gebraucht',
			ton: 'abgesagt'
		});
	});
	it('abgesagte Gottesdienste, Extra-Dienste und Proben bleiben mit „abgesagt“', () => {
		const d = mit({ abgesagt: ['g-2b', 'x-1', 'p-1'] });
		const v = nachId(d);
		expect(v['woche-dw-2'].teile![1]).toEqual({
			titel: 'Abendmesse, 4.3.',
			status: 'abgesagt',
			ton: 'abgesagt'
		});
		expect(v['vertretung-v-2']).toMatchObject({ status: 'abgesagt', ton: 'abgesagt' });
		expect(v['extra-x-1']).toMatchObject({ status: 'abgesagt', ton: 'abgesagt' });
		expect(v['probe-p-1']).toMatchObject({ status: 'abgesagt', ton: 'abgesagt' });
		// Abgesagtes zählt nicht.
		expect(verlaufSumme('k-elias', d)).toMatchObject({ extras: 0 });
	});
	it('Vertretungen ohne Ersatz, offen und vorbei', () => {
		const d = mit({
			vertretungen: [
				{
					id: 'v-o',
					dienstwocheId: 'dw-2',
					gottesdienstId: 'g-2',
					von: 'k-elias',
					bestaetigt: false
				},
				{
					id: 'v-w',
					dienstwocheId: 'dw-3',
					gottesdienstId: 'g-3',
					von: 'k-mia',
					uebernimmt: 'k-elias',
					bestaetigt: false
				}
			]
		});
		const v = nachId(d);
		expect(v['vertretung-v-o']).toMatchObject({ status: 'ohne Ersatz', ton: 'gesucht' });
		expect(v['vertretung-v-w']).toMatchObject({
			titel: 'Übernommen: Sonntagsmesse',
			status: 'wartet auf Bestätigung',
			ton: 'wartet'
		});
	});
	it('Ferien-Antworten: weg in Wochen bzw. nirgends weg', () => {
		const abfrage = {
			frist: '2026-03-01',
			gestartet: '2026-02-10T10:00'
		};
		const d = mit({
			ferienAbfragen: [
				{
					...abfrage,
					id: 'fa-1',
					wochen: ['2026-03-29', '2026-04-05'],
					antworten: [
						{
							familie: 'f',
							miniId: 'k-elias',
							wochen: ['2026-03-29', '2026-04-05'],
							am: '2026-02-12T10:00'
						}
					]
				},
				{
					...abfrage,
					id: 'fa-2',
					wochen: ['2026-07-12'],
					antworten: [{ familie: 'f', miniId: 'k-elias', wochen: [], am: '2026-03-02T10:00' }]
				}
			]
		});
		const v = nachId(d);
		expect(v['ferien-fa-1']).toMatchObject({
			art: 'ferien',
			titel: 'Ferien-Abfrage: weg in 2 Wochen',
			status: 'beantwortet',
			ton: 'gut'
		});
		expect(v['ferien-fa-1'].teile).toEqual([
			{ titel: 'Woche 29.3.–4.4.', status: 'weg', ton: 'abgesagt' },
			{ titel: 'Woche 5.4.–11.4.', status: 'weg', ton: 'abgesagt' }
		]);
		expect(v['ferien-fa-2']).toMatchObject({ titel: 'Ferien-Abfrage: nirgends weg' });
		expect(verlauf('k-mia', d).some((e) => e.art === 'ferien')).toBe(false);
	});
	it('Gewand-Meldungen: gemeldet, neue Größe, passt noch', () => {
		const d = mit({
			gewandMeldungen: [
				{ id: 'gm-1', miniId: 'k-elias', am: '2025-11-05T10:00', groesse: '140' },
				{
					id: 'gm-2',
					miniId: 'k-elias',
					am: '2026-01-05T10:00',
					erledigt: { am: '2026-01-10T10:00', ergebnis: 'neu', groesse: '145' }
				},
				{
					id: 'gm-3',
					miniId: 'k-elias',
					am: '2026-02-05T10:00',
					erledigt: { am: '2026-02-06T10:00', ergebnis: 'passt' }
				}
			]
		});
		const v = nachId(d);
		expect(v['gewand-meldung-gm-1']).toMatchObject({
			art: 'meilenstein',
			titel: 'Gewand wird zu klein',
			status: 'gemeldet',
			ton: 'wartet'
		});
		expect(v['gewand-meldung-gm-2']).toMatchObject({ status: 'neue Größe 145', ton: 'gut' });
		expect(v['gewand-meldung-gm-3']).toMatchObject({ status: 'passt noch', ton: 'alle' });
	});
	it('Abschied: Rückfrage, „gilt nicht“ und „kommt zurück“; von der Leitung ohne „gemeldet“', () => {
		const d = mit({
			abschiede: [
				{
					id: 'a1',
					miniId: 'k-elias',
					ab: '2025-12-01',
					von: 'familie',
					gemeldetAm: '2025-11-01T10:00',
					nachgefragtAm: '2025-11-02T10:00',
					stand: 'doch-nicht',
					entschiedenAm: '2025-11-03T10:00'
				},
				{
					id: 'a2',
					miniId: 'k-elias',
					ab: '2026-01-01',
					von: 'leitung',
					gemeldetAm: '2026-01-01T09:00',
					stand: 'bestaetigt',
					entschiedenAm: '2026-01-01T09:00',
					zurueckAm: '2026-02-15T10:00'
				}
			]
		});
		const ids = verlauf('k-elias', d)
			.filter((e) => e.id.startsWith('abschied'))
			.map((e) => e.id);
		expect(ids).toEqual([
			'abschied-a2-zurueck',
			'abschied-a2-bestaetigt',
			'abschied-a1-dochnicht',
			'abschied-a1-nachgefragt',
			'abschied-a1-gemeldet'
		]);
		const v = nachId(d);
		expect(v['abschied-a1-nachgefragt']).toMatchObject({
			titel: 'Rückfrage zum Abschied',
			status: 'nachgefragt',
			ton: 'wartet'
		});
		expect(v['abschied-a1-dochnicht']).toMatchObject({
			titel: 'Abschied gilt nicht',
			status: 'zurückgenommen',
			ton: 'abgesagt'
		});
		expect(v['abschied-a2-zurueck']).toMatchObject({
			titel: 'Kommt zurück',
			status: 'wieder dabei',
			ton: 'gut'
		});
	});
	it('Wochen für alle: nur, wenn das Kind schon Mini war oder da war, und nicht nach dem Abschied', () => {
		const d = mit({
			wochen: [
				...daten.wochen,
				{ id: 'alle-alt', beginn: '2019-12-22', minis: [], veroeffentlicht: true, alle: true },
				{ id: 'alle-da', beginn: '2019-04-14', minis: [], veroeffentlicht: true, alle: true },
				{ id: 'alle-mit', beginn: '2025-12-21', minis: [], veroeffentlicht: true, alle: true },
				{ id: 'alle-nach', beginn: '2026-04-05', minis: [], veroeffentlicht: true, alle: true }
			],
			gottesdienste: [
				...daten.gottesdienste,
				{ id: 'g-alt', start: '2019-12-24T22:00', titel: 'Christmette', ort: 'Pfarrkirche' },
				{ id: 'g-da', start: '2019-04-18T19:00', titel: 'Gründonnerstag', ort: 'Pfarrkirche' },
				{ id: 'g-mit', start: '2025-12-24T22:00', titel: 'Christmette', ort: 'Pfarrkirche' },
				{ id: 'g-nach', start: '2026-04-05T09:30', titel: 'Ostersonntag', ort: 'Pfarrkirche' }
			],
			anwesenheiten: [
				...daten.anwesenheiten,
				{
					gottesdienstId: 'g-da',
					dienstwocheId: 'alle-da',
					da: ['k-elias'],
					erfasstVon: 'leitung',
					erfasstAm: '2019-04-18T21:00'
				},
				{
					gottesdienstId: 'g-mit',
					dienstwocheId: 'alle-mit',
					da: [],
					erfasstVon: 'leitung',
					erfasstAm: '2025-12-25T10:00'
				}
			]
		});
		const v = nachId(d);
		expect(v['woche-alle-alt']).toBeUndefined();
		expect(v['woche-alle-da']).toMatchObject({ titel: 'Woche für alle 14.4.–20.4.' });
		expect(v['woche-alle-mit'].teile).toEqual([
			{ titel: 'Christmette, 24.12.', status: 'nicht dabei', ton: 'alle' }
		]);
		expect(v['woche-alle-nach']).toBeUndefined(); // Abschied ab 1. April
	});
	it('Zusammenfassung: Dienste wie „Meine Minis“ (mit Extra-Diensten), Mini seit', () => {
		const s = verlaufSumme('k-elias', daten);
		// Wie `einsaetze` ohne Grenze, mit Extras: g-0 (eingeteilt, nicht erfasst), g-1 (da),
		// x-1 (bestätigt, vorbei); g-2 nicht da; g-2b abgemeldet (v-2); g-3 in der Zukunft.
		expect(s).toEqual({ seit: '2023-10-01', dienste: 3, extras: 1 });
		expect(verlaufSummeText(s)).toBe('Mini seit Oktober 2023 · 3 Dienste, davon 1 Extra-Dienst');
		expect(verlaufSummeText({ dienste: 1, extras: 0 })).toBe('1 Dienst');
		expect(verlaufSummeText({ dienste: 4, extras: 2 })).toBe('4 Dienste, davon 2 Extra-Dienste');
		expect(verlaufSummeText({ dienste: 0, extras: 0 })).toBe('0 Dienste');
	});
	it('Mini seit: früheste von Aufnahme und erster eigener veröffentlichter Woche', () => {
		expect(miniSeit('k-elias', daten.wochen, daten.merkmalVerlauf)).toBe('2023-10-01');
		expect(
			miniSeit('k-elias', daten.wochen.slice(1), [
				{ miniId: 'k-elias', am: '2025-08-20T10:00', art: 'inVorbereitung', wert: false }
			])
		).toBe('2025-08-20');
		// Nur veröffentlichte, nur eigene Wochen (keine Wochen für alle).
		expect(miniSeit('k-elias', [daten.wochen[4]], [])).toBeUndefined();
	});
	it('Filter nach Art, Schuljahr und Suche (Titel, Ort, Teile)', () => {
		const v = verlauf('k-elias', daten);
		expect(schuljahre(v)).toEqual(['2025/26', '2024/25', '2023/24']);
		expect(verlaufFiltern(v, { arten: ['extra'], schuljahr: null, suche: '' })).toHaveLength(3);
		expect(
			verlaufFiltern(v, { arten: [], schuljahr: '2024/25', suche: '' }).map((e) => e.id)
		).toEqual(['merkmal-mv-1']);
		expect(
			verlaufFiltern(v, { arten: [], schuljahr: null, suche: '  PFARRSAAL ' }).map((e) => e.id)
		).toEqual(['probe-p-1']);
		expect(
			verlaufFiltern(v, { arten: ['extra', 'probe'], schuljahr: '2025/26', suche: 'kirche' }).map(
				(e) => e.id
			)
		).toEqual(['extra-x-1', 'extra-x-2']);
		expect(
			verlaufFiltern(v, { arten: [], schuljahr: null, suche: 'abendmesse' }).map((e) => e.id)
		).toEqual(['vertretung-v-2', 'woche-dw-2']);
		expect(verlaufFiltern(v, { arten: [], schuljahr: null, suche: 'zzz' })).toEqual([]);
	});
	it('Verlauf hat keine Zeitgrenze (Task 15, L15): eine Woche aus 2019 steht drin und zählt', () => {
		const d = mit({
			wochen: [
				...daten.wochen,
				{ id: 'dw-2019', beginn: '2019-03-03', minis: ['k-elias'], veroeffentlicht: true }
			],
			gottesdienste: [
				...daten.gottesdienste,
				{ id: 'g-2019', start: '2019-03-03T09:30', titel: 'Sonntagsmesse', ort: 'Pfarrkirche' }
			],
			anwesenheiten: [
				...daten.anwesenheiten,
				{
					gottesdienstId: 'g-2019',
					dienstwocheId: 'dw-2019',
					da: ['k-elias'],
					erfasstVon: 'leitung',
					erfasstAm: '2019-03-03T12:00'
				}
			]
		});
		const v = nachId(d);
		expect(v['woche-dw-2019']).toMatchObject({ schuljahr: '2018/19' });
		expect(v['woche-dw-2019'].teile).toEqual([
			{ titel: 'Sonntagsmesse, 3.3.', status: 'da', ton: 'gut' }
		]);
		expect(verlaufSumme('k-elias', d)).toEqual({ seit: '2019-03-03', dienste: 4, extras: 1 });
	});
	it('Review K1: zwei Änderungen in derselben Minute haben verschiedene IDs', () => {
		const am = '2026-03-01T10:00';
		const d = mit({
			// Alte Einträge ohne eigene ID (Rückfall: Index) und neue mit ID.
			gewandVerlauf: [
				{ miniId: 'k-elias', am, groesse: '140' },
				{ miniId: 'k-elias', am, groesse: '146' },
				{ id: 'gv-1', miniId: 'k-elias', am, groesse: '150' }
			],
			merkmalVerlauf: [
				{ miniId: 'k-elias', am, art: 'obermini', wert: true },
				{ miniId: 'k-elias', am, art: 'obermini', wert: false },
				{ id: 'mv-1', miniId: 'k-elias', am, art: 'obermini', wert: true }
			],
			vertretungenZurueck: [1, 2].map(() => ({
				id: 'v-1',
				dienstwocheId: 'dw-3',
				gottesdienstId: 'g-3',
				von: 'k-elias',
				bestaetigt: false,
				zurueckgenommen: am,
				betrifft: 'von' as const
			}))
		});
		const ids = verlauf('k-elias', d).map((e) => e.id);
		expect(new Set(ids).size).toBe(ids.length);
		expect(
			ids.filter((id) => id.startsWith('gewand-') && !id.startsWith('gewand-meldung'))
		).toHaveLength(3);
		expect(ids.filter((id) => id.startsWith('merkmal-'))).toHaveLength(3);
		expect(ids.filter((id) => id.includes('-zurueck-'))).toHaveLength(2);
	});
	it('Review N2: eingeteilt ohne Antwort, Termin vorbei → „eingeteilt (ohne Antwort)“', () => {
		const eingeteilt = (start: string) =>
			nachId(
				mit({
					extras: [
						{
							terminId: 'x-9',
							art: 'sonstiges',
							gesucht: 1,
							meldungen: [{ miniId: 'k-elias', bestaetigt: true, eingeteilt: true }]
						}
					],
					extraTermine: [{ id: 'x-9', start, titel: 'Agape', ort: 'Pfarrsaal' }]
				})
			)['extra-x-9'];
		expect(eingeteilt('2026-03-01T10:00')).toMatchObject({
			status: 'eingeteilt (ohne Antwort)',
			ton: 'alle'
		});
		expect(eingeteilt('2026-03-20T10:00')).toMatchObject({ status: 'eingeteilt', ton: 'wartet' });
	});
	it('Review N1: Einträge nach heute sind „demnächst“, der Rest nicht', () => {
		const d = mit({
			wochen: [
				...daten.wochen,
				{ id: 'dw-zukunft', beginn: '2026-03-22', minis: ['k-elias'], veroeffentlicht: true }
			]
		});
		const v = nachId(d);
		expect(v['woche-dw-zukunft'].demnaechst).toBe(true);
		expect(v['probe-p-1'].demnaechst).toBe(false);
	});
});
