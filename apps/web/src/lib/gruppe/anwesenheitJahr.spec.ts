import { describe, expect, it } from 'vitest';
import type { KalenderTermin } from '../demo/termine';
import {
	arbeitsjahrBeginn,
	arbeitsjahrName,
	jahresVerlauf,
	laengerNichtDa
} from './anwesenheitJahr';

const stunde = (id: string, tag: string, gruppe = 'fuechse'): KalenderTermin => ({
	id,
	start: `${tag}T16:00`,
	titel: 'Gruppenstunde',
	ort: 'Pfarrheim',
	gruppe: gruppe as KalenderTermin['gruppe']
});

describe('Arbeitsjahr', () => {
	it('beginnt am 1. September', () => {
		expect(arbeitsjahrBeginn('2026-09-01')).toBe('2026-09-01');
		expect(arbeitsjahrBeginn('2026-08-31')).toBe('2025-09-01');
		expect(arbeitsjahrBeginn('2027-03-15')).toBe('2026-09-01');
		expect(arbeitsjahrName('2026-12-04')).toBe('2026/27');
		expect(arbeitsjahrName('2026-08-31')).toBe('2025/26');
	});
});

describe('jahresVerlauf', () => {
	const termine = [
		stunde('alt', '2026-08-28'),
		stunde('a', '2026-09-04'),
		stunde('b', '2026-09-11'),
		stunde('c', '2026-09-18'),
		stunde('d', '2026-09-25'),
		stunde('zukunft', '2026-12-18'),
		stunde('fremd', '2026-09-04', 'wichtel')
	];
	const kinder = ['k1', 'k2', 'k3', 'k4'];

	it('zählt nur erfasste Stunden ab 1. Sept., nicht abgesagte, offene oder künftige', () => {
		const v = jahresVerlauf(
			termine,
			{ alt: ['k1'], a: ['k1', 'k2', 'k3', 'k4'], c: ['k1', 'k2'], fremd: ['x'] },
			['b'],
			'fuechse',
			'2026-12-04',
			kinder
		);
		expect(v.stunden.map((s) => [s.termin.id, s.stand])).toEqual([
			['a', 'erfasst'],
			['b', 'abgesagt'],
			['c', 'erfasst'],
			['d', 'offen']
		]);
		expect(v.erfasst).toBe(2);
		// 6 von 8 möglichen
		expect(v.quote).toBe(75);
		expect(v.schnitt).toBe(3);
	});

	it('ohne erfasste Stunde keine Zahl', () => {
		const v = jahresVerlauf(termine, {}, [], 'fuechse', '2026-12-04', kinder);
		expect(v.quote).toBeNull();
		expect(v.schnitt).toBeNull();
	});

	it('Kinder außerhalb der Gruppe zählen nicht mit', () => {
		const v = jahresVerlauf(termine, { a: ['k1', 'fremd'] }, [], 'fuechse', '2026-12-04', ['k1']);
		expect(v.quote).toBe(100);
	});
});

describe('laengerNichtDa', () => {
	it('ab drei erfassten Stunden in Folge, offene und abgesagte zählen nicht', () => {
		const termine = ['a', 'b', 'c', 'd', 'e'].map((id, i) =>
			stunde(id, `2026-09-${String(4 + i * 7).padStart(2, '0')}`)
		);
		const anwesenheit = { a: ['k1', 'k2'], b: ['k1'], d: ['k1'], e: ['k1'] };
		const v = jahresVerlauf(termine, anwesenheit, ['c'], 'fuechse', '2026-12-04', [
			'k1',
			'k2',
			'k3'
		]);
		expect(laengerNichtDa(v, anwesenheit, ['k1', 'k2', 'k3'])).toEqual([
			{ kindId: 'k3', mal: 4 },
			{ kindId: 'k2', mal: 3 }
		]);
	});
});
