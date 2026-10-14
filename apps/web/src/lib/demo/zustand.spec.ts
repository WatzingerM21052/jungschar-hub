import { beforeEach, describe, expect, it } from 'vitest';
import {
	abzeichenVergeben,
	albumSichtbarkeit,
	anwesenheitSpeichern,
	notfallkarteOeffnen,
	terminAbsagen,
	terminAnlegen,
	demo,
	demoZuruecksetzen,
	dienstEinteilen,
	fundAustragen,
	infoSenden,
	tauschBestaetigen,
	uebernahmeAblehnen
} from './zustand.svelte';

const dienst = (gottesdienstId: string, index: number) =>
	demo.dienstplan.find((g) => g.id === gottesdienstId)!.dienste[index];

describe('Demo-Zustand: Leitung', () => {
	beforeEach(() => demoZuruecksetzen());

	it('bestätigt einen Tausch: Dienst wechselt, Anfrage ist erledigt', () => {
		tauschBestaetigen('tb-1');
		expect(dienst('g-1025', 3)).toEqual({ rolle: 'Weihrauchfass', mini: 'Hanna' });
		expect(demo.tausch.map((t) => t.id)).toEqual(['tb-2']);
	});

	it('ändert ohne Meldung nichts', () => {
		tauschBestaetigen('tb-2');
		expect(dienst('g-1101', 1).mini).toBe('Hanna');
		expect(demo.tausch).toHaveLength(2);
	});

	it('lässt die Anfrage nach einer Ablehnung offen', () => {
		uebernahmeAblehnen('tb-1');
		expect(demo.tausch.find((t) => t.id === 'tb-1')?.uebernimmt).toBeUndefined();
		expect(dienst('g-1025', 3).mini).toBe('Elias');
	});

	it('teilt freie Dienste ein und gibt sie wieder frei', () => {
		dienstEinteilen('g-1018', 4, 'Paul');
		expect(dienst('g-1018', 4).mini).toBe('Paul');
		dienstEinteilen('g-1018', 4, null);
		expect(dienst('g-1018', 4).mini).toBeNull();
	});

	it('teilt niemanden doppelt im selben Gottesdienst ein', () => {
		dienstEinteilen('g-1018', 4, 'Mia');
		expect(dienst('g-1018', 4).mini).toBeNull();
	});

	it('trägt abgeholte Fundstücke aus, auch wenn sie gemeldet waren', () => {
		demo.fundGemeldet.push('fs-1');
		fundAustragen('fs-1');
		expect(demo.fundstuecke.some((f) => f.id === 'fs-1')).toBe(false);
		expect(demo.fundGemeldet).toEqual([]);
		expect(demo.fundstuecke).toHaveLength(4);
	});

	it('ändert die Sichtbarkeit nur beim gewählten Album', () => {
		albumSichtbarkeit('start', 'oeffentlich');
		expect(demo.alben.map((a) => a.sichtbarkeit)).toEqual([
			'pfarre',
			'oeffentlich',
			'teilnehmende'
		]);
	});

	it('speichert Anwesenheit ohne Doppelte und überschreibt den alten Stand', () => {
		anwesenheitSpeichern('f-1009', ['k-lena', 'k-ben', 'k-lena']);
		expect(demo.anwesenheit['f-1009']).toEqual(['k-lena', 'k-ben']);
		anwesenheitSpeichern('f-1009', ['k-anna']);
		expect(demo.anwesenheit['f-1009']).toEqual(['k-anna']);
	});

	it('vergibt Abzeichen nur einmal pro Kind', () => {
		expect(abzeichenVergeben('rallye', ['k-lena', 'k-clara'])).toBe(1);
		expect(demo.abzeichen['k-clara']).toEqual(['rallye']);
		expect(demo.abzeichen['k-lena'].filter((a) => a === 'rallye')).toHaveLength(1);
	});

	it('protokolliert jeden Blick auf eine Notfallkarte', () => {
		notfallkarteOeffnen('k-ben');
		expect(demo.zugriffe).toHaveLength(1);
		expect(demo.zugriffe[0]).toMatchObject({ was: 'notfallkarte:k-ben', wer: 'Katrin' });
	});

	it('legt einen Termin an, der im gemeinsamen Kalender steht', () => {
		const id = terminAnlegen(
			{
				titel: ' Kekse backen ',
				datum: '2026-12-04',
				beginn: '16:00',
				ende: '',
				ort: 'Pfarrheim',
				hinweis: ''
			},
			'fuechse'
		);
		const t = demo.termine.find((x) => x.id === id);
		expect(t).toMatchObject({ titel: 'Kekse backen', start: '2026-12-04T16:00', fuer: 'Lena' });
		expect(t?.ende).toBeUndefined();
		expect(t?.hinweis).toBeUndefined();
	});

	it('markiert abgesagte Termine, ohne sie zu löschen', () => {
		terminAbsagen('f-1023');
		terminAbsagen('f-1023');
		expect(demo.abgesagt).toEqual(['f-1023']);
		expect(demo.termine.some((t) => t.id === 'f-1023')).toBe(true);
	});

	it('schickt Infos nur an eine ganze Gruppe, die neueste zuerst', () => {
		infoSenden({ betreff: 'Ausflug', nachricht: 'Bitte Jause mitnehmen.' }, 'fuechse', 'Katrin');
		expect(demo.infos[0]).toMatchObject({ gruppe: 'fuechse', von: 'Katrin', betreff: 'Ausflug' });
		expect(demo.infos).toHaveLength(2);
	});

	it('setzt alles zurück', () => {
		demo.rolle = 'leitung';
		tauschBestaetigen('tb-1');
		demoZuruecksetzen();
		expect(demo.rolle).toBe('familie');
		expect(demo.tausch).toHaveLength(2);
		expect(dienst('g-1025', 3).mini).toBe('Elias');
	});
});
