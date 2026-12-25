import { describe, expect, it } from 'vitest';
import { startAktionen } from './demo/aktionen';
import { anmeldungen } from './demo/anmeldungen';
import { allergenUebersicht, ernaehrungUebersicht, ohneAllergene } from './kueche';

describe('Anmeldungen und Küche', () => {
	it('hat genau so viele Anmeldungen wie bei der Aktion angezeigt', () => {
		for (const a of startAktionen) expect(anmeldungen[a.id]).toHaveLength(a.angemeldet);
	});

	it('Lena ist beim Herbstausflug angemeldet, beim Lager noch nicht', () => {
		expect(anmeldungen['herbstausflug'].some((k) => k.vorname === 'Lena')).toBe(true);
		expect(anmeldungen['lager-2027'].some((k) => k.vorname === 'Lena')).toBe(false);
	});

	it('ordnet bei Aktionen für Füchse und Wichtel niemanden den Minis zu', () => {
		expect(anmeldungen['herbstausflug'].every((k) => k.gruppe !== 'Minis')).toBe(true);
	});

	it('übernimmt Allergien bekannter Kinder aus der Notfallkarte', () => {
		const ben = anmeldungen['herbstausflug'].find((k) => k.vorname === 'Ben');
		expect(ben?.allergene).toEqual(['A', 'G']);
	});

	it('fasst Allergene in LMIV-Reihenfolge zusammen und lässt leere weg', () => {
		const liste = [
			{
				id: '1',
				vorname: 'A',
				gruppe: 'x',
				allergene: ['G' as const],
				ernaehrung: 'alles' as const
			},
			{
				id: '2',
				vorname: 'B',
				gruppe: 'x',
				allergene: ['A' as const, 'G' as const],
				ernaehrung: 'vegan' as const
			},
			{ id: '3', vorname: 'C', gruppe: 'x', allergene: [], ernaehrung: 'vegetarisch' as const }
		];
		expect(allergenUebersicht(liste).map((z) => [z.id, z.anzahl])).toEqual([
			['A', 1],
			['G', 2]
		]);
		expect(allergenUebersicht(liste)[1].kinder).toEqual(['A', 'B']);
		expect(ernaehrungUebersicht(liste)).toEqual({ alles: 1, vegetarisch: 1, vegan: 1 });
		expect(ohneAllergene(liste)).toBe(1);
	});
});
