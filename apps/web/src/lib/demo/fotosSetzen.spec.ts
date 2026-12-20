import { beforeEach, describe, expect, it } from 'vitest';
import { demo, demoZuruecksetzen, fotosSetzen, widerrufen } from './zustand.svelte';
import { papierHochladen } from './papierAktionen.svelte';
import { fotoAnmerkungen, fotosWirksam, fotoStand } from '../verwaltung/fotos';

/*
 * `fotosSetzen` (seit 20.12.2026 eine Zustimmung mit Anmerkung, vorher
 * sieben Punkte). Rollen über `demo.rolle`/`demo.kontoId`, wie in
 * `zustand.spec.ts`.
 */

const TAG = '2026-10-20';
const JA = { zugestimmt: true };
const NEIN = { zugestimmt: false };
const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;
const wirksam = (id: string, tag = TAG) => fotosWirksam(kind(id), tag);

/** Zustand, der sich bei einer abgelehnten Aktion nicht ändern darf. */
const stand = () => JSON.stringify({ k: demo.kinder, pr: demo.protokoll.length });

function als(rolle: 'eltern' | 'jugend' | 'leitung', kontoOderPerson: string) {
	demo.rolle = rolle;
	if (rolle === 'leitung') demo.ichId = kontoOderPerson;
	else demo.kontoId = kontoOderPerson;
}

beforeEach(() => {
	demoZuruecksetzen();
	als('eltern', 'k-familie-berger');
});

describe('fotosSetzen: Eltern wählen für Lena', () => {
	it('Anmerkung dazuschreiben: gespeichert mit Datum; Protokoll ohne Inhalt', () => {
		const vorher = demo.protokoll.length;
		const wahl = { zugestimmt: true, anmerkung: 'Bitte keine Fotos im Badegewand.' };
		expect(fotosSetzen('k-lena', 'eltern', wahl, TAG)).not.toBeNull();
		expect(wirksam('k-lena')).toBe(true);
		expect(fotoAnmerkungen(kind('k-lena'), TAG)).toEqual([
			{ seite: 'eltern', text: 'Bitte keine Fotos im Badegewand.' }
		]);
		expect(kind('k-lena').einwilligung.fotoSeiten?.eltern).toMatchObject({
			am: TAG,
			herkunft: 'app',
			zugestimmt: true
		});
		expect(demo.protokoll).toHaveLength(vorher + 1);
		const eintrag = demo.protokoll.at(-1)!;
		expect(eintrag).toMatchObject({
			aktion: 'foto-zustimmung-geaendert',
			kindId: 'k-lena',
			wer: 'k-familie-berger'
		});
		expect(JSON.stringify(eintrag)).not.toMatch(/Badegewand/);
	});

	it('Widerruf mit Datum; Rückgängig stellt den Stand her und steht im Protokoll', () => {
		expect(
			fotosSetzen('k-lena', 'eltern', { zugestimmt: true, anmerkung: 'Nur Gruppen.' }, '2026-10-15')
		).not.toBeNull();
		const davor = JSON.stringify(kind('k-lena').einwilligung);
		const protokollDavor = demo.protokoll.length;

		const umkehr = fotosSetzen('k-lena', 'eltern', NEIN, TAG);
		expect(umkehr).not.toBeNull();
		expect(wirksam('k-lena')).toBe(false);
		expect(kind('k-lena').einwilligung.fotoSeiten?.eltern).toEqual({
			am: TAG,
			herkunft: 'app',
			zugestimmt: false
		});
		expect(kind('k-lena').einwilligung.letzterWiderruf?.fotos).toBe(TAG);

		umkehr!();
		expect(JSON.stringify(kind('k-lena').einwilligung)).toBe(davor);
		expect(wirksam('k-lena')).toBe(true);
		expect(demo.protokoll).toHaveLength(protokollDavor + 2);
	});

	it('nur die Anmerkung ändern ist kein Widerruf', () => {
		expect(
			fotosSetzen('k-lena', 'eltern', { zugestimmt: true, anmerkung: 'Neu.' }, TAG)
		).not.toBeNull();
		expect(kind('k-lena').einwilligung.letzterWiderruf?.fotos).toBeUndefined();
	});

	it('keine echte Änderung: null, ohne Protokoll', () => {
		const vorher = stand();
		// Lena hat schon zugestimmt (Übernahme); Leerzeichen sind keine Anmerkung.
		expect(fotosSetzen('k-lena', 'eltern', { zugestimmt: true, anmerkung: '  ' }, TAG)).toBeNull();
		expect(stand()).toBe(vorher);
	});

	it('erste Wahl „keine Fotos“ (Jonas, noch nichts gewählt) wird gespeichert', () => {
		expect(fotosSetzen('k-jonas', 'eltern', NEIN, TAG)).not.toBeNull();
		expect(kind('k-jonas').einwilligung.fotoSeiten?.eltern).toEqual({
			am: TAG,
			herkunft: 'app',
			zugestimmt: false
		});
		expect(kind('k-jonas').einwilligung.letzterWiderruf?.fotos).toBeUndefined();
	});
});

