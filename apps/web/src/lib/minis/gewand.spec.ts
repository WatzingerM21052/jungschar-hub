import { describe, expect, it } from 'vitest';
import {
	GEWAND_MAX_ZEICHEN,
	GEWAND_VORSCHLAEGE,
	gewandFehler,
	gewandGlockeText,
	gewandGleich,
	gewandMeldungTitel,
	gewandNormal,
	gewandOffen,
	gewandText,
	istGewandGroesse,
	naechsteGewandGroesse
} from './gewand';

describe('Gewandgröße als Freitext (P9f2c, Issue #145 Punkt 1)', () => {
	it('Vorschläge: 100–180 in 5er, XS–XXL, 1–6, in Gruppen', () => {
		const werte = GEWAND_VORSCHLAEGE.map((v) => v.wert);
		expect(werte.slice(0, 3)).toEqual(['100', '105', '110']);
		expect(werte).toContain('180');
		expect(werte).not.toContain('185');
		expect(werte.filter((w) => /^[XSML]/.test(w))).toEqual(['XS', 'S', 'M', 'L', 'XL', 'XXL']);
		expect(werte.slice(-6)).toEqual(['1', '2', '3', '4', '5', '6']);
		expect(GEWAND_VORSCHLAEGE).toHaveLength(17 + 6 + 6);
		expect(new Set(GEWAND_VORSCHLAEGE.map((v) => v.gruppe)).size).toBe(3);
	});
	it('gültig: getrimmt, nicht leer, höchstens 10 Zeichen; alte Zahlen bleiben gültig', () => {
		expect(GEWAND_MAX_ZEICHEN).toBe(10);
		expect(istGewandGroesse('170')).toBe(true);
		expect(istGewandGroesse(' M ')).toBe(true);
		expect(istGewandGroesse('2')).toBe(true);
		expect(istGewandGroesse('142')).toBe(true);
		expect(istGewandGroesse('Gr. 38/40')).toBe(true);
		expect(istGewandGroesse('')).toBe(false);
		expect(istGewandGroesse('   ')).toBe(false);
		expect(istGewandGroesse('12345678901')).toBe(false);
		expect(gewandFehler('')).toBe('Bitte eine Größe eingeben, z. B. 140, M oder 2.');
		expect(gewandFehler('12345678901')).toBe('Höchstens 10 Zeichen.');
		expect(gewandFehler(' 140 ')).toBeNull();
	});
	it('normal: getrimmt, Leerraum zusammengefasst, Schreibweise der Vorschläge', () => {
		expect(gewandNormal('  140 ')).toBe('140');
		expect(gewandNormal('m')).toBe('M');
		expect(gewandNormal('x l')).toBe('XL');
		expect(gewandNormal('Gr.  3')).toBe('Gr. 3');
	});
	it('gleich: ohne Groß/Klein und Leerzeichen', () => {
		expect(gewandGleich('XL', 'x l')).toBe(true);
		expect(gewandGleich(' 140', '140 ')).toBe(true);
		expect(gewandGleich('M', 'L')).toBe(false);
		expect(gewandGleich(undefined, 'M')).toBe(false);
		expect(gewandGleich(undefined, undefined)).toBe(true);
	});
	it('nächste Größe als Vorschlag beim Erledigen', () => {
		expect(naechsteGewandGroesse('140')).toBe('145');
		expect(naechsteGewandGroesse('180')).toBe('180');
		expect(naechsteGewandGroesse('m')).toBe('L');
		expect(naechsteGewandGroesse('XXL')).toBe('XXL');
		expect(naechsteGewandGroesse('2')).toBe('3');
		expect(naechsteGewandGroesse('6')).toBe('6');
		expect(naechsteGewandGroesse('Gr. 3')).toBe('Gr. 3');
		expect(naechsteGewandGroesse(undefined)).toBe('140');
	});
	it('Text: Größe oder „nicht bekannt“', () => {
		expect(gewandText('140')).toBe('140');
		expect(gewandText('M')).toBe('M');
		expect(gewandText(undefined)).toBe('nicht bekannt');
	});
	it('Meldung offen bis erledigt; Titel für die Leitung, Glocke ohne Namen', () => {
		const m = { id: 'gw1', miniId: 'k-elias', am: '2026-11-20T10:00', groesse: '140' };
		expect(gewandOffen(m)).toBe(true);
		expect(gewandOffen({ ...m, erledigt: { am: '2026-11-21T09:00', ergebnis: 'passt' } })).toBe(
			false
		);
		expect(gewandMeldungTitel('Elias', '140')).toBe('Elias: Gewand wird zu klein (jetzt 140)');
		expect(gewandMeldungTitel('Elias', undefined)).toBe(
			'Elias: Gewand wird zu klein (Größe nicht bekannt)'
		);
		expect(gewandGlockeText({ ergebnis: 'neu', groesse: 'M' })).toBe('Gewandgröße aktualisiert: M');
		expect(gewandGlockeText({ ergebnis: 'passt' })).toBe(
			'Das Gewand passt laut Minis-Verantwortlichen noch.'
		);
	});
});
