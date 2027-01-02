import { beforeEach, describe, expect, it } from 'vitest';
import { geraet } from '../testraum/art';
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
	it('sagt im echten Konto, dass es die Gruppe nicht mehr gibt', () => {
		geraet.echt = true;
		try {
			expect(gruppenName('0b9c-weg')).toBe('Gelöschte Gruppe');
			expect(gruppenMarke('0b9c-weg')).toBe('Gelöschte Gruppe');
		} finally {
			geraet.echt = false;
		}
	});
	it('fällt nicht auf vererbte Object-Eigenschaften herein (Object.hasOwn statt `in`)', () => {
		expect(gruppenName('constructor')).toBe('constructor');
		expect(gruppenMarke('constructor')).toBe('Gruppe constructor');
		expect(gruppenName('toString')).toBe('toString');
	});
});
