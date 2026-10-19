import { describe, expect, it } from 'vitest';
import { termine } from '../demo/termine';
import { startKinder } from '../demo/verwaltung';
import {
	datenAktuellFaellig,
	elternSehenAlles,
	fotosErlaubt,
	gesundheitGueltig,
	sichtbareVorschlaege,
	widerrufLaeuftBis,
	widerrufWirksamAb
} from './einwilligung';
import type { Einwilligung, Kind } from './modell';

const kind = (id: string): Kind => startKinder.find((k) => k.id === id)!;

describe('gesundheitGueltig', () => {
	it('eingewilligt und nicht widerrufen: gültig', () => {
		const e: Einwilligung = { gesundheit: { am: '2026-09-01' } };
		expect(gesundheitGueltig(e, '2026-10-18')).toBe(true);
	});

	it('widerrufen, aber Stichtag vor wirksamAb: noch gültig', () => {
		const e: Einwilligung = {
			gesundheit: { am: '2026-09-01', widerrufenAm: '2026-10-18', wirksamAb: '2026-11-08' }
		};
		expect(gesundheitGueltig(e, '2026-10-20')).toBe(true);
	});

	it('widerrufen und Stichtag erreicht wirksamAb: nicht mehr gültig', () => {
		const e: Einwilligung = {
			gesundheit: { am: '2026-09-01', widerrufenAm: '2026-10-18', wirksamAb: '2026-11-08' }
		};
		expect(gesundheitGueltig(e, '2026-11-08')).toBe(false);
	});

	it('nie eingewilligt: nicht gültig', () => {
		expect(gesundheitGueltig({}, '2026-10-18')).toBe(false);
	});
});

describe('widerrufLaeuftBis', () => {
	it('läuft noch: liefert wirksamAb', () => {
		const e: Einwilligung = {
			gesundheit: { am: '2026-09-01', widerrufenAm: '2026-10-18', wirksamAb: '2026-11-08' }
		};
		expect(widerrufLaeuftBis(e, '2026-10-20')).toBe('2026-11-08');
	});

	it('schon wirksam: undefined', () => {
		const e: Einwilligung = {
			gesundheit: { am: '2026-09-01', widerrufenAm: '2026-10-18', wirksamAb: '2026-11-08' }
		};
		expect(widerrufLaeuftBis(e, '2026-11-08')).toBeUndefined();
	});

	it('kein Widerruf: undefined', () => {
		expect(widerrufLaeuftBis({ gesundheit: { am: '2026-09-01' } }, '2026-10-18')).toBeUndefined();
	});
});

describe('widerrufWirksamAb', () => {
	// Lena (k-lena) steht laut Startdaten im Herbstausflug (a-1107, endet 2026-11-07)
	// und im Sternsingen (a-1212, am 2026-12-12) als `fuer`.
	it('nimmt den spätesten Tag einer noch bevorstehenden Aktion, Folgetag wirksam', () => {
		const ergebnis = widerrufWirksamAb('k-lena', termine, '2026-10-18');
		expect(ergebnis).toEqual({ datum: '2026-12-13', titel: 'Sternsinger-Probe' });
	});

	it('ignoriert Aktionen, die schon vor dem Stichtag geendet haben', () => {
		const ergebnis = widerrufWirksamAb('k-lena', termine, '2026-12-13');
		expect(ergebnis).toEqual({ datum: '2026-12-13' });
	});

	it('ohne passende Aktion: sofort wirksam, kein Titel', () => {
		expect(widerrufWirksamAb('k-jakob', termine, '2026-10-18')).toEqual({ datum: '2026-10-18' });
	});

	it('nimmt den Starttag, wenn die Aktion kein Ende hat', () => {
		const ohneEnde = [
			{
				id: 't-1',
				start: '2026-11-20T10:00',
				titel: 'Ohne Ende',
				ort: 'x',
				gruppe: 'aktion',
				fuer: ['k-test']
			}
		];
		expect(widerrufWirksamAb('k-test', ohneEnde, '2026-10-18')).toEqual({
			datum: '2026-11-21',
			titel: 'Ohne Ende'
		});
	});
});

