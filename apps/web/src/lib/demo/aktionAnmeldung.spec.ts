import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aktionen } from './aktionen';
import { anmeldungen } from './anmeldungen';
import { anmelden } from './sitzung.svelte';
import {
	aktionAbmelden,
	aktionAnmelden,
	anmeldelisteMitApp,
	angemeldetIn,
	angemeldetZahl,
	demo,
	demoZuruecksetzen
} from './zustand.svelte';

/* Feste Testuhr wie in den anderen Demo-Tests (Stichtag der Startdaten). */
vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 10, 0) });
});

/*
 * Anmeldung zu Aktionen (User 13.12.): Die Demo verhält sich wie der
 * Echtbetrieb – kein „Noch nicht verfügbar“, sondern echte An- und Abmeldung.
 */
const lager = aktionen.find((a) => a.id === 'lager-2027')!;
const ausflug = aktionen.find((a) => a.id === 'herbstausflug')!;

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('eltern');
});

describe('Anmeldung zu Aktionen', () => {
	it('meldet ein eigenes Kind an: Zahl, Liste der Leitung und Status stimmen', () => {
		expect(angemeldetIn(lager.id, ['k-lena'])).toEqual([]);
		expect(aktionAnmelden(lager.id, 'k-lena')).toBe(true);
		expect(angemeldetIn(lager.id, ['k-lena'])).toEqual(['k-lena']);
		expect(angemeldetZahl(lager)).toBe(lager.angemeldet + 1);
		const liste = anmeldelisteMitApp(lager, anmeldungen[lager.id]);
		expect(liste.filter((a) => a.kindId === 'k-lena')).toHaveLength(1);
		// Doppelt anmelden geht nicht.
		expect(aktionAnmelden(lager.id, 'k-lena')).toBe(false);
	});

	it('trägt das Kind in die Termine der Aktion ein und beim Abmelden wieder aus', () => {
		const jonas = demo.kinder.find((k) => k.vorname === 'Jonas' && k.eltern.length)!;
		expect(angemeldetIn(ausflug.id, [jonas.id])).toEqual([]);
		expect(aktionAnmelden(ausflug.id, jonas.id)).toBe(true);
		const termine = demo.termine.filter((t) => t.aktionId === ausflug.id);
		expect(termine.every((t) => t.fuer?.includes(jonas.id))).toBe(true);
		expect(aktionAbmelden(ausflug.id, jonas.id)).toBe(true);
		expect(termine.some((t) => t.fuer?.includes(jonas.id))).toBe(false);
		expect(angemeldetZahl(ausflug)).toBe(ausflug.angemeldet);
	});

	it('Abmelden eines Kindes aus den Startdaten gibt den Platz frei', () => {
		// Lena ist laut Startdaten beim Herbstausflug dabei.
		expect(angemeldetIn(ausflug.id, ['k-lena'])).toEqual(['k-lena']);
		expect(aktionAbmelden(ausflug.id, 'k-lena')).toBe(true);
		expect(angemeldetZahl(ausflug)).toBe(ausflug.angemeldet - 1);
		const liste = anmeldelisteMitApp(ausflug, anmeldungen[ausflug.id]);
		expect(liste.some((a) => a.kindId === 'k-lena')).toBe(false);
	});

	it('fremde Kinder lassen sich weder an- noch abmelden', () => {
		expect(aktionAnmelden(lager.id, 'k-anna')).toBe(false);
		expect(aktionAbmelden(ausflug.id, 'k-anna')).toBe(false);
		expect(angemeldetZahl(lager)).toBe(lager.angemeldet);
	});
});
