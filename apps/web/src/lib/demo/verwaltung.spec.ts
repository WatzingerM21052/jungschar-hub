import { describe, expect, it } from 'vitest';
import { ichIds, startKinder, startPersonen, startVerwaltungsgruppen } from './verwaltung';

describe('Startdaten der Verwaltung', () => {
	it('hat für jede Stufe eine Person, Johanna ist Ursprungs-Admin', () => {
		const person = (id: string) => startPersonen.find((p) => p.id === id)!;
		expect(person(ichIds.gl)).toMatchObject({ name: 'Katrin', stufe: 'gl' });
		expect(person(ichIds.verantwortlich)).toMatchObject({
			name: 'Theresa',
			stufe: 'verantwortlich'
		});
		expect(person(ichIds.admin)).toMatchObject({ name: 'Johanna', stufe: 'admin', ursprung: true });
	});

	it('übernimmt Füchse und Wichtel mit Leitung', () => {
		expect(startVerwaltungsgruppen.map((g) => [g.id, g.name, g.leitung])).toEqual([
			['fuechse', 'Füchse', ['p-katrin', 'p-michael']],
			['wichtel', 'Wichtel', ['p-sarah', 'p-lukas']]
		]);
	});

	it('übernimmt alle 14 Kinder mit ihrer Gruppe, alle aktiv', () => {
		expect(startKinder).toHaveLength(14);
		expect(startKinder.find((k) => k.id === 'k-anna-k')).toMatchObject({
			vorname: 'Anna',
			nachname: 'Kraml',
			gruppen: ['fuechse'],
			status: 'aktiv'
		});
		expect(startKinder.find((k) => k.id === 'k-ida')?.gruppen).toEqual(['wichtel']);
		expect(startKinder.every((k) => k.status === 'aktiv')).toBe(true);
	});

	it('jede Leitungsperson gibt es auch als Person', () => {
		const ids = startPersonen.map((p) => p.id);
		for (const g of startVerwaltungsgruppen) for (const l of g.leitung) expect(ids).toContain(l);
	});
});