describe('fotosErlaubt', () => {
	it('Sophie (15, eigenes Konto): braucht Eltern- und eigene Zustimmung', () => {
		const sophie = structuredClone(kind('k-sophie'));
		expect(fotosErlaubt(sophie, '2026-10-18')).toBe(true);

		sophie.einwilligung.fotosSelbst = { am: '2026-09-01', widerrufenAm: '2026-10-01' };
		expect(fotosErlaubt(sophie, '2026-10-18')).toBe(false);
	});

	it('Elias (19, eigenes Konto): seine eigene Zustimmung reicht', () => {
		const elias = structuredClone(kind('k-elias'));
		elias.einwilligung.fotosSelbst = { am: '2026-09-01' };
		elias.erlaubnisse.fotos = false; // Eltern-Erlaubnis spielt ab 18 keine Rolle mehr.
		elias.einwilligung.fotos = undefined;
		expect(fotosErlaubt(elias, '2026-10-18')).toBe(true);

		elias.einwilligung.fotosSelbst = { am: '2026-09-01', widerrufenAm: '2026-10-01' };
		expect(fotosErlaubt(elias, '2026-10-18')).toBe(false);
	});

	it('Jonas (ohne eigenes Konto): nur Eltern-Einwilligung und Erlaubnis zählen', () => {
		const jonas = structuredClone(kind('k-jonas'));
		jonas.einwilligung.fotos = { am: '2026-09-10' };
		jonas.erlaubnisse.fotos = true;
		expect(fotosErlaubt(jonas, '2026-10-18')).toBe(true);
		jonas.erlaubnisse.fotos = false;
		expect(fotosErlaubt(jonas, '2026-10-18')).toBe(false);
	});
});

describe('datenAktuellFaellig', () => {
	it('außerhalb September/Oktober: nie fällig', () => {
		expect(datenAktuellFaellig({ ...kind('k-lena'), bestaetigtAm: undefined }, '2026-07-01')).toBe(
			false
		);
	});

	it('September/Oktober ohne Bestätigung: fällig', () => {
		expect(datenAktuellFaellig({ ...kind('k-lena'), bestaetigtAm: undefined }, '2026-10-18')).toBe(
			true
		);
	});

	it('vor dem 1. September bestätigt: fällig', () => {
		expect(
			datenAktuellFaellig({ ...kind('k-lena'), bestaetigtAm: '2026-08-15' }, '2026-10-18')
		).toBe(true);
	});

	it('seit dem 1. September bestätigt: nicht fällig', () => {
		expect(
			datenAktuellFaellig({ ...kind('k-lena'), bestaetigtAm: '2026-09-01' }, '2026-10-18')
		).toBe(false);
	});
});

describe('elternSehenAlles', () => {
	it('ohne eigenes Konto: Eltern sehen alles', () => {
		expect(elternSehenAlles(kind('k-jonas'))).toBe(true);
	});

	it('eigenes Konto, Standard „alles“: Eltern sehen alles', () => {
		expect(elternSehenAlles(kind('k-sophie'))).toBe(true);
	});

	it('eigenes Konto, „nur Zustimmungen“: Eltern sehen nicht alles', () => {
		expect(elternSehenAlles({ ...kind('k-sophie'), sichtbarFuerEltern: 'zustimmungen' })).toBe(
			false
		);
	});
});

describe('sichtbareVorschlaege', () => {
	const mitVorschlaegen = (k: Kind): Kind => ({
		...k,
		vorschlaege: [
			{
				id: 'v1',
				aenderung: { bereich: 'allergie', allergen: 'C', hinzufuegen: true },
				vonId: 'p-katrin',
				vonName: 'Katrin',
				datum: '2026-10-10',
				vorher: false
			},
			{
				id: 'v2',
				aenderung: { bereich: 'erlaubnis', erlaubnis: 'rad', wert: false },
				vonId: 'p-katrin',
				vonName: 'Katrin',
				datum: '2026-10-10',
				vorher: true
			}
		]
	});
	const ids = (k: Kind, r: { daten: boolean; erlaubnisse: boolean; einwilligungen: boolean }) =>
		sichtbareVorschlaege(k, r, '2026-10-18').map((v) => v.id);

	it('Eltern mit allen Rechten sehen Allergie- und Erlaubnis-Vorschläge', () => {
		const alle = { daten: true, erlaubnisse: true, einwilligungen: true };
		expect(ids(mitVorschlaegen(kind('k-lena')), alle)).toEqual(['v1', 'v2']);
	});

	it('Eltern bei „nur Zustimmungen“ sehen keine Allergien, nur Erlaubnisse', () => {
		expect(
			ids(mitVorschlaegen(kind('k-sophie')), {
				daten: false,
				erlaubnisse: true,
				einwilligungen: true
			})
		).toEqual(['v2']);
	});

	it('Jugendliche 14–17 sehen nur Allergien, Erlaubnisse sind Sache der Eltern', () => {
		expect(
			ids(mitVorschlaegen(kind('k-sophie')), {
				daten: true,
				erlaubnisse: false,
				einwilligungen: false
			})
		).toEqual(['v1']);
	});

	it('ohne gültige Einwilligung in Gesundheitsdaten keine Allergie-Vorschläge', () => {
		const alle = { daten: true, erlaubnisse: true, einwilligungen: true };
		expect(ids(mitVorschlaegen(kind('k-jonas')), alle)).toEqual(['v2']);
	});
});
