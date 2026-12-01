import { describe, expect, it } from 'vitest';
import type { KalenderTermin } from '../demo/termine';
import {
	geburtstageBald,
	letzteStunden,
	naechsteStunde,
	stundeOhneAnwesenheit,
	zeitstreifen
} from './ueberblick';

const t = (id: string, start: string, gruppe = 'fuechse', extra: Partial<KalenderTermin> = {}) =>
	({ id, start, titel: id, ort: 'Pfarrheim', gruppe, ...extra }) as KalenderTermin;

const termine = [
	t('alt-1', '2026-11-06T16:00'),
	t('alt-2', '2026-11-13T16:00'),
	t('alt-3', '2026-11-20T16:00'),
	t('alt-4', '2026-11-27T16:00'),
	t('heute', '2026-11-29T10:00'),
	t('fremd', '2026-12-01T16:00', 'wichtel'),
	t('bald', '2026-12-04T16:00'),
	t('fei', '2026-12-08T00:00', 'pfarre', { feiertag: true, titel: 'Mariä Empfängnis' })
];

describe('Gruppenraum-Überblick (User 30.11.)', () => {
	it('Zeitstreifen: 14 Tage ab heute, nur eigene Termine, Feiertag eigens, Monatsanfang markiert', () => {
		const s = zeitstreifen(termine, 'fuechse', '2026-11-29');
		expect(s).toHaveLength(14);
		expect(s[0]).toMatchObject({ tag: '2026-11-29', monatsbeginn: true });
		expect(s[0].termine.map((x) => x.id)).toEqual(['heute']);
		expect(s[2]).toMatchObject({ tag: '2026-12-01', monatsbeginn: true, termine: [] });
		expect(s[5].termine.map((x) => x.id)).toEqual(['bald']);
		expect(s[9]).toMatchObject({ feiertag: 'Mariä Empfängnis', termine: [] });
		expect(s[1].monatsbeginn).toBe(false);
	});

	it('nächste Stunde: heute zählt, fremde Gruppen und Feiertage nicht', () => {
		expect(naechsteStunde(termine, 'fuechse', '2026-11-29')?.id).toBe('heute');
		expect(naechsteStunde(termine, 'fuechse', '2026-11-30')?.id).toBe('bald');
		expect(naechsteStunde(termine, 'fuechse', '2026-12-05')).toBeUndefined();
	});

	it('letzte Stunden: nur mit Anwesenheit, vor heute, älteste zuerst, höchstens n', () => {
		const anw = { 'alt-1': [], 'alt-2': ['k'], 'alt-3': [], 'alt-4': ['k'], heute: ['k'] };
		expect(letzteStunden(termine, anw, 'fuechse', '2026-11-29').map((x) => x.id)).toEqual([
			'alt-1',
			'alt-2',
			'alt-3',
			'alt-4'
		]);
		expect(letzteStunden(termine, anw, 'fuechse', '2026-11-29', 2).map((x) => x.id)).toEqual([
			'alt-3',
			'alt-4'
		]);
		expect(letzteStunden(termine, { 'alt-2': [] }, 'fuechse', '2026-11-29')).toHaveLength(1);
	});

	it('Stunde ohne Anwesenheit: jüngste bis heute, höchstens 14 Tage zurück', () => {
		expect(stundeOhneAnwesenheit(termine, {}, 'fuechse', '2026-11-29')?.id).toBe('heute');
		expect(stundeOhneAnwesenheit(termine, { heute: [] }, 'fuechse', '2026-11-29')?.id).toBe(
			'alt-4'
		);
		const alle = Object.fromEntries(termine.map((x) => [x.id, []]));
		expect(stundeOhneAnwesenheit(termine, alle, 'fuechse', '2026-11-29')).toBeUndefined();
		expect(
			stundeOhneAnwesenheit(
				termine,
				{ heute: [], 'alt-4': [], 'alt-3': [] },
				'fuechse',
				'2026-11-29'
			)
		).toBeUndefined();
	});

	it('Geburtstage: nächste 7 Tage samt Jahreswechsel und 29. Februar', () => {
		const kinder = [
			{ id: 'a', geburtsdatum: '2017-12-02' },
			{ id: 'b', geburtsdatum: '2016-11-29' },
			{ id: 'c', geburtsdatum: '2018-12-20' },
			{ id: 'd' }
		];
		expect(geburtstageBald(kinder, '2026-11-29')).toEqual([
			{ kindId: 'b', tag: '2026-11-29', alter: 10 },
			{ kindId: 'a', tag: '2026-12-02', alter: 9 }
		]);
		expect(geburtstageBald([{ id: 'n', geburtsdatum: '2018-01-02' }], '2026-12-30')).toEqual([
			{ kindId: 'n', tag: '2027-01-02', alter: 9 }
		]);
		expect(geburtstageBald([{ id: 's', geburtsdatum: '2016-02-29' }], '2027-02-25')).toEqual([
			{ kindId: 's', tag: '2027-02-28', alter: 11 }
		]);
	});
});
