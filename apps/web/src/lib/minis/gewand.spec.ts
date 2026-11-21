import { describe, expect, it } from 'vitest';
import {
	GEWAND_GROESSEN,
	gewandGlockeText,
	gewandMeldungTitel,
	gewandOffen,
	gewandText,
	istGewandGroesse
} from './gewand';

describe('Gewandgröße (P9f2b §1.1)', () => {
	it('100 bis 180 in 5er-Schritten', () => {
		expect(GEWAND_GROESSEN[0]).toBe(100);
		expect(GEWAND_GROESSEN.at(-1)).toBe(180);
		expect(GEWAND_GROESSEN).toHaveLength(17);
		expect(istGewandGroesse(140)).toBe(true);
		expect(istGewandGroesse(142)).toBe(false);
		expect(istGewandGroesse(95)).toBe(false);
		expect(istGewandGroesse(185)).toBe(false);
		expect(istGewandGroesse(Number.NaN)).toBe(false);
	});
	it('Text: Zahl oder „nicht bekannt“', () => {
		expect(gewandText(140)).toBe('140');
		expect(gewandText(undefined)).toBe('nicht bekannt');
	});
	it('Meldung offen bis erledigt; Titel für die Leitung, Glocke ohne Namen', () => {
		const m = { id: 'gw1', miniId: 'k-elias', am: '2026-11-20T10:00', groesse: 140 };
		expect(gewandOffen(m)).toBe(true);
		expect(gewandOffen({ ...m, erledigt: { am: '2026-11-21T09:00', ergebnis: 'passt' } })).toBe(
			false
		);
		expect(gewandMeldungTitel('Elias', 140)).toBe('Elias: Gewand wird zu klein (jetzt 140)');
		expect(gewandMeldungTitel('Elias', undefined)).toBe(
			'Elias: Gewand wird zu klein (Größe nicht bekannt)'
		);
		expect(gewandGlockeText({ ergebnis: 'neu', groesse: 145 })).toBe(
			'Gewandgröße aktualisiert: 145'
		);
		expect(gewandGlockeText({ ergebnis: 'passt' })).toBe(
			'Das Gewand passt laut Minis-Verantwortlichen noch.'
		);
	});
});
