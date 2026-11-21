import { describe, expect, it } from 'vitest';
import type { Dienstwoche } from './dienstwochen';
import {
	abfrageOffen,
	abfrageStand,
	abfrageStandText,
	darfErinnern,
	ferienBisher,
	ferienFehler,
	ferienTage,
	ferienWocheText,
	ferienWochen,
	fristFehler,
	fristVorschlag,
	istFerienwoche,
	OOE_FERIEN,
	tagPunkt,
	type Ferien,
	type FerienAbfrage
} from './ferien';

/*
 * P9f2b §2: Ferienwochen (mindestens 4 von 7 Tagen), Ferien-Abfrage an die
 * Familien. Geprüft wird mit eigenen Test-Ferien, nicht mit den echten Daten.
 * 20.12. und 27.12.2026 sowie 3.1. und 14.2.2027 sind Sonntage.
 */
const W: Ferien = { id: 'w', name: 'Weihnachtsferien', von: '2026-12-24', bis: '2027-01-06' };
const S: Ferien = { id: 's', name: 'Semesterferien', von: '2027-02-15', bis: '2027-02-20' };

describe('Ferienwochen (P9f2b §2.1)', () => {
	it('Grenze 3/4 Tage und Jahreswechsel', () => {
		expect(ferienTage([W], '2026-12-20')).toBe(3); // 24.–26.12.
		expect(istFerienwoche([W], '2026-12-20')).toBe(false);
		expect(ferienTage([W], '2026-12-27')).toBe(7);
		expect(ferienTage([W], '2027-01-03')).toBe(4); // 3.–6.1.
		expect(istFerienwoche([W], '2027-01-03')).toBe(true);
		expect(istFerienwoche([{ ...S, von: '2027-02-17' }], '2027-02-14')).toBe(true); // Mi–Sa
		expect(istFerienwoche([{ ...S, von: '2027-02-18' }], '2027-02-14')).toBe(false); // Do–Sa
	});
	it('überlappende Zeiträume zählen jeden Tag einmal', () => {
		const autonom: Ferien = { id: 'x', name: 'Schulautonom', von: '2027-02-19', bis: '2027-02-20' };
		expect(ferienTage([{ ...S, von: '2027-02-18' }, autonom], '2027-02-14')).toBe(3);
	});
	it('Ferienwochen im Zeitraum, Nummer ab Ferienbeginn, Text', () => {
		const r = ferienWochen([W, S], '2026-12-13', '2027-02-28');
		expect(r.map((w) => w.beginn)).toEqual(['2026-12-27', '2027-01-03', '2027-02-14']);
		expect(r.map((w) => w.nummer)).toEqual([1, 2, 1]);
		expect(r[0]).toMatchObject({ ferienId: 'w', name: 'Weihnachtsferien' });
		expect(ferienWocheText(r[1])).toBe('Weihnachtsferien · 2. Woche (3.1.–9.1.)');
		expect(ferienWochen([W], '2027-01-03', '2027-01-31').map((w) => w.nummer)).toEqual([2]);
		expect(ferienWocheText({ beginn: '2027-01-03', ferienId: '', name: 'Ferien', nummer: 0 })).toBe(
			'Ferien (3.1.–9.1.)'
		);
		expect(tagPunkt('2026-11-27')).toBe('27.11.');
	});
	it('Eingabe der Leitung prüfen', () => {
		expect(ferienFehler({ name: ' ', von: '2027-02-15', bis: '2027-02-20' })).toBe(
			'Bitte einen Namen eingeben.'
		);
		expect(ferienFehler({ name: 'x'.repeat(41), von: '2027-02-15', bis: '2027-02-20' })).toBe(
			'Höchstens 40 Zeichen.'
		);
		expect(ferienFehler({ name: 'Autonom', von: '', bis: '2027-02-20' })).toBe(
			'Bitte Beginn und Ende wählen.'
		);
		expect(ferienFehler({ name: 'Autonom', von: '2027-02-21', bis: '2027-02-20' })).toBe(
			'Das Ende liegt vor dem Beginn.'
		);
		expect(ferienFehler({ name: 'Autonom', von: '2027-02-20', bis: '2027-02-20' })).toBeNull();
	});
	it('die hinterlegte Tabelle ist gültig (ohne die Daten selbst zu prüfen)', () => {
		const ids = OOE_FERIEN.map((f) => f.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const f of OOE_FERIEN) expect(ferienFehler(f)).toBeNull();
		const sortiert = [...OOE_FERIEN].sort((a, b) => a.von.localeCompare(b.von));
		expect(OOE_FERIEN).toEqual(sortiert);
		// 2027/28 ist noch nicht offiziell veröffentlicht (Stand 21.11.2026), siehe Kommentar.
		expect(OOE_FERIEN.some((f) => f.name === 'Sommerferien' && f.von.startsWith('2026'))).toBe(
			true
		);
		expect(OOE_FERIEN.some((f) => f.name === 'Sommerferien' && f.von.startsWith('2027'))).toBe(
			true
		);
	});
});

