import { beforeEach, expect, it } from 'vitest';
import { patronSetzen, teamName } from './minisPatrone.svelte';
import { anmelden } from './sitzung.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('minis');
	demo.minisPatrone = [];
});

it('ein Patron gehört nur zu einem Team, leere Stellen am Ende fallen weg', () => {
	expect(teamName(2)).toBe('Team 2');
	expect(patronSetzen(2, 'florian')).toBe(true);
	expect(demo.minisPatrone).toEqual(['', 'florian']);
	expect(teamName(2)).toBe('Team 2 · Florian');
	patronSetzen(1, 'florian');
	expect(demo.minisPatrone).toEqual(['florian']);
	patronSetzen(1, '');
	expect(demo.minisPatrone).toEqual([]);
});

it('nur wer den Plan führt, und nur bekannte Patrone', () => {
	expect(patronSetzen(1, 'gibtsnicht')).toBe(false);
	expect(patronSetzen(0, 'florian')).toBe(false);
	anmelden('eltern');
	expect(patronSetzen(1, 'florian')).toBe(false);
	expect(demo.minisPatrone).toEqual([]);
});
