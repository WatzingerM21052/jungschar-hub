import { beforeEach, describe, expect, it, vi } from 'vitest';
import { anmelden } from './sitzung.svelte';
import {
	geplantAn,
	naechsteTermine,
	planbar,
	programmSetzen,
	programmVon
} from './wochenplan.svelte';
import {
	demo,
	demoZuruecksetzen,
	gruppenstundeLoeschen,
	terminAbsagen,
	terminAnlegen
} from './zustand.svelte';

/* Feste Testuhr wie in archiv.spec.ts. */
vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 10, 0) });
});

/*
 * Wochenplan (Block C, 14.12.): Idee auf einen Termin legen. Nur die
 * Leitung, nur Jungschar-Termine der eigenen Gruppen, Rückgängig holt den
 * alten Stand, gelöschte Ideen bleiben als „nicht mehr da“ erkennbar.
 */
beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung');
});

const idee = () => demo.gruppenstunden[0];

describe('Wochenplan', () => {
	it('liefert kommende planbare Termine, früheste zuerst, ohne Gottesdienste und Minis', () => {
		const liste = naechsteTermine();
		expect(liste.length).toBeGreaterThan(0);
		for (const t of liste) {
			expect(planbar(t)).toBe(true);
			expect(t.gottesdienst).toBeFalsy();
			expect(t.gruppe).not.toBe('minis');
			expect(t.start.slice(0, 10) >= '2026-12-12').toBe(true);
		}
		const starts = liste.map((t) => t.start);
		expect(starts).toEqual([...starts].sort());
	});

	it('legt eine Idee auf einen Termin, Rückgängig nimmt sie wieder ab', () => {
		const t = naechsteTermine()[0];
		const umkehr = programmSetzen(t.id, { art: 'gruppenstunde', id: idee().id });
		expect(umkehr).not.toBeNull();
		expect(programmVon(t)).toMatchObject({ art: 'gruppenstunde', titel: idee().titel });
		expect(geplantAn('gruppenstunde', idee().id).map((x) => x.id)).toContain(t.id);
		umkehr!();
		expect(demo.termine.find((x) => x.id === t.id)!.programm).toBeUndefined();
	});

	it('Ersetzen holt mit Rückgängig die vorige Idee zurück', () => {
		const t = naechsteTermine()[0];
		programmSetzen(t.id, { art: 'gruppenstunde', id: idee().id });
		const sg = demo.spielgeschichten[0];
		const umkehr = programmSetzen(t.id, { art: 'spielgeschichte', id: sg.id });
		expect(programmVon(t)?.titel).toBe(sg.titel);
		umkehr!();
		expect(programmVon(demo.termine.find((x) => x.id === t.id)!)?.id).toBe(idee().id);
	});

	it('lehnt unbekannte Ideen, abgesagte Termine und Familien ab', () => {
		const t = naechsteTermine()[0];
		expect(programmSetzen(t.id, { art: 'gruppenstunde', id: 'gibt-es-nicht' })).toBeNull();
		terminAbsagen(t.id);
		expect(planbar(t)).toBe(false);
		expect(programmSetzen(t.id, { art: 'gruppenstunde', id: idee().id })).toBeNull();

		const t2id = terminAnlegen(
			{
				titel: 'Gruppenstunde',
				datum: '2027-01-08',
				beginn: '16:00',
				ende: '17:30',
				ort: 'Pfarrheim',
				hinweis: ''
			},
			'fuechse'
		)!;
		const t2 = demo.termine.find((x) => x.id === t2id)!;
		expect(planbar(t2)).toBe(true);
		programmSetzen(t2.id, { art: 'gruppenstunde', id: idee().id });
		anmelden('eltern');
		expect(programmVon(t2)).toBeNull();
		expect(programmSetzen(t2.id, null)).toBeNull();
		expect(demo.termine.find((x) => x.id === t2.id)!.programm).toBeDefined();
	});

	it('zeigt eine gelöschte Idee als „nicht mehr da“ (ohne Titel)', () => {
		const t = naechsteTermine()[0];
		const id = idee().id;
		programmSetzen(t.id, { art: 'gruppenstunde', id });
		gruppenstundeLoeschen(id);
		expect(programmVon(t)).toEqual({
			art: 'gruppenstunde',
			id,
			titel: undefined,
			dauer: undefined
		});
	});
});
