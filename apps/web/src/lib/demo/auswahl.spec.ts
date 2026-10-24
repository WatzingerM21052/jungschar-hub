import { beforeEach, describe, expect, it } from 'vitest';
import {
	darfGruppeVerwalten,
	darfIchSehen,
	eigeneGruppen,
	eingehendeWechselAnsicht,
	ausgehendeWechselAus,
	eingehendeWechsel,
	ausgehendeWechsel,
	gruppeOhneLeitung,
	gruppePerId,
	ich,
	kindPerId,
	kinderDerGruppe,
	leitungNamen,
	nichtZugeordneteKinder,
	offeneAufloesungen,
	offeneLoeschanfragen,
	sichtbareGruppen,
	ungeseheneMassenHinweise,
	wartendeAnmeldungen
} from './auswahl.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';
import {
	aufloesungBeantragen,
	glEntfernen,
	gruppeSamtKindernLoeschen,
	leereGruppeLoeschen,
	massenHinweisGesehen
} from './verwaltungAktionen.svelte';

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

		// Paul (Paket 5b Task 4) ist schon in den Startdaten ohne Gruppe.
		demo.ichId = 'p-theresa';
		expect(nichtZugeordneteKinder().map((k) => k.id)).toEqual(['k-lena', 'k-paul']);

		demo.ichId = 'p-johanna';
		expect(nichtZugeordneteKinder().map((k) => k.id)).toEqual(['k-lena', 'k-paul']);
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

	it('eingehendeWechselAnsicht: nur Vorname, Initial, Alter und Herkunft, keine Kind-ID', () => {
		const [ansicht, ...rest] = eingehendeWechselAnsicht('fuechse', '2026-10-18');
		expect(rest).toEqual([]);
		expect(ansicht).toMatchObject({
			id: 'x-ida',
			vorname: 'Ida',
			nachnameInitial: 'G',
			vonGruppeName: 'Wichtel',
			vonName: 'Sarah',
			datum: '2026-09-25',
			ueberfaellig: true
		});
		// Genau diese Schlüssel: nichts aus dem Stammblatt, keine kindId.
		const erlaubt = [
			'id',
			'vorname',
			'nachnameInitial',
			'alter',
			'vonGruppeName',
			'vonName',
			'datum',
			'ueberfaellig'
		];
		expect(Object.keys(ansicht).every((k) => erlaubt.includes(k))).toBe(true);
		expect(ansicht).not.toHaveProperty('kindId');
	});

	it('eingehendeWechselAnsicht: Alter nur mit Geburtsdatum, noch nicht überfällig vor 14 Tagen', () => {
		demo.kinder.find((k) => k.id === 'k-ida')!.geburtsdatum = '2018-03-04';
		// x-ida.datum ist '2026-09-25'; einen Tag vor der 14-Tage-Grenze (2026-10-09) noch nicht überfällig.
		const [ansicht] = eingehendeWechselAnsicht('fuechse', '2026-10-08');
		expect(ansicht.alter).toBe(8);
		expect(ansicht.ueberfaellig).toBe(false);
	});

	it('eingehendeWechselAnsicht: Admin sieht pro Gruppe nur die Anfragen in diese Gruppe', () => {
		demo.ichId = 'p-johanna';
		expect(eingehendeWechselAnsicht('adler', '2026-10-18')).toEqual([]);
		expect(eingehendeWechselAnsicht('fuechse', '2026-10-18').map((w) => w.id)).toEqual(['x-ida']);
	});

	it('eingehendeWechselAnsicht: fehlt das Kind, fehlt auch der Eintrag', () => {
		demo.kinder = demo.kinder.filter((k) => k.id !== 'k-ida');
		expect(eingehendeWechselAnsicht('fuechse', '2026-10-18')).toEqual([]);
	});

	it('ausgehendeWechselAus: nur Anfragen aus genau dieser Gruppe', () => {
		demo.ichId = 'p-johanna';
		expect(ausgehendeWechselAus('wichtel').map((w) => w.id)).toEqual(['x-ida']);
		expect(ausgehendeWechselAus('fuechse')).toEqual([]);
	});

	it('eingehendeWechselAnsicht: vonGruppeName als Schnappschuss, wenn die Ursprungsgruppe nicht mehr existiert (Paket 5a, Task 1)', () => {
		demo.wechsel.push({
			id: 'x-aufgeloest',
			kindId: 'k-ida',
			vonGruppe: 'gibt-es-nicht-mehr',
			vonGruppeName: 'Delfine',
			nachGruppe: 'fuechse',
			vonId: 'p-sarah',
			vonName: 'Sarah',
			datum: '2026-09-25'
		});
		const ansicht = eingehendeWechselAnsicht('fuechse', '2026-10-18').find(
			(w) => w.id === 'x-aufgeloest'
		);
		expect(ansicht?.vonGruppeName).toBe('Delfine');
	});

	it('eingehendeWechselAnsicht: ohne vonGruppeName bleibt die rohe ID als letzter Rückfall', () => {
		demo.wechsel.push({
			id: 'x-ohne-namen',
			kindId: 'k-ida',
			vonGruppe: 'gibt-es-nicht-mehr',
			nachGruppe: 'fuechse',
			vonId: 'p-sarah',
			vonName: 'Sarah',
			datum: '2026-09-25'
		});
		const ansicht = eingehendeWechselAnsicht('fuechse', '2026-10-18').find(
			(w) => w.id === 'x-ohne-namen'
		);
		expect(ansicht?.vonGruppeName).toBe('gibt-es-nicht-mehr');
	});
});

