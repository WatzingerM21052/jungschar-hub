import { beforeEach, describe, expect, it } from 'vitest';
import {
	codeEinloesen,
	demo,
	demoZuruecksetzen,
	einladungErneuern,
	elternteilEinladen
} from './zustand.svelte';
import { kindLoeschen, wiederherstellen } from './verwaltungAktionen.svelte';
import {
	kinderLangeOhneGruppe,
	trennenEinladen,
	volljaehrigeOhneKonto
} from './hinweisAktionen.svelte';

const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;

beforeEach(() => {
	demoZuruecksetzen();
	demo.rolle = 'leitung';
	demo.ichId = 'p-johanna'; // Admin
});

describe('trennenEinladen', () => {
	it('nur bei Volljährigkeit (volljaehrigFuerEltern): Paul (10) nicht, Hannah (18) schon', () => {
		expect(trennenEinladen('k-paul', '2026-10-13')).toBeNull();
		const code = trennenEinladen('k-hannah', '2026-10-13');
		expect(code).not.toBeNull();
		const einladung = demo.einladungen.find((e) => e.code === code)!;
		expect(einladung).toMatchObject({ kindId: 'k-hannah', art: 'selbst', eingeloest: false });
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'trennen-eingeladen',
			kindId: 'k-hannah'
		});
	});

	it('ersetzt eine offene Trennen-Einladung desselben Kindes, die Eltern bleiben verbunden', () => {
		const erste = trennenEinladen('k-hannah', '2026-10-13');
		const zweite = trennenEinladen('k-hannah', '2026-10-14');
		expect(zweite).not.toBe(erste);
		expect(demo.einladungen.filter((e) => e.kindId === 'k-hannah')).toHaveLength(1);
		expect(kind('k-hannah').eltern).toEqual(['k-familie-leitner']);
	});

	it('nur die Verwaltung darf, eine GL nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-katrin'; // GL
		expect(trennenEinladen('k-hannah', '2026-10-13')).toBeNull();
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(trennenEinladen('k-hannah', '2026-10-13')).toBeNull();
		expect(demo.einladungen.some((e) => e.kindId === 'k-hannah')).toBe(false);
		expect(demo.protokoll).toHaveLength(0);
	});
});

