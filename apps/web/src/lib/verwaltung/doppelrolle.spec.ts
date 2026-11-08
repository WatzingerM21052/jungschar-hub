import { describe, expect, it } from 'vitest';
import { startKinder, startKonten } from '../demo/verwaltung';
import { bereichVon, elternKontoVon, istKindVonPerson, wirkendeRolle } from './doppelrolle';
import type { Konto } from './modell';

const kind = (id: string) => startKinder.find((k) => k.id === id)!;

describe('elternKontoVon', () => {
	it('findet das Eltern-Konto der Leitungsperson (Katrin → Familie Huber)', () => {
		expect(elternKontoVon('p-katrin', startKonten)?.id).toBe('k-familie-huber');
	});

	it('unbekannte Person oder Person ohne Eltern-Konto → undefined', () => {
		expect(elternKontoVon('p-niemand', startKonten)).toBeUndefined();
		expect(elternKontoVon('p-theresa', startKonten)).toBeUndefined();
	});

	it('nur Konten mit art „eltern“ zählen', () => {
		const konten: Konto[] = [
			{ id: 'k-x', name: 'X', art: 'jugend', personId: 'p-x' },
			{ id: 'k-y', name: 'Y', art: 'mitglied', personId: 'p-x' }
		];
		expect(elternKontoVon('p-x', konten)).toBeUndefined();
		expect(
			elternKontoVon('p-x', [...konten, { id: 'k-z', name: 'Z', art: 'eltern', personId: 'p-x' }])
				?.id
		).toBe('k-z');
	});
});

describe('istKindVonPerson', () => {
	it('Ben ist Katrins Kind, Lena nicht', () => {
		expect(istKindVonPerson(kind('k-ben'), 'p-katrin', startKonten)).toBe(true);
		expect(istKindVonPerson(kind('k-lena'), 'p-katrin', startKonten)).toBe(false);
	});

	it('Person ohne Eltern-Konto hat keine Kinder', () => {
		expect(istKindVonPerson(kind('k-ben'), 'p-theresa', startKonten)).toBe(false);
		expect(istKindVonPerson(kind('k-ben'), 'p-niemand', startKonten)).toBe(false);
	});
});

describe('bereichVon', () => {
	it('Familienbereich: Meine Kinder (auch Unterseiten), Infos, Pass', () => {
		for (const id of [
			'/mehr/kinder',
			'/mehr/kinder/[kind]',
			'/mehr/kinder/anmelden',
			'/mehr/kinder/info/[kind]',
			'/mehr/infos',
			'/mehr/pass',
			// Übersicht „Mein Bereich“ (Rework P3): Katrin zählt dort ihre eigenen Kinder.
			'/mein-bereich'
		])
			expect(bereichVon(id), id).toBe('familie');
	});

	it('Leitungsbereich: /leitung und alle Unterseiten', () => {
		for (const id of [
			'/leitung',
			'/leitung/minis',
			'/leitung/gruppe/[kind]',
			'/leitung/verwaltung/protokoll'
		])
			expect(bereichVon(id), id).toBe('leitung');
	});

	it('alles andere ist gemeinsam, auch /mehr und ähnlich klingende Pfade', () => {
		for (const id of [
			null,
			'/',
			'/kalender',
			'/einstellungen',
			'/mehr',
			'/aktivitaeten',
			'/aktionen/[id]',
			'/mehr/kinderlos',
			'/leitungen',
			'/entdecken',
			'/organisation',
			'/mein-bereich-alt'
		])
			expect(bereichVon(id), String(id)).toBe('gemeinsam');
	});
});

describe('wirkendeRolle', () => {
	const mit = { leitung: true, elternKonto: true };
	const ohneKonto = { leitung: true, elternKonto: false };
	const genommen = { leitung: false, elternKonto: true };
	const nichts = { leitung: false, elternKonto: false };

	it('Hauptrolle nicht Leitung: im Leitungsbereich Leitung (Direktaufruf), sonst die Hauptrolle', () => {
		expect(wirkendeRolle('eltern', 'leitung', nichts)).toBe('leitung');
		expect(wirkendeRolle('eltern', 'familie', nichts)).toBe('eltern');
		expect(wirkendeRolle('eltern', 'gemeinsam', nichts)).toBe('eltern');
		expect(wirkendeRolle('jugend', 'leitung', nichts)).toBe('leitung');
		expect(wirkendeRolle('jugend', 'familie', nichts)).toBe('jugend');
		expect(wirkendeRolle('jugend', 'gemeinsam', nichts)).toBe('jugend');
	});

	it('Leitung mit Eltern-Konto: nur im Familienbereich Eltern', () => {
		expect(wirkendeRolle('leitung', 'familie', mit)).toBe('eltern');
		expect(wirkendeRolle('leitung', 'leitung', mit)).toBe('leitung');
		expect(wirkendeRolle('leitung', 'gemeinsam', mit)).toBe('leitung');
	});

	it('Leitung ohne Eltern-Konto: überall Leitung', () => {
		for (const b of ['familie', 'leitung', 'gemeinsam'] as const)
			expect(wirkendeRolle('leitung', b, ohneKonto)).toBe('leitung');
	});

	it('Leitungsrolle genommen: im Leitungsbereich Leitung („Kein Zugriff“), sonst Eltern', () => {
		expect(wirkendeRolle('leitung', 'leitung', genommen)).toBe('leitung');
		expect(wirkendeRolle('leitung', 'familie', genommen)).toBe('eltern');
		expect(wirkendeRolle('leitung', 'gemeinsam', genommen)).toBe('eltern');
	});

	it('Leitungsrolle genommen und kein Eltern-Konto: Leitung (wie bisher „Kein Zugriff“)', () => {
		for (const b of ['familie', 'leitung', 'gemeinsam'] as const)
			expect(wirkendeRolle('leitung', b, nichts)).toBe('leitung');
	});
});
