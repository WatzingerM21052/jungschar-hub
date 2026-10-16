import { describe, expect, it } from 'vitest';
import { familie, gruppenText, jugendliche, kinderFuer, meineMinis, termineFuer } from './familie';
import type { KalenderTermin } from './termine';

const termin = (gruppe: KalenderTermin['gruppe'], fuer?: string[]): KalenderTermin => ({
	id: `t-${gruppe}`,
	start: '2026-10-20T16:00',
	titel: 'Test',
	ort: 'Pfarrheim',
	gruppe,
	fuer
});

describe('Familie und Konten', () => {
	it('ordnet Gruppentermine über die Gruppen der Kinder zu', () => {
		expect(kinderFuer(termin('fuechse'), familie.kinder).map((k) => k.vorname)).toEqual([
			'Lena',
			'Jonas'
		]);
		expect(kinderFuer(termin('minis'), familie.kinder).map((k) => k.vorname)).toEqual(['Jonas']);
		expect(kinderFuer(termin('wichtel'), familie.kinder)).toEqual([]);
	});

	it('nimmt bei Aktionen die angemeldeten Kinder', () => {
		expect(kinderFuer(termin('aktion', ['k-lena']), familie.kinder).map((k) => k.vorname)).toEqual([
			'Lena'
		]);
	});

	it('beschreibt Kinder in mehreren Gruppen', () => {
		expect(gruppenText(familie.kinder[1])).toBe('Füchse + Minis');
		expect(gruppenText(jugendliche)).toBe('Minis');
	});

	it('zeigt jedem Konto die passenden Termine', () => {
		const alle = [termin('fuechse'), termin('wichtel'), termin('minis'), termin('pfarre')];
		expect(termineFuer(alle, 'eltern', null)).toHaveLength(4);
		expect(termineFuer(alle, 'eltern', 'k-jonas').map((t) => t.gruppe)).toEqual([
			'fuechse',
			'minis'
		]);
		expect(termineFuer(alle, 'eltern', 'k-lena').map((t) => t.gruppe)).toEqual(['fuechse']);
		expect(termineFuer(alle, 'jugend', null).map((t) => t.gruppe)).toEqual(['minis', 'pfarre']);
		expect(termineFuer(alle, 'leitung', 'k-lena')).toHaveLength(4);
	});

	it('kennt die eigenen Minis je Konto', () => {
		expect(meineMinis('eltern')).toEqual(['Jonas']);
		expect(meineMinis('jugend')).toEqual(['Sophie']);
		expect(meineMinis('leitung')).toEqual([]);
	});
});
