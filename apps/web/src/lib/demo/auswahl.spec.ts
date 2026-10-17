import { beforeEach, describe, expect, it } from 'vitest';
import {
	darfIchSehen,
	eigeneGruppen,
	gruppePerId,
	ich,
	kindPerId,
	kinderDerGruppe,
	leitungNamen,
	sichtbareGruppen
} from './auswahl.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

describe('Selektoren der Verwaltung', () => {
	beforeEach(() => demoZuruecksetzen());

	it('ich richtet sich nach der angemeldeten Person', () => {
		expect(ich().name).toBe('Katrin');
		demo.ichId = 'p-johanna';
		expect(ich().name).toBe('Johanna');
	});

	it('sichtbareGruppen: GL sieht ihre Gruppe, Verantwortliche/Admin alle; eigeneGruppen: nur die eigenen', () => {
		// GL Katrin: sichtbar und eigene sind dieselbe Gruppe.
		expect(sichtbareGruppen().map((g) => g.id)).toEqual(['fuechse']);
		expect(eigeneGruppen().map((g) => g.id)).toEqual(['fuechse']);

		// Admin Johanna: sieht alle Gruppen, leitet aber keine.
		demo.ichId = 'p-johanna';
		expect(sichtbareGruppen().map((g) => g.id)).toEqual(['fuechse', 'wichtel']);
		expect(eigeneGruppen()).toEqual([]);
	});

	it('liefert die aktiven Kinder einer Gruppe', () => {
		expect(kinderDerGruppe('fuechse')).toHaveLength(9);
		kindPerId('k-lena')!.status = 'gesperrt';
		expect(kinderDerGruppe('fuechse')).toHaveLength(8);
	});

	it('nennt die Leitung mit Namen', () => {
		expect(leitungNamen(gruppePerId('wichtel')!)).toEqual(['Sarah', 'Lukas']);
	});

	it('GL sieht fremde Kinder nicht, Admin schon', () => {
		const ida = kindPerId('k-ida')!;
		expect(darfIchSehen(ida, '2026-10-17')).toBe(false);
		demo.ichId = 'p-johanna';
		expect(darfIchSehen(ida, '2026-10-17')).toBe(true);
	});
});
