import { beforeEach, expect, it } from 'vitest';
import { eigenerPatron, PATRONE, patronVorschlag } from '../minis/patrone';
import { ohnePatron, patroneVorschlagen, patronSetzen, teamName } from './minisPatrone.svelte';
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

it('eigener Name: aufgeräumt, begrenzt, ein bekannter bleibt der bekannte', () => {
	expect(patronSetzen(1, eigenerPatron('  Selige   Anna ')!)).toBe(true);
	expect(teamName(1)).toBe('Team 1 · Selige Anna');
	expect(eigenerPatron('florian')).toBe('florian');
	expect(eigenerPatron('  ')).toBeNull();
	expect(eigenerPatron('x'.repeat(31))).toBeNull();
});

it('Vorschlag füllt nur leere Teams, jeder Patron kommt einmal vor, mit Rückgängig', () => {
	patronSetzen(2, 'florian');
	const umkehr = patroneVorschlagen([1, 2, 3, 4]);
	expect(demo.minisPatrone[1]).toBe('florian');
	expect(new Set(demo.minisPatrone).size).toBe(4);
	expect(ohnePatron([1, 2, 3, 4])).toEqual([]);
	expect(patroneVorschlagen([1, 2, 3, 4])).toBeNull();
	umkehr!();
	expect(demo.minisPatrone).toEqual(['', 'florian']);
});

it('sind alle vergeben, gibt es keinen Vorschlag; Kennungen sind eindeutig', () => {
	const ids = PATRONE.map((p) => p.id);
	expect(new Set(ids).size).toBe(ids.length);
	expect(patronVorschlag(ids)).toBeNull();
});
