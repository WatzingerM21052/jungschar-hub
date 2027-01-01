import { describe, expect, it } from 'vitest';
import type { KontoStand } from '../testraum/konto';
import { anzeigeVon, initialen, personVon, rolleVon, stufeVon, verwaltet } from './identitaet';

const konto = (arten: string[], mehr: Partial<KontoStand> = {}) =>
	({
		id: 'z1',
		email: 'probe@example.org',
		name: 'Pia Probe',
		stark: true,
		rollen: arten.map((art) => ({ art, gruppe: '', gruppenname: '' })),
		anfragen: [],
		kinder: [],
		...mehr
	}) as unknown as KontoStand;

describe('Echtes Konto als Person der App', () => {
	it('nimmt die stärkste Rolle', () => {
		expect(stufeVon(konto(['eltern', 'gl', 'admin']))).toBe('admin');
		expect(personVon(konto(['verantwortlich', 'minis']))).toMatchObject({
			id: 'z1',
			stufe: 'verantwortlich',
			minis: true
		});
		expect(personVon(konto(['gl'], { entzogen: ['planen'] }))).toMatchObject({
			stufe: 'gl',
			eingeschraenkt: ['planen']
		});
		expect(personVon(konto(['minis']))).toBeUndefined();
		expect(personVon(konto(['gl'], { testbereich: true }))).toBeUndefined();
		expect(anzeigeVon(konto(['admin']))).toMatchObject({ titel: 'Admin', start: '/leitung' });
	});
	it('gibt ohne Passkey oder Code keine Leitungsrechte', () => {
		const k = konto(['admin'], { stark: false });
		expect([stufeVon(k), personVon(k), rolleVon(k), verwaltet(k)]).toEqual([
			undefined,
			undefined,
			'eltern',
			false
		]);
	});
	it('unterscheidet Eltern und Mitglieder', () => {
		expect(rolleVon(konto(['eltern']))).toBe('eltern');
		expect(rolleVon(konto(['jugend']))).toBe('jugend');
		expect(rolleVon(konto([]))).toBe('eltern');
	});
	it('alles ändern dürfen nur Admin und Verantwortliche', () => {
		expect(
			['admin', 'verantwortlich', 'gl', 'minis', 'eltern'].filter((a) => verwaltet(konto([a])))
		).toEqual(['admin', 'verantwortlich']);
		expect(verwaltet(konto(['admin'], { testbereich: true }))).toBe(false);
	});
	it('bildet Initialen', () => {
		expect(['Pia Probe', 'Pia', 'Pia Maria Probe', ' '].map(initialen)).toEqual([
			'PP',
			'P',
			'PP',
			'?'
		]);
	});
});
