import { describe, expect, it } from 'vitest';
import {
	gottesdienstVergangen,
	kommendeDienste,
	naechsterDienst,
	type Gottesdienst
} from './minis';

describe('gottesdienstVergangen', () => {
	const g = { start: '2026-11-08T09:30' };

	it('vergangen, wenn der Gottesdienst vor dem Stichtag lag', () => {
		expect(gottesdienstVergangen(g, '2026-11-09')).toBe(true);
	});

	it('am selben Tag nicht vergangen, egal zu welcher Uhrzeit (nur der Tag zählt)', () => {
		expect(gottesdienstVergangen(g, '2026-11-08')).toBe(false);
		expect(gottesdienstVergangen({ start: '2026-11-08T00:00' }, '2026-11-08')).toBe(false);
	});

	it('am Vortag kommend', () => {
		expect(gottesdienstVergangen(g, '2026-11-07')).toBe(false);
	});
});

const gd = (id: string, tag: string, dienste: Gottesdienst['dienste']): Gottesdienst => ({
	id,
	start: `${tag}T09:30`,
	titel: id,
	dienste
});

describe('naechsterDienst (Rework P2)', () => {
	const plan = [
		gd('g-alt', '2026-11-01', [{ rolle: 'Leuchter', mini: 'Jonas' }]),
		gd('g-spaet', '2026-11-22', [{ rolle: 'Kreuz', mini: 'Jonas' }]),
		gd('g-frueh', '2026-11-15', [
			{ rolle: 'Leuchter', mini: 'Hanna' },
			{ rolle: 'Kreuz', mini: 'Mia' }
		])
	];
	it('frühester kommender Dienst eines der eigenen Minis, Vergangenes zählt nicht', () => {
		expect(naechsterDienst(plan, ['Jonas'], '2026-11-07')?.gottesdienst.id).toBe('g-spaet');
		const d = naechsterDienst(plan, ['Jonas', 'Hanna'], '2026-11-07');
		expect([d?.gottesdienst.id, d?.mini, d?.rolle]).toEqual(['g-frueh', 'Hanna', 'Leuchter']);
	});
	it('heute zählt noch als kommend', () => {
		expect(naechsterDienst(plan, ['Jonas'], '2026-11-01')?.gottesdienst.id).toBe('g-alt');
	});
	it('ohne eigene Minis oder ohne kommenden Dienst: undefined', () => {
		expect(naechsterDienst(plan, [], '2026-11-07')).toBeUndefined();
		expect(naechsterDienst(plan, ['Jonas'], '2026-12-01')).toBeUndefined();
	});
});

describe('kommendeDienste (Review P2, M3)', () => {
	const plan = [
		gd('g-alt', '2026-11-01', [{ rolle: 'Leuchter', mini: 'Jonas' }]),
		gd('g-spaet', '2026-11-22', [{ rolle: 'Kreuz', mini: 'Jonas' }]),
		gd('g-frueh', '2026-11-15', [
			{ rolle: 'Leuchter', mini: 'Hanna' },
			{ rolle: 'Kreuz', mini: 'Mia' }
		]),
		gd('g-mitte', '2026-11-18', [{ rolle: 'Schiffchen', mini: null }])
	];
	it('nur eigene, nicht vergangene Dienste, nach Beginn sortiert, unabhängig von der Planreihenfolge', () => {
		const d = kommendeDienste(plan, ['Jonas', 'Hanna'], '2026-11-07');
		expect(d.map((x) => [x.gottesdienst.id, x.mini, x.rolle])).toEqual([
			['g-frueh', 'Hanna', 'Leuchter'],
			['g-spaet', 'Jonas', 'Kreuz']
		]);
		expect(kommendeDienste([...plan].reverse(), ['Jonas', 'Hanna'], '2026-11-07')).toEqual(d);
	});
	it('naechsterDienst ist der erste der kommenden', () => {
		expect(naechsterDienst(plan, ['Jonas', 'Hanna'], '2026-11-07')).toEqual(
			kommendeDienste(plan, ['Jonas', 'Hanna'], '2026-11-07')[0]
		);
	});
});
