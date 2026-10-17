import { beforeEach, describe, expect, it } from 'vitest';
import {
	darfIchSehen,
	gruppePerId,
	ich,
	kindPerId,
	kinderDerGruppe,
	leitungNamen,
	meineGruppen
} from './auswahl.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

describe('Selektoren der Verwaltung', () => {
	beforeEach(() => demoZuruecksetzen());

	it('ich richtet sich nach der Stufe', () => {
		expect(ich().name).toBe('Katrin');
		demo.stufe = 'admin';
		expect(ich().name).toBe('Johanna');
	});

	it('GL sieht ihre Gruppe, Verantwortliche alle', () => {
		expect(meineGruppen().map((g) => g.id)).toEqual(['fuechse']);
		demo.stufe = 'verantwortlich';
		expect(meineGruppen().map((g) => g.id)).toEqual(['fuechse', 'wichtel']);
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
		demo.stufe = 'admin';
		expect(darfIchSehen(ida, '2026-10-17')).toBe(true);
	});
});