describe('Ferien-Abfrage (P9f2b §2.2)', () => {
	const a = (mehr: Partial<FerienAbfrage> = {}): FerienAbfrage => ({
		id: 'fa1',
		wochen: ['2027-02-14'],
		frist: '2026-11-27',
		gestartet: '2026-11-20T10:00',
		antworten: [],
		nirgends: [],
		...mehr
	});
	it('Frist: Vorschlag heute + 7, mindestens morgen, vor dem ersten Plan-Sonntag', () => {
		expect(fristVorschlag('2026-11-20', '2027-01-10')).toBe('2026-11-27');
		expect(fristVorschlag('2026-11-20', '2026-11-24')).toBe('2026-11-23');
		expect(fristVorschlag('2026-11-20', '2026-11-21')).toBeUndefined();
		expect(fristFehler('', '2026-11-20', '2027-01-10')).toBe('Bitte ein Datum wählen.');
		expect(fristFehler('2026-11-20', '2026-11-20', '2027-01-10')).toBe(
			'Die Frist muss frühestens morgen sein.'
		);
		expect(fristFehler('2027-01-10', '2026-11-20', '2027-01-10')).toBe(
			'Die Frist muss vor dem ersten Plan-Sonntag liegen.'
		);
		expect(fristFehler('2026-11-27', '2026-11-20', '2027-01-10')).toBeNull();
	});
	it('offen bis einschließlich Frist, nicht nach „beenden“', () => {
		expect(abfrageOffen(a(), '2026-11-27')).toBe(true);
		expect(abfrageOffen(a(), '2026-11-28')).toBe(false);
		expect(abfrageOffen(a({ beendet: '2026-11-21T08:00' }), '2026-11-21')).toBe(false);
	});
	it('Stand je Familie, Text, Erinnern höchstens einmal am Tag', () => {
		const x = a({
			antworten: [
				{ familie: 'f1', miniId: 'k-a', wochen: [], am: '2026-11-21T10:00' },
				{ familie: 'fremd', miniId: 'k-z', wochen: [], am: '2026-11-21T10:00' }
			],
			nirgends: ['f2']
		});
		expect(abfrageStand(x, ['f1', 'f2', 'f3'])).toEqual({
			geantwortet: ['f1', 'f2'],
			offen: ['f3']
		});
		expect(abfrageStandText(8, 12)).toBe('8 von 12 Familien haben geantwortet');
		expect(abfrageStandText(1, 12)).toBe('1 von 12 Familien hat geantwortet');
		expect(abfrageStandText(1, 1)).toBe('1 von 1 Familie hat geantwortet');
		expect(darfErinnern(x, '2026-11-21')).toBe(true);
		expect(darfErinnern({ ...x, erinnert: '2026-11-21' }, '2026-11-21')).toBe(false);
		expect(darfErinnern(x, '2026-11-28')).toBe(false); // Frist vorbei
	});
	it('Ferienwochen bisher: veröffentlichte Wochen im Zeitraum, ohne Wochen für alle', () => {
		const w = (beginn: string, minis: string[], mehr: Partial<Dienstwoche> = {}): Dienstwoche => ({
			id: `dw-${beginn}`,
			beginn,
			minis,
			veroeffentlicht: true,
			...mehr
		});
		const wochen = [
			w('2026-12-27', ['k-a', 'k-b']),
			w('2027-01-03', ['k-a'], { veroeffentlicht: false }),
			w('2027-01-10', ['k-b']),
			w('2027-02-14', [], { alle: true }),
			w('2025-12-28', ['k-b'])
		];
		const z = ferienBisher(wochen, [W, S], '2026-01-01', '2027-03-01');
		expect(z.get('k-a')).toBe(1);
		expect(z.get('k-b')).toBe(1);
	});
});
