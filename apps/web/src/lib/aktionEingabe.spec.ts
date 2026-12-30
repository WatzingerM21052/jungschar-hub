import { describe, expect, it } from 'vitest';
import {
	aktionAlsEingabe,
	aktionAlsVorlage,
	aktionAusEingabe,
	leereAktion,
	schlussVorschlaege,
	pruefeAktion,
	type AktionEingabe
} from './aktionEingabe';
import { startAktionen } from './demo/aktionen';

const HEUTE = '2026-12-12';
const badetag = (teile: Partial<AktionEingabe> = {}): AktionEingabe => ({
	...leereAktion(),
	titel: 'Badetag',
	beschreibung: 'Wir fahren an den See.',
	ort: 'Badesee',
	vonTag: '2027-06-19',
	bisTag: '2027-06-19',
	anmeldeschluss: '2027-06-10',
	...teile
});

describe('Aktion prüfen', () => {
	it('nimmt eine vollständige Aktion an', () => {
		expect(pruefeAktion(badetag(), HEUTE)).toEqual({});
	});
	it('nennt alles, was im leeren Formular fehlt', () => {
		expect(Object.keys(pruefeAktion(leereAktion(), HEUTE)).sort()).toEqual([
			'anmeldeschluss',
			'beschreibung',
			'bisTag',
			'ort',
			'titel',
			'vonTag'
		]);
	});
	it.each([
		['Ende vor dem Beginn', { bisTag: '2027-06-18' }, 'bisTag'],
		['am selben Tag zu früh aus', { bisZeit: '08:00' }, 'bisZeit'],
		['Anmeldeschluss nach dem Beginn', { anmeldeschluss: '2027-06-20' }, 'anmeldeschluss'],
		['kein gültiges Datum', { vonTag: '2027-02-31' }, 'vonTag'],
		['in der Vergangenheit', { vonTag: '2026-12-11' }, 'vonTag'],
		['keine Uhrzeit', { vonZeit: '' }, 'vonZeit'],
		['keine Plätze', { plaetze: null }, 'plaetze']
	] as const)('lehnt ab: %s', (_, teile, feld) => {
		expect(pruefeAktion(badetag(teile), HEUTE)).toHaveProperty(feld);
	});
	it('lässt eine vergangene Aktion bearbeiten, solange der Beginn bleibt', () => {
		const alt = badetag({
			vonTag: '2026-11-07',
			bisTag: '2026-11-07',
			anmeldeschluss: '2026-10-30'
		});
		expect(pruefeAktion(alt, HEUTE, { beginn: '2026-11-07T08:30' })).toEqual({});
	});
});

describe('Aktion umwandeln', () => {
	it('gibt jedes Beispiel unverändert zurück', () => {
		for (const a of startAktionen) {
			// eslint-disable-next-line @typescript-eslint/no-unused-vars
			const { id, angemeldet, ausgeschrieben, ...rest } = a;
			const zurueck = aktionAusEingabe(aktionAlsEingabe(a));
			expect({ alterVon: a.alterVon, alterBis: a.alterBis, ...zurueck }).toEqual({
				alterVon: undefined,
				alterBis: undefined,
				...rest
			});
		}
	});
	it('räumt auf: Leeres und Doppeltes fällt weg, Alter in der richtigen Reihenfolge', () => {
		const a = aktionAusEingabe(
			badetag({
				titel: '  Badetag ',
				art: 'lager',
				alterVon: 14,
				alterBis: 8,
				mitbringen: 'Badesachen\n\n Badesachen \nJause',
				ablauf: [
					{ wann: ' 9:00 ', was: ' Treffpunkt ' },
					{ wann: '10:00', was: '' }
				]
			})
		);
		expect(a).toMatchObject({
			titel: 'Badetag',
			beginn: '2027-06-19T09:00',
			alterVon: 8,
			alterBis: 14,
			mitbringen: ['Badesachen', 'Jause'],
			ablauf: [{ wann: '9:00', was: 'Treffpunkt' }]
		});
	});
});

describe('Vorlage und Vorschläge', () => {
	it('übernimmt alles außer den Tagen und merkt sich die Länge', () => {
		const lager = startAktionen.find((a) => a.id === 'lager-2027')!;
		const { eingabe, tage } = aktionAlsVorlage(lager);
		expect(tage).toBe(6);
		expect(eingabe).toMatchObject({
			titel: lager.titel,
			ort: lager.ort,
			vonTag: '',
			bisTag: '',
			anmeldeschluss: ''
		});
	});

	it('schlägt nur Anmeldeschlüsse vor, die noch kommen', () => {
		expect(schlussVorschlaege('2027-06-19', HEUTE).map((v) => v.tag)).toEqual([
			'2027-06-12',
			'2027-06-05',
			'2027-05-22'
		]);
		expect(schlussVorschlaege('2026-12-20', HEUTE).map((v) => v.text)).toEqual(['1 Woche vorher']);
		expect(schlussVorschlaege('', HEUTE)).toEqual([]);
	});
});
