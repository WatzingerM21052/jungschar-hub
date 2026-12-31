import { describe, expect, it } from 'vitest';
import { FRIST_STANDARD, fristFuer, fristText, restTage, TAG_MS, tageMoeglich } from './fristen';

const jetzt = Date.UTC(2027, 0, 10, 12);

describe('Fristen im Papierkorb', () => {
	it('Standard: Leitung 30 Tage, Familie sofort endgültig', () => {
		expect(fristText(FRIST_STANDARD.leitung)).toBe('30 Tage im Papierkorb');
		expect(fristText(FRIST_STANDARD.familie)).toBe('sofort endgültig');
	});
	it('bei der Familie zählt der Tag des Antrags, nicht der des Löschens', () => {
		const fristen = { leitung: 30, familie: 14 };
		expect(fristFuer('familie', fristen, jetzt, jetzt)).toBe(14);
		expect(fristFuer('familie', fristen, jetzt - 20 * TAG_MS, jetzt)).toBe(8);
		expect(tageMoeglich('familie', jetzt - 40 * TAG_MS, jetzt)).toBe(0);
	});
	it('Resttage stimmen auch, wenn die Uhr am Gerät etwas nachgeht', () => {
		expect(restTage(jetzt + 5 * TAG_MS, jetzt)).toBe(5);
		expect(restTage(jetzt + 5 * TAG_MS, jetzt - 30_000)).toBe(5);
		expect(restTage(jetzt + 60_000, jetzt)).toBe(1);
		expect(restTage(jetzt, jetzt)).toBe(0);
	});
});
