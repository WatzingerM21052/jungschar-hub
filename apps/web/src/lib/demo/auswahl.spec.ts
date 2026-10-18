import { beforeEach, describe, expect, it } from 'vitest';
import {
	darfGruppeVerwalten,
	darfIchSehen,
	eigeneGruppen,
	eingehendeWechsel,
	ausgehendeWechsel,
	gruppePerId,
	ich,
	kindPerId,
	kinderDerGruppe,
	leitungNamen,
	nichtZugeordneteKinder,
	sichtbareGruppen,
	wartendeAnmeldungen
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
		expect(sichtbareGruppen().map((g) => g.id)).toEqual(['fuechse', 'wichtel', 'adler']);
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

describe('Selektoren: Gruppen verwalten (Paket 3)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('nichtZugeordneteKinder: GL sieht keine, Verantwortliche/Admin die Liste', () => {
		demo.kinder.find((k) => k.id === 'k-lena')!.gruppen = [];
		expect(nichtZugeordneteKinder()).toEqual([]); // Katrin ist GL

		demo.ichId = 'p-theresa';
		expect(nichtZugeordneteKinder().map((k) => k.id)).toEqual(['k-lena']);

		demo.ichId = 'p-johanna';
		expect(nichtZugeordneteKinder().map((k) => k.id)).toEqual(['k-lena']);
	});

	it('eingehende/ausgehende Wechsel: Katrin (Füchse) sieht x-ida eingehend, Sarah (Wichtel) ausgehend', () => {
		// x-ida: von wichtel nach fuechse.
		expect(eingehendeWechsel().map((w) => w.id)).toEqual(['x-ida']); // Katrin (Füchse)
		expect(ausgehendeWechsel()).toEqual([]);

		demo.ichId = 'p-sarah';
		expect(ausgehendeWechsel().map((w) => w.id)).toEqual(['x-ida']);
		expect(eingehendeWechsel()).toEqual([]);
	});

	it('Verantwortliche und Admin sehen eingehend und ausgehend beide', () => {
		demo.ichId = 'p-theresa';
		expect(eingehendeWechsel().map((w) => w.id)).toEqual(['x-ida']);
		expect(ausgehendeWechsel().map((w) => w.id)).toEqual(['x-ida']);

		demo.ichId = 'p-johanna';
		expect(eingehendeWechsel().map((w) => w.id)).toEqual(['x-ida']);
		expect(ausgehendeWechsel().map((w) => w.id)).toEqual(['x-ida']);
	});

	it('ein Kind mit eingehender Wechselanfrage ist für die Ziel-GL noch nicht sichtbar', () => {
		const ida = kindPerId('k-ida')!;
		// Katrin leitet die Zielgruppe (fuechse) der Anfrage, sieht Ida aber erst nach dem Annehmen.
		expect(darfIchSehen(ida, '2026-10-18')).toBe(false);
		expect(kinderDerGruppe('fuechse').some((k) => k.id === 'k-ida')).toBe(false);
	});

	it('wartendeAnmeldungen liefert die Anmeldungen einer Gruppe', () => {
		expect(wartendeAnmeldungen('fuechse').map((w) => w.id)).toEqual(['w-mia']);
		expect(wartendeAnmeldungen('wichtel')).toEqual([]);
	});

	it('darfGruppeVerwalten: GL nur die eigene Gruppe, Maria nur Adler', () => {
		expect(darfGruppeVerwalten('fuechse')).toBe(true); // Katrin
		expect(darfGruppeVerwalten('wichtel')).toBe(false);

		demo.ichId = 'p-maria';
		expect(darfGruppeVerwalten('adler')).toBe(true);
		expect(darfGruppeVerwalten('fuechse')).toBe(false);
	});

	it('darfGruppeVerwalten: Verantwortliche und Admin dürfen jede Gruppe', () => {
		demo.ichId = 'p-theresa';
		expect(darfGruppeVerwalten('wichtel')).toBe(true);
		demo.ichId = 'p-johanna';
		expect(darfGruppeVerwalten('wichtel')).toBe(true);
	});
});