describe('fotosSetzen: 14–17 und ab 18', () => {
	it('Sophie und Eltern Mayr: gilt nur, solange beide zustimmen', () => {
		als('jugend', 'k-sophie');
		expect(fotosSetzen('k-sophie', 'selbst', JA, TAG)).toBeNull(); // schon zugestimmt
		expect(wirksam('k-sophie')).toBe(true);
		expect(fotosSetzen('k-sophie', 'selbst', NEIN, TAG)).not.toBeNull();
		expect(wirksam('k-sophie')).toBe(false);
		expect(fotoStand(kind('k-sophie'), TAG)).toBe('nein');
		expect(kind('k-sophie').einwilligung.letzterWiderruf?.fotosSelbst).toBe(TAG);
		expect(kind('k-sophie').einwilligung.fotoSeiten?.eltern?.zugestimmt).toBe(true);
	});

	it('bei 14–17 ändert jede Seite nur ihre eigene', () => {
		const vorher = stand();
		als('jugend', 'k-sophie');
		expect(fotosSetzen('k-sophie', 'eltern', NEIN, TAG)).toBeNull();
		als('eltern', 'k-familie-mayr');
		expect(fotosSetzen('k-sophie', 'selbst', NEIN, TAG)).toBeNull();
		expect(stand()).toBe(vorher);
	});

	it('Elias (19) wählt seine eigene Seite, nur die zählt', () => {
		als('jugend', 'k-elias');
		expect(
			fotosSetzen('k-elias', 'selbst', { zugestimmt: true, anmerkung: 'Nicht auf Instagram.' }, TAG)
		).not.toBeNull();
		expect(fotoAnmerkungen(kind('k-elias'), TAG)).toEqual([
			{ seite: 'selbst', text: 'Nicht auf Instagram.' }
		]);
		// Die Eltern-Seite ab 18 gibt es für niemanden mehr zu ändern.
		const vorher = stand();
		expect(fotosSetzen('k-elias', 'eltern', NEIN, TAG)).toBeNull();
		als('eltern', 'k-familie-pichler'); // nur Info-Kopplung, keine Eltern-Rechte
		expect(fotosSetzen('k-elias', 'eltern', NEIN, TAG)).toBeNull();
		expect(fotosSetzen('k-elias', 'selbst', NEIN, TAG)).toBeNull();
		expect(stand()).toBe(vorher);
	});
});

describe('fotosSetzen: falsche Rolle → null, ohne Änderung, ohne Protokoll', () => {
	it('Leitung (GL der Füchse, Verwaltung, Admin) ändert nie direkt', () => {
		const vorher = stand();
		for (const person of ['p-katrin', 'p-theresa', 'p-johanna']) {
			als('leitung', person);
			expect(fotosSetzen('k-lena', 'eltern', NEIN, TAG)).toBeNull();
			expect(fotosSetzen('k-noah', 'eltern', JA, TAG)).toBeNull();
		}
		expect(stand()).toBe(vorher);
	});

	it('GL zugleich Elternteil: Katrin in der Leitungsansicht ändert auch bei Ben nichts', () => {
		const vorher = stand();
		als('leitung', 'p-katrin');
		demo.kontoId = 'k-familie-huber';
		expect(fotosSetzen('k-ben', 'eltern', JA, TAG)).toBeNull();
		expect(stand()).toBe(vorher);
		// In der Familienansicht als Bens Mutter dagegen schon.
		als('eltern', 'k-familie-huber');
		expect(fotosSetzen('k-ben', 'eltern', JA, TAG)).not.toBeNull();
	});

	it('fremde Eltern, unbekanntes Kind', () => {
		const vorher = stand();
		expect(fotosSetzen('k-ida', 'eltern', NEIN, TAG)).toBeNull();
		expect(fotosSetzen('gibt-es-nicht', 'eltern', NEIN, TAG)).toBeNull();
		expect(fotosSetzen('k-lena', 'selbst', JA, TAG)).toBeNull(); // Lena hat kein Konto
		expect(stand()).toBe(vorher);
	});

	it('Rückgängig nach einem Kontowechsel ändert nichts', () => {
		const umkehr = fotosSetzen('k-lena', 'eltern', NEIN, TAG)!;
		const vorher = stand();
		als('leitung', 'p-katrin');
		umkehr();
		expect(stand()).toBe(vorher);
	});
});

