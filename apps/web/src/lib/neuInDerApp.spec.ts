import { describe, expect, it } from 'vitest';
import { icons } from './icons';
import { APP_NEUHEITEN, neuheitenFuer, type AppNeuheit } from './neuInDerApp';

const n = (seit: string, fuer: AppNeuheit['fuer'], mehr = {}): AppNeuheit => ({
	seit,
	titel: seit + fuer,
	text: '',
	icon: 'star',
	fuer,
	...mehr
});
const FAMILIE = { leitung: false, familie: true, echt: true };

describe('neuheitenFuer', () => {
	it('Familien sehen nie etwas für die Leitung', () => {
		const alle = neuheitenFuer(FAMILIE, '2027-01-01');
		expect(alle.length).toBeGreaterThan(0);
		expect(alle.some((x) => x.fuer === 'leitung')).toBe(false);
	});
	it('neueste zuerst, nach einem Jahr weg, Testbereich ohne nurEcht', () => {
		const liste = [
			n('2026-01-05', 'alle'),
			n('2026-03-01', 'alle'),
			n('2026-02-01', 'familie', { nurEcht: true })
		];
		expect(neuheitenFuer(FAMILIE, '2026-06-01', liste).map((x) => x.seit)).toEqual([
			'2026-03-01',
			'2026-02-01',
			'2026-01-05'
		]);
		expect(neuheitenFuer(FAMILIE, '2027-01-05', liste)).toHaveLength(2);
		expect(neuheitenFuer({ ...FAMILIE, echt: false }, '2026-06-01', liste)).toHaveLength(2);
	});
	it('die Liste im Repo ist gültig', () => {
		for (const x of APP_NEUHEITEN) {
			expect(x.seit).toMatch(/^\d{4}-\d\d-\d\d$/);
			expect(x.icon in icons).toBe(true);
			expect(x.text.length).toBeLessThan(90);
		}
	});
});
