import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { spiele } from '#lib/demo/spiele.ts';
import { FEST, SPIELSZENEN, spielszene } from './spielszene.ts';

describe('Szene auf dem Spielbild', () => {
	it('hat für jede Szene ein Bild', () => {
		for (const szene of SPIELSZENEN)
			expect(existsSync(`static/bilder/spiele/${szene}.svg`), szene).toBe(true);
	});

	it('kennt jedes fest zugeordnete Spiel', () => {
		const ids = new Set(spiele.map((s) => s.id));
		expect([...FEST.keys()].filter((id) => !ids.has(id))).toEqual([]);
	});

	it('gibt jedem Spiel eine gültige Szene, höchstens ein Viertel die neutrale', () => {
		const szenen = spiele.map((s) => spielszene(s));
		expect(szenen.every((s) => SPIELSZENEN.includes(s))).toBe(true);
		expect(szenen.filter((s) => s === 'gruppe').length).toBeLessThan(spiele.length / 4);
	});

	it('folgt fester Zuordnung vor Motiv vor Stichwort', () => {
		const von = (id: string) => spielszene(spiele.find((s) => s.id === id)!);
		expect(von('hoehle-bauen')).toBe('bauen');
		expect(von('obstsalat')).toBe('sessel');
		expect(von('tauziehen')).toBe('seil');
		expect(von('lichtkegel-fangen')).toBe('nacht');
		expect(spielszene({ id: 'eigenes-spiel', titel: 'Unser Spiel' })).toBe('gruppe');
	});
});
