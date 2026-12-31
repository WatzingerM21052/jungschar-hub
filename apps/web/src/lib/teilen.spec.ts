import { describe, expect, it } from 'vitest';
import type { KalenderTermin } from './demo/termine';
import { undListe } from './namenListe';
import { aktionText, terminTeilbar, terminText } from './teilen';

const aktion = {
	titel: 'Herbstausflug',
	beginn: '2026-11-07T08:30',
	ende: '2026-11-07T17:00',
	ort: 'Pfarrheim',
	kosten: '12 €',
	anmeldeschluss: '2026-10-30'
};
const termin: KalenderTermin = {
	id: 't',
	start: '2026-10-16T16:00',
	ende: '2026-10-16T17:30',
	titel: 'Gruppenstunde Füchse',
	ort: 'Pfarrheim',
	gruppe: 'fuechse',
	fuer: ['k-lena'],
	hinweis: 'Lena bringt Kuchen'
};

describe('Text zum Teilen', () => {
	it('Aktion an einem Tag, mit Anmeldeschluss', () => {
		expect(aktionText(aktion, 'https://x.at/a', true)).toBe(
			'Herbstausflug\nSa, 7. November 2026, 8:30 bis 17:00 Uhr\nWo: Pfarrheim\nKosten: 12 €\nAnmeldung bis 30. Oktober: https://x.at/a'
		);
	});
	it('Lager über mehrere Tage, Anmeldung vorbei', () => {
		const text = aktionText({ ...aktion, ende: '2026-11-09T12:00', kosten: '' }, 'L', false);
		expect(text).toContain(
			'7.–9. November 2026 (7. November, 8:30 Uhr bis 9. November, 12:00 Uhr)'
		);
		expect(text).toContain('Mehr dazu: L');
		expect(text).not.toMatch(/Anmeldung|Kosten/);
	});
	it('Termin ohne Hinweis und ohne Kinder', () => {
		const text = terminText(termin, false);
		expect(text).toMatch(
			/^Gruppenstunde Füchse\nFreitag, 16\. Oktober 2026, .*Uhr\nWo: Pfarrheim$/
		);
		expect(text).not.toMatch(/Lena/i);
	});
	it('Abgesagt steht vorne', () => {
		expect(terminText(termin, true)).toMatch(/^Abgesagt: Gruppenstunde/);
	});
	it('Extra-Dienste lassen sich nicht teilen, dort kann ein Name stehen', () => {
		expect(terminTeilbar({ ...termin, extra: true })).toBe(false);
		expect(terminTeilbar(termin)).toBe(true);
	});
	it('zählt Namen auf', () => {
		expect([[], ['Ida'], ['Ida', 'Max'], ['Ida', 'Max', 'Lea']].map(undListe)).toEqual([
			'',
			'Ida',
			'Ida und Max',
			'Ida, Max und Lea'
		]);
	});
});
