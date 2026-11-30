import { describe, expect, it } from 'vitest';
import type { Kind } from './modell';
import {
	aenderungAnwenden,
	aenderungText,
	alterAm,
	datumText,
	erlaubnisKatalog,
	erlaubnisStand,
	geburtstagText,
	kindUntertitel,
	vorschlagFuer
} from './stammblatt';

const kind = (): Kind => ({
	id: 'k1',
	vorname: 'Anna',
	nachname: 'Test',
	geburtsdatum: '2017-03-14',
	gruppen: ['a'],
	status: 'aktiv',
	erlaubnisse: { alleinHeim: false, privatauto: true },
	abholung: [],
	notfall: { kontakte: [], allergene: ['G'] },
	vorschlaege: [],
	eltern: [],
	einwilligung: {}
});

describe('Stammblatt-Hilfen', () => {
	it('rechnet das Alter am Stichtag, Geburtstag mitgezählt', () => {
		expect(alterAm('2017-03-14', '2026-03-13')).toBe(8);
		expect(alterAm('2017-03-14', '2026-03-14')).toBe(9);
		expect(alterAm('2017-03-14', '2026-10-18')).toBe(9);
	});

	it('schreibt Geburtstag und Datum auf Deutsch', () => {
		expect(geburtstagText('2017-03-14')).toBe('14. März');
		expect(datumText('2017-03-14')).toBe('14.03.2017');
	});

	it('zählt Erlaubnisse: ja, nein, offen', () => {
		expect(erlaubnisStand({ alleinHeim: false, privatauto: true })).toEqual({
			ja: 1,
			nein: 1,
			offen: erlaubnisKatalog.length - 2
		});
	});

	it('wendet Allergie-Änderungen ohne Doppelte an', () => {
		const k = kind();
		aenderungAnwenden(k, { bereich: 'allergie', allergen: 'G', hinzufuegen: true });
		expect(k.notfall.allergene).toEqual(['G']);
		aenderungAnwenden(k, { bereich: 'allergie', allergen: 'C', hinzufuegen: true });
		expect(k.notfall.allergene).toEqual(['G', 'C']);
		aenderungAnwenden(k, { bereich: 'allergie', allergen: 'G', hinzufuegen: false });
		expect(k.notfall.allergene).toEqual(['C']);
	});

	it('wendet Erlaubnis-Änderungen an', () => {
		const k = kind();
		aenderungAnwenden(k, { bereich: 'erlaubnis', erlaubnis: 'alleinHeim', wert: true });
		expect(k.erlaubnisse.alleinHeim).toBe(true);
	});

	it('findet den jüngsten Vorschlag zu einem Feld', () => {
		const k = kind();
		k.vorschlaege = [
			{
				id: 'v1',
				aenderung: { bereich: 'allergie', allergen: 'G', hinzufuegen: true },
				vonId: 'p-katrin',
				vonName: 'Katrin',
				datum: '2026-10-01',
				vorher: false
			},
			{
				id: 'v2',
				aenderung: { bereich: 'erlaubnis', erlaubnis: 'rad', wert: false },
				vonId: 'p-katrin',
				vonName: 'Katrin',
				datum: '2026-10-02',
				vorher: true
			}
		];
		expect(vorschlagFuer(k, { bereich: 'allergie', allergen: 'G' })?.id).toBe('v1');
		expect(vorschlagFuer(k, { bereich: 'erlaubnis', erlaubnis: 'rad' })?.id).toBe('v2');
		expect(vorschlagFuer(k, { bereich: 'allergie', allergen: 'C' })).toBeUndefined();
	});

	it('beschreibt Änderungen lesbar', () => {
		expect(aenderungText({ bereich: 'allergie', allergen: 'G', hinzufuegen: true })).toBe(
			'Allergie ergänzt: Milch (inkl. Laktose)'
		);
		expect(aenderungText({ bereich: 'erlaubnis', erlaubnis: 'rad', wert: false })).toBe(
			'Mit dem Rad: nein'
		);
	});
});

describe('kindUntertitel (Paket 5: gleich für Familie und Leitung)', () => {
	it('Alter, Geburtstag und Gruppen', () => {
		expect(kindUntertitel('2018-03-15', '2026-11-30', ['Füchse'])).toBe(
			'8 Jahre · Geburtstag 15. März · Füchse'
		);
		expect(kindUntertitel('2018-03-15', '2026-11-30', ['Füchse', 'Minis'])).toBe(
			'8 Jahre · Geburtstag 15. März · Füchse, Minis'
		);
	});
	it('ohne Geburtsdatum und ohne Gruppe', () => {
		expect(kindUntertitel(undefined, '2026-11-30', [])).toBe('Alter offen · ohne Gruppe');
	});
});