describe('fotosSetzen und Papier (Schutzregel)', () => {
	const datei = { name: 'fotos.pdf', typ: 'application/pdf', groesse: 1000 };

	it('Elias: Seite aus Papier; Widerruf in der App markiert den Nachweis, Rückgängig hebt das auf', () => {
		als('leitung', 'p-theresa');
		expect(papierHochladen('k-elias', 'fotos', '2026-10-15', datei, TAG)).not.toBeNull();
		expect(kind('k-elias').einwilligung.fotoSeiten?.selbst?.herkunft).toBe('papier');
		const davor = JSON.stringify({ e: kind('k-elias').einwilligung, p: kind('k-elias').papier });

		als('jugend', 'k-elias');
		const umkehr = fotosSetzen('k-elias', 'selbst', NEIN, TAG)!;
		expect(umkehr).not.toBeNull();
		expect(kind('k-elias').einwilligung.papier?.fotos).toBeUndefined();
		expect(kind('k-elias').papier![0].widerrufen).toEqual({ am: TAG, von: 'selbst' });
		expect(kind('k-elias').einwilligung.fotoSeiten?.selbst?.herkunft).toBe('app');

		umkehr();
		expect(JSON.stringify({ e: kind('k-elias').einwilligung, p: kind('k-elias').papier })).toBe(
			davor
		);
	});

	it('nur eine Anmerkung in der App löst die Seite vom Papier, ohne den Nachweis zu markieren', () => {
		als('leitung', 'p-theresa');
		papierHochladen('k-elias', 'fotos', '2026-10-15', datei, TAG);
		als('jugend', 'k-elias');
		expect(
			fotosSetzen('k-elias', 'selbst', { zugestimmt: true, anmerkung: 'Nur Gruppen.' }, TAG)
		).not.toBeNull();
		expect(kind('k-elias').einwilligung.papier?.fotos).toBeUndefined();
		expect(kind('k-elias').papier![0].widerrufen).toBeUndefined();
	});
});

describe('Rückgängig stellt nur die eigene Foto-Seite her (Review I-2)', () => {
	const datei = { name: 'erklaerung.pdf', typ: 'application/pdf', groesse: 1000 };

	it('A: ein Widerruf der Gesundheitsdaten dazwischen bleibt (letzterWiderruf, Papier-Zeiger)', () => {
		als('leitung', 'p-theresa');
		expect(papierHochladen('k-elias', 'gesundheit', '2026-10-15', datei, TAG)).not.toBeNull();
		als('jugend', 'k-elias');
		const umkehr = fotosSetzen('k-elias', 'selbst', NEIN, TAG)!;
		expect(widerrufen('k-elias', 'gesundheit', '2026-10-21', [])).not.toBe(false);
		const e = kind('k-elias').einwilligung;
		expect(e.letzterWiderruf?.gesundheit).toBe('2026-10-21');
		expect(e.papier?.gesundheit).toBeUndefined();

		umkehr();
		expect(e.letzterWiderruf?.gesundheit).toBe('2026-10-21');
		expect(e.letzterWiderruf?.fotosSelbst).toBeUndefined();
		expect(e.papier?.gesundheit).toBeUndefined();
		expect(e.gesundheit?.widerrufenAm).toBe('2026-10-21');
		expect(wirksam('k-elias')).toBe(true);
	});

	it('B: 14–17, Sophies Rückgängig lässt die spätere Wahl der Eltern stehen', () => {
		als('jugend', 'k-sophie');
		const umkehr = fotosSetzen('k-sophie', 'selbst', NEIN, TAG)!;
		als('eltern', 'k-familie-mayr');
		expect(
			fotosSetzen('k-sophie', 'eltern', { zugestimmt: true, anmerkung: 'Nur Gruppen.' }, TAG)
		).not.toBeNull();
		const eltern = JSON.stringify(kind('k-sophie').einwilligung.fotoSeiten?.eltern);
		const elternWiderruf = kind('k-sophie').einwilligung.letzterWiderruf?.fotos;

		als('jugend', 'k-sophie');
		umkehr();
		expect(JSON.stringify(kind('k-sophie').einwilligung.fotoSeiten?.eltern)).toBe(eltern);
		expect(kind('k-sophie').einwilligung.letzterWiderruf?.fotos).toBe(elternWiderruf);
		expect(kind('k-sophie').einwilligung.letzterWiderruf?.fotosSelbst).toBeUndefined();
		expect(wirksam('k-sophie')).toBe(true);
	});
});
