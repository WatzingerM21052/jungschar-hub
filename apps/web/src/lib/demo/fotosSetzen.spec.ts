import { beforeEach, describe, expect, it } from 'vitest';
import { demo, demoZuruecksetzen, fotosSetzen, widerrufen } from './zustand.svelte';
import { papierHochladen } from './papierAktionen.svelte';
import { fotosWirksam, fotosZusammenfassung } from '../verwaltung/fotos';
import type { FotoPunkt } from '../verwaltung/modell';

/*
 * Design-Runde D2: `fotosSetzen` (Spez. 2026-11-01 §2, Zustandsketten 1–5
 * und 8 im Plan). Rollen über `demo.rolle`/`demo.kontoId`, wie in
 * `zustand.spec.ts`.
 */

const TAG = '2026-10-20';
const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;
const sortiert = (s: ReadonlySet<FotoPunkt>) => [...s].sort();
const wirksam = (id: string, tag = TAG) => sortiert(fotosWirksam(kind(id), tag));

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

describe('fotosSetzen: Eltern wählen für Lena (Kette 1–3)', () => {
	it('Kette 1: F1, F2, F3, F6 gelten; Zusammenfassung; Protokoll ohne Inhalt', () => {
		const vorher = demo.protokoll.length;
		expect(fotosSetzen('k-lena', 'eltern', ['F1', 'F2', 'F3', 'F6'], TAG)).not.toBeNull();
		expect(wirksam('k-lena')).toEqual(['F1', 'F2', 'F3', 'F6']);
		expect(fotosZusammenfassung(fotosWirksam(kind('k-lena'), TAG))).toBe(
			'Galerie, Pfarrblatt · mit Vorname'
		);
		expect(kind('k-lena').einwilligung.fotoSeiten?.eltern).toMatchObject({
			am: TAG,
			herkunft: 'app'
		});
		expect(demo.protokoll).toHaveLength(vorher + 1);
		const eintrag = demo.protokoll.at(-1)!;
		expect(eintrag).toMatchObject({
			aktion: 'foto-zustimmung-geaendert',
			kindId: 'k-lena',
			wer: 'k-familie-berger'
		});
		expect(JSON.stringify(eintrag)).not.toMatch(/F[1-7]/);
	});

	it('Kette 2: F7 ohne F2 und F6 ohne F3–F5 werden nicht gespeichert', () => {
		expect(fotosSetzen('k-lena', 'eltern', ['F1', 'F7', 'F6'], TAG)).not.toBeNull();
		expect(wirksam('k-lena')).toEqual(['F1']);
		const punkte = kind('k-lena').einwilligung.fotoSeiten!.eltern!.punkte;
		expect(punkte.F7).toBeUndefined();
		expect(punkte.F6).toBeUndefined();
	});

	it('Kette 3: F1 abschalten widerruft alles Abhängige mit Datum; Rückgängig stellt den Stand her', () => {
		expect(fotosSetzen('k-lena', 'eltern', ['F1', 'F2', 'F3', 'F6'], '2026-10-15')).not.toBeNull();
		const davor = JSON.stringify(kind('k-lena').einwilligung);
		const protokollDavor = demo.protokoll.length;

		const umkehr = fotosSetzen('k-lena', 'eltern', ['F2', 'F3', 'F6'], TAG);
		expect(umkehr).not.toBeNull();
		expect(wirksam('k-lena')).toEqual([]);
		expect(fotosZusammenfassung(fotosWirksam(kind('k-lena'), TAG))).toBe('Keine Fotos');
		const punkte = kind('k-lena').einwilligung.fotoSeiten!.eltern!.punkte;
		for (const p of ['F1', 'F2', 'F3', 'F6'] as const) expect(punkte[p]?.widerrufenAm).toBe(TAG);
		expect(kind('k-lena').einwilligung.letzterWiderruf?.fotos).toBe(TAG);

		umkehr!();
		expect(JSON.stringify(kind('k-lena').einwilligung)).toBe(davor);
		expect(wirksam('k-lena')).toEqual(['F1', 'F2', 'F3', 'F6']);
		// Auch das Rückgängigmachen steht im Protokoll (das Protokoll selbst bleibt unverändert).
		expect(demo.protokoll).toHaveLength(protokollDavor + 2);
	});

	it('Abwählen eines einzelnen Punkts widerruft nur diesen', () => {
		expect(fotosSetzen('k-lena', 'eltern', ['F1'], TAG)).not.toBeNull();
		const punkte = kind('k-lena').einwilligung.fotoSeiten!.eltern!.punkte;
		expect(punkte.F1).toEqual({ am: '2026-09-10' });
		expect(punkte.F2).toEqual({ am: '2026-09-10', widerrufenAm: TAG });
		expect(fotosZusammenfassung(fotosWirksam(kind('k-lena'), TAG))).toBe(
			'Nur fotografieren, nicht zeigen'
		);
	});

	it('keine echte Änderung: null, ohne Protokoll', () => {
		const vorher = stand();
		// Lena hat F1 + F2 (Übernahme); F6 ohne Ort wird ohnehin nicht gespeichert.
		expect(fotosSetzen('k-lena', 'eltern', ['F2', 'F1', 'F6'], TAG)).toBeNull();
		expect(stand()).toBe(vorher);
	});

	it('erste Wahl „keine Fotos“ (Jonas, noch nichts gewählt) wird gespeichert', () => {
		expect(fotosSetzen('k-jonas', 'eltern', [], TAG)).not.toBeNull();
		expect(kind('k-jonas').einwilligung.fotoSeiten?.eltern).toEqual({
			am: TAG,
			herkunft: 'app',
			punkte: {}
		});
	});
});

