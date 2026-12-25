import { describe, expect, it } from 'vitest';
import { essenAnpassen, tageAnpassen, tageZwischen } from './lagerTage';
import type { LagerTag } from './lagerplan';

const tag = (datum: string, voll = false): LagerTag => ({
	datum,
	bloecke: voll ? { vormittag: { wer: [] } } : {}
});

describe('Lagertage', () => {
	it('zählt über Monatsende und Zeitumstellung', () => {
		expect(tageZwischen('2027-03-27', '2027-04-01')).toHaveLength(6);
		expect(tageZwischen('2027-07-12', '2027-07-12')).toEqual(['2027-07-12']);
	});
	it('nimmt das Programm bei einer Verschiebung mit', () => {
		const alt = [tag('2027-07-12', true), tag('2027-07-13')];
		const neu = tageAnpassen(alt, '2027-07-19', '2027-07-21')!;
		expect(neu.map((t) => t.datum)).toEqual(['2027-07-19', '2027-07-20', '2027-07-21']);
		expect(neu[0].bloecke).toEqual(alt[0].bloecke);
		expect(essenAnpassen({ '2027-07-13|mittag': { gericht: 'suppe' } }, alt, neu)).toEqual({
			'2027-07-20|mittag': { gericht: 'suppe' }
		});
	});
	it('lässt nur leere Tage wegfallen', () => {
		expect(
			tageAnpassen([tag('2027-07-12'), tag('2027-07-13')], '2027-07-12', '2027-07-12')
		).toHaveLength(1);
		expect(
			tageAnpassen([tag('2027-07-12'), tag('2027-07-13', true)], '2027-07-12', '2027-07-12')
		).toBeNull();
	});
});