describe('codeEinloesen: Trennen-Link (Paket 5b Task 4, nur per Unit-Test prüfbar)', () => {
	beforeEach(() => {
		// Ein neues Konto lässt sich in der Testversion nicht anlegen (siehe
		// Brief): ein Test-Mitgliedskonto dafür anlegen.
		demo.konten.push({ id: 'k-test-mitglied', name: 'Hannah Leitner', art: 'mitglied' });
	});

	it('Z10: ein Mitglieds-Konto löst den Trennen-Code ein: selbst gesetzt, eltern leer, ohneElternKonto weg', () => {
		// Wie k-elias (Mitglied ab 18): Mitglieds-Konten laufen über die Rolle
		// „jugend“ im Schalter, nicht „eltern“.
		kind('k-hannah').ohneElternKonto = { am: '2026-09-01', vonName: 'Johanna' };
		const code = trennenEinladen('k-hannah', '2026-10-13')!;
		demo.rolle = 'jugend';
		demo.kontoId = 'k-test-mitglied';
		const ergebnis = codeEinloesen(code, '2026-10-14');
		expect(ergebnis).toEqual({ art: 'einladung', kindId: 'k-hannah' });
		expect(kind('k-hannah').selbst).toBe('k-test-mitglied');
		expect(kind('k-hannah').eltern).toEqual([]);
		expect(kind('k-hannah').ohneElternKonto).toBeUndefined();
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'konto-getrennt', kindId: 'k-hannah' });
	});

	it('Reihenfolge: ein Mitglied mit einem abgelaufenen Eltern-Code bekommt ungueltig, nicht abgelaufen', () => {
		// Vor der Korrektur lief die Ablauf-Prüfung vor der Kontoart-Prüfung:
		// ein nicht passendes Konto mit einem alten Code hätte fälschlich
		// „abgelaufen“ statt „ungueltig“ bekommen.
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-leitner'; // Hannahs eigenes Elternkonto
		elternteilEinladen('k-hannah', '2026-10-13');
		const elternCode = demo.einladungen.find((e) => e.kindId === 'k-hannah')!.code;
		demo.rolle = 'jugend';
		demo.kontoId = 'k-test-mitglied';
		expect(codeEinloesen(elternCode, '2026-11-01')).toEqual({ fehler: 'ungueltig' }); // Tag > 14
	});

	it('Reihenfolge: ein Eltern-Konto mit einem abgelaufenen Trennen-Code bekommt ungueltig, nicht abgelaufen', () => {
		const selbstCode = trennenEinladen('k-hannah', '2026-10-13')!;
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-leitner';
		expect(codeEinloesen(selbstCode, '2026-11-01')).toEqual({ fehler: 'ungueltig' }); // Tag > 14
	});

	it('ein offener Trennen-Link bleibt unberührt, wenn die Eltern einladen oder die Leitung erneuert', () => {
		const selbstCode = trennenEinladen('k-hannah', '2026-10-13')!;
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-leitner';
		elternteilEinladen('k-hannah', '2026-10-14');
		demo.rolle = 'leitung';
		demo.ichId = 'p-sarah'; // GL Wichtel (egal, Hannah hat testweise keine Gruppe nötig hier)
		einladungErneuern('k-hannah', '2026-10-15');

		const trennenLink = demo.einladungen.find((e) => e.code === selbstCode)!;
		expect(trennenLink.eingeloest).toBe(false);
		expect(trennenLink.art).toBe('selbst');
	});

	it('ein Eltern-Konto, das einen Trennen-Code einlöst, bekommt ungueltig', () => {
		const code = trennenEinladen('k-hannah', '2026-10-13')!;
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-leitner';
		expect(codeEinloesen(code, '2026-10-14')).toEqual({ fehler: 'ungueltig' });
	});

	it('ein Mitglied, das bei einem anderen Kind schon selbst ist, bekommt ungueltig', () => {
		const code = trennenEinladen('k-hannah', '2026-10-13')!;
		demo.rolle = 'eltern';
		demo.kontoId = 'k-elias'; // schon selbst bei k-elias
		expect(codeEinloesen(code, '2026-10-14')).toEqual({ fehler: 'ungueltig' });
	});

	it('Z9: Trennen-Link erzeugt → Kind gelöscht → wiederhergestellt: Einladung kommt zurück (Kind hat eine Gruppe), Eltern bleiben verbunden', () => {
		// „minis“ ist eine Sondergruppe, keine `Verwaltungsgruppe`: `wiederherstellen`
		// würde sie (unabhängig von Task 4) nicht wieder eintragen. Für diesen
		// Test zählt nur „hat danach eine echte Gruppe“, darum testweise Füchse.
		kind('k-hannah').gruppen = ['fuechse'];
		const code = trennenEinladen('k-hannah', '2026-10-13')!;
		expect(kindLoeschen('k-hannah', '2026-10-14')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		expect(wiederherstellen(eintragId, '2026-10-15')).toBe(true);
		expect(demo.einladungen.some((e) => e.code === code && e.kindId === 'k-hannah')).toBe(true);
		expect(kind('k-hannah').eltern).toEqual(['k-familie-leitner']);
		expect(kind('k-hannah').selbst).toBeUndefined();
	});
});

describe('Selektoren: nur für die Verwaltung', () => {
	it('kinderLangeOhneGruppe und volljaehrigeOhneKonto sind für eine GL leer', () => {
		demo.ichId = 'p-katrin'; // GL
		expect(kinderLangeOhneGruppe('2026-10-13')).toEqual([]);
		expect(volljaehrigeOhneKonto('2026-10-13')).toEqual([]);
	});

	it('die Verwaltung sieht Paul (lange ohne Gruppe) und Hannah (volljährig ohne Konto)', () => {
		const lange = kinderLangeOhneGruppe('2026-10-13');
		expect(lange.some((k) => k.id === 'k-paul')).toBe(true);
		const volljaehrig = volljaehrigeOhneKonto('2026-10-13');
		expect(volljaehrig.some((k) => k.id === 'k-hannah')).toBe(true);
	});
});
