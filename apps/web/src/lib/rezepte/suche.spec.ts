import { describe, expect, it } from 'vitest';
import type { Rezept } from '#lib/demo/rezepte.ts';
import { rezepteSuchen } from './suche.ts';

const rezept = (name: string, ...zutaten: string[]) =>
	({ name, zutaten: zutaten.map((z) => ({ name: z })) }) as unknown as Rezept;

const liste = [
	rezept('Apfelkuchen', 'Äpfel', 'Butter'),
	rezept('Erdnussbutterkekse', 'Erdnüsse'),
	rezept('Brot mit Butter', 'Brot'),
	rezept('Butterkekse', 'Mehl', 'Butter'),
	rezept('Gulasch', 'Zwiebeln')
];
const namen = (suche: string) => rezepteSuchen(liste, suche).treffer.map((r) => r.name);

describe('Rezeptsuche', () => {
	it('reiht Treffer im Namen vor Treffer in den Zutaten', () => {
		expect(namen('Butter')).toEqual([
			'Butterkekse',
			'Brot mit Butter',
			'Erdnussbutterkekse',
			'Apfelkuchen'
		]);
		expect(rezepteSuchen(liste, 'butter').imNamen).toBe(3);
	});

	it('verlangt jedes Wort, egal ob im Namen oder als Zutat', () => {
		expect(namen('kuchen butter')).toEqual(['Apfelkuchen']);
		expect(rezepteSuchen(liste, 'kuchen butter').imNamen).toBe(0);
		expect(namen('gulasch butter')).toEqual([]);
	});

	it('nimmt Umlaute nicht genau und lässt ohne Suche alles, wie es ist', () => {
		expect(namen('apfel')).toEqual(['Apfelkuchen']);
		expect(namen('ÄPFEL')).toEqual(['Apfelkuchen']);
		expect(rezepteSuchen(liste, '  ')).toEqual({ treffer: liste, imNamen: 5 });
	});
});
