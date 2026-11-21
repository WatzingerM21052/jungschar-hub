import { describe, expect, it } from 'vitest';
import { idsSortiert, minisSortiert, nachRolleUndName } from './sortierung';

/* P9f2c (Issue #145 Punkt 4): Obermini → Minis → Neulinge, je alphabetisch. */
const minis = [
	{ id: 'k-zoe', name: 'Zoe' },
	{ id: 'k-amelie', name: 'Amelie', inVorbereitung: true },
	{ id: 'k-hannah', name: 'Hannah', obermini: true },
	{ id: 'k-ella', name: 'Ella' },
	{ id: 'k-elias', name: 'Elias', obermini: true },
	{ id: 'k-oeli', name: 'Ölivia' },
	{ id: 'k-rafael', name: 'Rafael', inVorbereitung: true }
];

describe('Sortierung der Minis', () => {
	it('Oberminis, dann Minis, dann Neulinge; je alphabetisch (de, Umlaute richtig)', () => {
		expect(minisSortiert(minis).map((m) => m.name)).toEqual([
			'Elias',
			'Hannah',
			'Ella',
			'Ölivia',
			'Zoe',
			'Amelie',
			'Rafael'
		]);
	});
	it('ändert die Eingabe nicht', () => {
		const kopie = [...minis];
		minisSortiert(minis);
		expect(minis).toEqual(kopie);
	});
	it('Vergleich direkt nutzbar', () => {
		expect(nachRolleUndName(minis[0], minis[2])).toBeGreaterThan(0);
	});
	it('IDs: über die Liste der Minis, Unbekannte am Ende in ihrer Reihenfolge', () => {
		expect(idsSortiert(['k-x', 'k-zoe', 'k-rafael', 'k-elias', 'k-a'], minis)).toEqual([
			'k-elias',
			'k-zoe',
			'k-rafael',
			'k-x',
			'k-a'
		]);
	});
});
