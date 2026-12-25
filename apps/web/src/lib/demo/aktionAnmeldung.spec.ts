import { beforeEach, describe, expect, it, vi } from 'vitest';
import { startAktionen } from './aktionen';
import { anmeldungen } from './anmeldungen';
import { anmelden } from './sitzung.svelte';
import {
	aktionAbmelden,
	aktionAnmelden,
	aktionStatus,
	anmeldelisteMitApp,
	angemeldetIn,
	angemeldetZahl
} from './aktionAnmeldungen.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

/* Feste Testuhr wie in den anderen Demo-Tests (Stichtag der Startdaten). */
vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 10, 0) });
});

/*
 * Anmeldung zu Aktionen (User 13.12.): Die Demo verhält sich wie der
 * Echtbetrieb – kein „Noch nicht verfügbar“, sondern echte An- und Abmeldung.
 */
const lager = startAktionen.find((a) => a.id === 'lager-2027')!;
const ausflug = startAktionen.find((a) => a.id === 'herbstausflug')!;

beforeEach(() => {
	vi.setSystemTime(new Date(2026, 11, 12, 10, 0));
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
		vi.setSystemTime(new Date(2026, 9, 20, 10, 0)); // Herbstausflug: Anmeldung noch offen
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
		vi.setSystemTime(new Date(2026, 9, 20, 10, 0)); // Herbstausflug: Anmeldung noch offen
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

describe('Anmeldung: Stand, Schluss und Protokoll', () => {
	it('der Anmeldestand zählt mit: volle Aktion kommt auf die Warteliste', () => {
		const voll = { ...lager, angemeldet: lager.plaetze - 1 };
		expect(aktionStatus(voll, '2026-12-12')).toBe('fast-voll');
		aktionAnmelden(lager.id, 'k-lena');
		expect(aktionStatus(voll, '2026-12-12')).toBe('warteliste');
	});

	it('nach dem Anmeldeschluss geht weder An- noch Abmelden', () => {
		// Herbstausflug: Anmeldeschluss liegt vor dem 12.12.
		const jonas = demo.kinder.find((k) => k.vorname === 'Jonas' && k.eltern.length)!;
		expect(aktionStatus(ausflug, '2026-12-12')).toBe('geschlossen');
		expect(aktionAnmelden(ausflug.id, jonas.id)).toBe(false);
		expect(aktionAbmelden(ausflug.id, 'k-lena')).toBe(false);
	});

	it('An- und Abmelden steht im Protokoll', () => {
		aktionAnmelden(lager.id, 'k-lena');
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'aktion-angemeldet',
			kindId: 'k-lena'
		});
		aktionAbmelden(lager.id, 'k-lena');
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'aktion-abgemeldet' });
	});
});