describe('Selektoren: Gruppen und Leitung verwalten (Paket 5a, Task 3)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('offeneLoeschanfragen/offeneAufloesungen liefern die offenen Listen', () => {
		expect(offeneLoeschanfragen().map((l) => l.id)).toEqual(['l-max']);
		demo.ichId = 'p-katrin';
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(true);
		expect(offeneAufloesungen()).toHaveLength(1);
		expect(offeneAufloesungen()[0].gruppeId).toBe('fuechse');
	});

	it('gruppeOhneLeitung: erst nach dem Entfernen der letzten GL', () => {
		demo.ichId = 'p-johanna';
		expect(gruppeOhneLeitung(gruppePerId('adler')!)).toBe(false);
		expect(glEntfernen('p-maria', 'adler')).toBe(true);
		expect(gruppeOhneLeitung(gruppePerId('adler')!)).toBe(true);
	});

	it('ungeseheneMassenHinweise: erst ungesehen, dann weg nach massenHinweisGesehen', () => {
		demo.ichId = 'p-johanna';
		expect(
			gruppeSamtKindernLoeschen(
				'fuechse',
				{ gruppenname: 'Füchse', neuAngemeldet: true },
				'2026-10-20'
			)
		).toBe(true);
		// Johanna hat selbst gelöscht: für sie gibt es keinen Hinweis mehr.
		expect(ungeseheneMassenHinweise('2026-10-20')).toEqual([]);
		demo.ichId = 'p-theresa';
		expect(ungeseheneMassenHinweise('2026-10-20')).toHaveLength(1);
		const eintragId = ungeseheneMassenHinweise('2026-10-20')[0].id;
		expect(massenHinweisGesehen(eintragId)).toBe(true);
		expect(ungeseheneMassenHinweise('2026-10-20')).toEqual([]);
	});

	it('ungeseheneMassenHinweise: abgelaufen (Tag 30) oder ohne Kinder (leereGruppeLoeschen) zählt nicht', () => {
		demo.ichId = 'p-johanna';
		expect(
			gruppeSamtKindernLoeschen(
				'fuechse',
				{ gruppenname: 'Füchse', neuAngemeldet: true },
				'2026-10-20'
			)
		).toBe(true);
		demo.ichId = 'p-theresa';
		expect(ungeseheneMassenHinweise('2026-11-19')).toEqual([]); // Tag 30: abgelaufen

		demo.ichId = 'p-johanna';
		expect(leereGruppeLoeschen('adler', '2026-10-20')).toBe(true); // ohne Kinder, kein Hinweis
		demo.ichId = 'p-theresa';
		expect(ungeseheneMassenHinweise('2026-10-20').every((e) => e.kinder.length > 0)).toBe(true);
		expect(ungeseheneMassenHinweise('2026-10-20').some((e) => e.gruppe?.id === 'adler')).toBe(
			false
		);
	});
});
