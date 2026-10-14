import { beforeEach, describe, expect, it } from 'vitest';
import {
	albumSichtbarkeit,
	demo,
	demoZuruecksetzen,
	dienstEinteilen,
	fundAustragen,
	tauschBestaetigen,
	uebernahmeAblehnen
} from './zustand.svelte';

const dienst = (gottesdienstId: string, index: number) =>
	demo.dienstplan.find((g) => g.id === gottesdienstId)!.dienste[index];

describe('Demo-Zustand: Leitung', () => {
	beforeEach(() => demoZuruecksetzen());

	it('bestätigt einen Tausch: Dienst wechselt, Anfrage ist erledigt', () => {
		tauschBestaetigen('tb-1');
		expect(dienst('g-1025', 3)).toEqual({ rolle: 'Weihrauchfass', mini: 'Hanna' });
		expect(demo.tausch.map((t) => t.id)).toEqual(['tb-2']);
	});

	it('ändert ohne Meldung nichts', () => {
		tauschBestaetigen('tb-2');
		expect(dienst('g-1101', 1).mini).toBe('Hanna');
		expect(demo.tausch).toHaveLength(2);
	});

	it('lässt die Anfrage nach einer Ablehnung offen', () => {
		uebernahmeAblehnen('tb-1');
		expect(demo.tausch.find((t) => t.id === 'tb-1')?.uebernimmt).toBeUndefined();
		expect(dienst('g-1025', 3).mini).toBe('Elias');
	});

	it('teilt freie Dienste ein und gibt sie wieder frei', () => {
		dienstEinteilen('g-1018', 4, 'Paul');
		expect(dienst('g-1018', 4).mini).toBe('Paul');
		dienstEinteilen('g-1018', 4, null);
		expect(dienst('g-1018', 4).mini).toBeNull();
	});

	it('teilt niemanden doppelt im selben Gottesdienst ein', () => {
		dienstEinteilen('g-1018', 4, 'Mia');
		expect(dienst('g-1018', 4).mini).toBeNull();
	});

	it('trägt abgeholte Fundstücke aus, auch wenn sie gemeldet waren', () => {
		demo.fundGemeldet.push('fs-1');
		fundAustragen('fs-1');
		expect(demo.fundstuecke.some((f) => f.id === 'fs-1')).toBe(false);
		expect(demo.fundGemeldet).toEqual([]);
		expect(demo.fundstuecke).toHaveLength(4);
	});

	it('ändert die Sichtbarkeit nur beim gewählten Album', () => {
		albumSichtbarkeit('start', 'oeffentlich');
		expect(demo.alben.map((a) => a.sichtbarkeit)).toEqual([
			'pfarre',
			'oeffentlich',
			'teilnehmende'
		]);
	});

	it('setzt alles zurück', () => {
		demo.rolle = 'leitung';
		tauschBestaetigen('tb-1');
		demoZuruecksetzen();
		expect(demo.rolle).toBe('familie');
		expect(demo.tausch).toHaveLength(2);
		expect(dienst('g-1025', 3).mini).toBe('Elias');
	});
});
