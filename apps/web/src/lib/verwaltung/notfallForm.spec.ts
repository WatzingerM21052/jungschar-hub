import { describe, expect, it } from 'vitest';
import { kontakteFertig, kontaktFehler } from './notfallForm';

const k = (name = '', telefon = '', beziehung = '') => ({ name, telefon, beziehung });

describe('Notfallkarte: Eingaben', () => {
	it('mindestens ein Kontakt, Name und Telefon gehören zusammen', () => {
		expect(kontaktFehler([k(), k()])[0].name).toMatch(/mindestens einen/);
		expect(kontaktFehler([k(), k('Opa', '1')])).toEqual([{}, {}]);
		expect(kontaktFehler([k('Oma'), k('', '1')])).toEqual([
			{ telefon: 'Bitte gib eine Telefonnummer an.' },
			{ name: 'Bitte gib einen Namen an.' }
		]);
		expect(kontaktFehler([k('Oma', 'abc')])[0].telefon).toMatch(/nur Ziffern/);
		expect(kontaktFehler([k('Oma', '+43 (660) 1-2/3')])).toEqual([{}]);
	});
	it('leere Kontakte fallen weg, Leerzeichen auch', () => {
		expect(kontakteFertig([k(' Oma ', ' 1 ', ' Oma '), k()])).toEqual([k('Oma', '1', 'Oma')]);
	});
});
