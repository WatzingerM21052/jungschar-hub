import { describe, expect, it } from 'vitest';
import { zeilenAusStuecken } from './pdfZeilen';

/* PDF-Zeilen (Block E2b): Stücke mit Position, wie pdf.js sie liefert. */
const t = (str: string, x: number, y: number, h = 10) => ({
	str,
	transform: [h, 0, 0, h, x, y],
	height: h,
	// Breite wie bei einer üblichen Schrift: etwa halbe Höhe je Zeichen.
	width: str.length * h * 0.5
});

describe('zeilenAusStuecken', () => {
	it('ordnet von oben nach unten und links nach rechts, mit Leerzeichen bei Lücken', () => {
		expect(
			zeilenAusStuecken([
				t('Mehl', 70, 680),
				t('Zutaten', 40, 700),
				t('200 g', 40, 680.8),
				t('Kaiser', 40, 740, 16),
				t('schmarrn', 92, 740, 16),
				t('', 0, 0),
				t('  ', 10, 10)
			])
		).toEqual(['Kaiser schmarrn', 'Zutaten', '200 g Mehl']);
	});

	it('Stücke ohne Lücke werden zusammengeschrieben', () => {
		expect(zeilenAusStuecken([t('Kaiser', 40, 700), t('schmarrn', 70, 700)])).toEqual([
			'Kaiserschmarrn'
		]);
	});

	it('kaputte Einträge stören nicht', () => {
		expect(zeilenAusStuecken([{ str: 'x', transform: [] }, t('ok', 1, 1)])).toEqual(['ok']);
	});
});
