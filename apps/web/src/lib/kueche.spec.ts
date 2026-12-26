import { describe, expect, it } from 'vitest';
import { startAktionen } from './demo/aktionen';
import { anmeldungen } from './demo/anmeldungen';
import { allergenZeilen, kuechenZahlen, namenGruppen, type KuechenKind } from './kueche';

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

	const kind = (name: string, mehr: Partial<KuechenKind> = {}): KuechenKind => ({
		id: name,
		name,
		ohneAngabe: false,
		allergene: [],
		ernaehrung: 'alles',
		hinweis: false,
		...mehr
	});
	const kinder = [
		kind('Ada', { allergene: ['G'] }),
		kind('Ben', { allergene: ['A', 'G'], ernaehrung: 'vegan', hinweis: true }),
		kind('Cem', { ernaehrung: 'vegetarisch' }),
		kind('Dora', { ohneAngabe: true })
	];
	const ohneErnaehrung = kind('Finn', { ernaehrung: 'offen' });

	it('zählt feste Plätze; ohne Angabe und Warteliste stehen eigens', () => {
		const z = kuechenZahlen([
			...kinder.map((k) => ({ ...k, status: 'angemeldet' as const })),
			{ ...kind('Emil', { allergene: ['E'] }), status: 'warteliste' as const }
		]);
		expect(z).toEqual({
			gesamt: 4,
			wartend: 1,
			ohneAngabe: 1,
			mitAllergie: 2,
			ernaehrung: { alles: 1, vegetarisch: 1, vegan: 1, offen: 0 },
			allergene: { G: 2, A: 1 },
			hinweise: 1
		});
		// Reihenfolge der gesetzlichen Liste, leere fehlen.
		expect(allergenZeilen(z).map((a) => [a.id, a.anzahl])).toEqual([
			['A', 1],
			['G', 2]
		]);
	});

	it('Namen: wer keine Angaben hat, steht zuoberst und nirgends sonst', () => {
		expect(namenGruppen([ohneErnaehrung]).map((g) => [g.id, g.namen])).toEqual([
			['offen', ['Finn']]
		]);
		expect(namenGruppen(kinder).map((g) => [g.id, g.namen])).toEqual([
			['ohne', ['Dora']],
			['A', ['Ben']],
			['G', ['Ada', 'Ben']],
			['vegetarisch', ['Cem']],
			['vegan', ['Ben']],
			['hinweis', ['Ben']]
		]);
	});

	it('Testversion: Kinder ohne gültige Einwilligung haben „keine Angabe“', () => {
		const jonas = Object.values(anmeldungen)
			.flat()
			.filter((a) => a.vorname === 'Jonas' && a.ohneAngabe);
		expect(jonas.length).toBeGreaterThan(0);
		for (const a of jonas) expect(a.allergene).toEqual([]);
	});
});