describe('fotosSetzen: 14–17 und ab 18 (Kette 4, 5)', () => {
	it('Kette 4: Sophie F1, F2; Eltern Mayr F1, F2, F4 → es gilt F1, F2', () => {
		als('jugend', 'k-sophie');
		expect(fotosSetzen('k-sophie', 'selbst', ['F1', 'F2'], TAG)).toBeNull(); // schon F1 + F2
		als('eltern', 'k-familie-mayr');
		expect(fotosSetzen('k-sophie', 'eltern', ['F1', 'F2', 'F4'], TAG)).not.toBeNull();
		expect(wirksam('k-sophie')).toEqual(['F1', 'F2']);
		als('jugend', 'k-sophie');
		expect(fotosSetzen('k-sophie', 'selbst', ['F1', 'F4'], TAG)).not.toBeNull();
		expect(wirksam('k-sophie')).toEqual(['F1', 'F4']);
		expect(kind('k-sophie').einwilligung.letzterWiderruf?.fotosSelbst).toBe(TAG);
	});

	it('bei 14–17 ändert jede Seite nur ihre eigene', () => {
		const vorher = stand();
		als('jugend', 'k-sophie');
		expect(fotosSetzen('k-sophie', 'eltern', ['F1'], TAG)).toBeNull();
		als('eltern', 'k-familie-mayr');
		expect(fotosSetzen('k-sophie', 'selbst', ['F1'], TAG)).toBeNull();
		expect(stand()).toBe(vorher);
	});

	it('Kette 5: Elias (19) wählt seine eigene Seite, nur die zählt', () => {
		als('jugend', 'k-elias');
		expect(fotosSetzen('k-elias', 'selbst', ['F1', 'F2', 'F7', 'F5', 'F6'], TAG)).not.toBeNull();
		expect(wirksam('k-elias')).toEqual(['F1', 'F2', 'F5', 'F6', 'F7']);
		// Die Eltern-Seite ab 18 gibt es für niemanden mehr zu ändern.
		const vorher = stand();
		expect(fotosSetzen('k-elias', 'eltern', ['F1'], TAG)).toBeNull();
		als('eltern', 'k-familie-pichler'); // nur Info-Kopplung, keine Eltern-Rechte
		expect(fotosSetzen('k-elias', 'eltern', ['F1'], TAG)).toBeNull();
		expect(fotosSetzen('k-elias', 'selbst', ['F1'], TAG)).toBeNull();
		expect(stand()).toBe(vorher);
	});
});

describe('fotosSetzen: falsche Rolle → null, ohne Änderung, ohne Protokoll (Kette 8)', () => {
	it('Leitung (GL der Füchse, Verwaltung, Admin) ändert nie direkt', () => {
		const vorher = stand();
		for (const person of ['p-katrin', 'p-theresa', 'p-johanna']) {
			als('leitung', person);
			expect(fotosSetzen('k-lena', 'eltern', ['F1'], TAG)).toBeNull();
			expect(fotosSetzen('k-noah', 'eltern', ['F1', 'F2'], TAG)).toBeNull();
		}
		expect(stand()).toBe(vorher);
	});

	it('GL zugleich Elternteil: Katrin in der Leitungsansicht ändert auch bei Ben nichts', () => {
		const vorher = stand();
		als('leitung', 'p-katrin');
		demo.kontoId = 'k-familie-huber';
		expect(fotosSetzen('k-ben', 'eltern', ['F1', 'F2'], TAG)).toBeNull();
		expect(stand()).toBe(vorher);
		// In der Familienansicht als Bens Mutter dagegen schon.
		als('eltern', 'k-familie-huber');
		expect(fotosSetzen('k-ben', 'eltern', ['F1', 'F2'], TAG)).not.toBeNull();
	});

	it('fremde Eltern, unbekanntes Kind', () => {
		const vorher = stand();
		expect(fotosSetzen('k-ida', 'eltern', ['F1'], TAG)).toBeNull();
		expect(fotosSetzen('gibt-es-nicht', 'eltern', ['F1'], TAG)).toBeNull();
		expect(fotosSetzen('k-lena', 'selbst', ['F1'], TAG)).toBeNull(); // Lena hat kein Konto
		expect(stand()).toBe(vorher);
	});

	it('Rückgängig nach einem Kontowechsel ändert nichts', () => {
		const umkehr = fotosSetzen('k-lena', 'eltern', ['F1'], TAG)!;
		const vorher = stand();
		als('leitung', 'p-katrin');
		umkehr();
		expect(stand()).toBe(vorher);
	});
});

