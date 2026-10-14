import { describe, expect, it } from 'vitest';
import { hatFehler, pruefeInfo, pruefeTermin, type TerminEingabe } from './eingaben';

const gut: TerminEingabe = {
	titel: 'Gruppenstunde Füchse',
	datum: '2026-10-30',
	beginn: '16:00',
	ende: '17:30',
	ort: 'Pfarrheim',
	hinweis: ''
};

describe('Termin prüfen', () => {
	it('akzeptiert einen vollständigen Termin', () => {
		expect(pruefeTermin(gut, '2026-10-14')).toEqual({});
	});

	it('verlangt Titel, Datum, Beginn und Ort', () => {
		const f = pruefeTermin(
			{ titel: '  ', datum: '', beginn: '', ende: '', ort: '', hinweis: '' },
			'2026-10-14'
		);
		expect(Object.keys(f).sort()).toEqual(['beginn', 'datum', 'ort', 'titel']);
	});

	it('lehnt vergangene und unmögliche Daten ab', () => {
		expect(pruefeTermin({ ...gut, datum: '2026-10-13' }, '2026-10-14').datum).toMatch(
			/Vergangenheit/
		);
		expect(pruefeTermin({ ...gut, datum: '2027-02-31' }, '2026-10-14').datum).toMatch(
			/gibt es nicht/
		);
	});

	it('verlangt ein Ende nach dem Beginn', () => {
		expect(pruefeTermin({ ...gut, ende: '15:00' }, '2026-10-14').ende).toBeDefined();
		expect(pruefeTermin({ ...gut, ende: '' }, '2026-10-14')).toEqual({});
	});

	it('begrenzt die Länge', () => {
		expect(pruefeTermin({ ...gut, titel: 'x'.repeat(81) }, '2026-10-14').titel).toBeDefined();
		expect(pruefeTermin({ ...gut, hinweis: 'x'.repeat(141) }, '2026-10-14').hinweis).toBeDefined();
	});

	it('lehnt falsche Uhrzeiten ab', () => {
		expect(pruefeTermin({ ...gut, beginn: '25:00' }, '2026-10-14').beginn).toBeDefined();
	});
});

describe('Info prüfen', () => {
	it('verlangt Betreff und Nachricht', () => {
		expect(hatFehler(pruefeInfo({ betreff: '', nachricht: ' ' }))).toBe(true);
		expect(pruefeInfo({ betreff: 'Laternen', nachricht: 'Bitte mitbringen.' })).toEqual({});
	});

	it('begrenzt die Nachricht auf 1000 Zeichen', () => {
		expect(pruefeInfo({ betreff: 'x', nachricht: 'x'.repeat(1001) }).nachricht).toBeDefined();
	});
});
