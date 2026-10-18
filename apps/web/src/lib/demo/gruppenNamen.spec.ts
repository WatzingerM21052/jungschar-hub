import { beforeEach, describe, expect, it } from 'vitest';
import { gruppenMarke, gruppenName } from './gruppenNamen.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

describe('Gruppennamen', () => {
	beforeEach(() => demoZuruecksetzen());
	it('liest Jungschar-Gruppen aus dem Zustand', () => {
		expect(gruppenName('fuechse')).toBe('Füchse');
		demo.gruppen.find((g) => g.id === 'fuechse')!.name = 'Rote Füchse';
		expect(gruppenMarke('fuechse')).toBe('Gruppe Rote Füchse');
	});
	it('kennt Sondergruppen', () => {
		expect(gruppenName('aktion')).toBe('Aktionen');
		expect(gruppenMarke('minis')).toBe('Minis');
	});
	it('gibt unbekannte IDs zurück', () => {
		expect(gruppenName('g-neu')).toBe('g-neu');
	});
	it('fällt nicht auf vererbte Object-Eigenschaften herein (Object.hasOwn statt `in`)', () => {
		expect(gruppenName('constructor')).toBe('constructor');
		expect(gruppenMarke('constructor')).toBe('Gruppe constructor');
		expect(gruppenName('toString')).toBe('toString');
	});
});