describe('fotosSetzen und Papier (Schutzregel)', () => {
	it('Elias: Seite aus Papier; Abwählen in der App markiert den Nachweis, Rückgängig hebt das auf', () => {
		als('leitung', 'p-theresa');
		const id = papierHochladen(
			'k-elias',
			'fotos',
			'2026-10-15',
			{ name: 'fotos.pdf', typ: 'application/pdf', groesse: 1000 },
			TAG,
			['F1', 'F2', 'F3']
		);
		expect(id).not.toBeNull();
		expect(kind('k-elias').einwilligung.fotoSeiten?.selbst?.herkunft).toBe('papier');
		const davor = JSON.stringify({ e: kind('k-elias').einwilligung, p: kind('k-elias').papier });

		als('jugend', 'k-elias');
		const umkehr = fotosSetzen('k-elias', 'selbst', ['F1', 'F2'], TAG)!;
		expect(umkehr).not.toBeNull();
		expect(kind('k-elias').einwilligung.papier?.fotos).toBeUndefined();
		expect(kind('k-elias').papier![0].widerrufen).toEqual({ am: TAG, von: 'selbst' });
		expect(kind('k-elias').einwilligung.fotoSeiten?.selbst?.herkunft).toBe('app');

		umkehr();
		expect(JSON.stringify({ e: kind('k-elias').einwilligung, p: kind('k-elias').papier })).toBe(
			davor
		);
	});

	it('nur Hinzufügen in der App löst die Seite vom Papier, ohne den Nachweis zu markieren', () => {
		als('leitung', 'p-theresa');
		papierHochladen(
			'k-elias',
			'fotos',
			'2026-10-15',
			{ name: 'fotos.pdf', typ: 'application/pdf', groesse: 1000 },
			TAG,
			['F1']
		);
		als('jugend', 'k-elias');
		expect(fotosSetzen('k-elias', 'selbst', ['F1', 'F2'], TAG)).not.toBeNull();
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
		const umkehr = fotosSetzen('k-elias', 'selbst', ['F1'], TAG)!;
		expect(widerrufen('k-elias', 'gesundheit', '2026-10-21', [])).not.toBe(false);
		const e = kind('k-elias').einwilligung;
		expect(e.letzterWiderruf?.gesundheit).toBe('2026-10-21');
		expect(e.papier?.gesundheit).toBeUndefined();

		umkehr();
		expect(e.letzterWiderruf?.gesundheit).toBe('2026-10-21');
		expect(e.letzterWiderruf?.fotosSelbst).toBeUndefined();
		expect(e.papier?.gesundheit).toBeUndefined();
		expect(e.gesundheit?.widerrufenAm).toBe('2026-10-21');
		expect(wirksam('k-elias')).toEqual(['F1', 'F2']);
	});

	it('B: 14–17, Sophies Rückgängig lässt die spätere Wahl der Eltern stehen', () => {
		als('jugend', 'k-sophie');
		const umkehr = fotosSetzen('k-sophie', 'selbst', ['F1'], TAG)!;
		als('eltern', 'k-familie-mayr');
		expect(fotosSetzen('k-sophie', 'eltern', ['F1', 'F2', 'F4'], TAG)).not.toBeNull();
		const eltern = JSON.stringify(kind('k-sophie').einwilligung.fotoSeiten?.eltern);
		const elternWiderruf = kind('k-sophie').einwilligung.letzterWiderruf?.fotos;

		als('jugend', 'k-sophie');
		umkehr();
		expect(JSON.stringify(kind('k-sophie').einwilligung.fotoSeiten?.eltern)).toBe(eltern);
		expect(kind('k-sophie').einwilligung.letzterWiderruf?.fotos).toBe(elternWiderruf);
		expect(kind('k-sophie').einwilligung.letzterWiderruf?.fotosSelbst).toBeUndefined();
		expect(wirksam('k-sophie')).toEqual(['F1', 'F2']);
	});
});
