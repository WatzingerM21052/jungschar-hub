import { beforeEach, describe, expect, it } from 'vitest';
import {
	dienstEinteilen,
	dienstZusagen,
	tauschAnfragen,
	tauschBestaetigen,
	tauschZurueckziehen,
	uebernahmeAblehnen,
	uebernahmeZurueckziehen,
	uebernehmen,
	zusageZuruecknehmen
} from './minisAktionen.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

// P0 (Rework-Audit §3.1): Jede Minis-Aktion prüft selbst, wer sie ausführt.
// Startzustand: Familie Berger verwaltet Jonas, Sophie sich selbst.

const stand = () => JSON.stringify({ d: demo.dienstplan, t: demo.tausch, z: demo.zugesagt });
const dienst = (gottesdienstId: string, index: number) =>
	demo.dienstplan.find((g) => g.id === gottesdienstId)!.dienste[index];

const alsBerger = () => {
	demo.rolle = 'eltern';
	demo.hauptrolle = 'eltern';
	demo.kontoId = 'k-familie-berger';
};
const alsSophie = () => {
	demo.rolle = 'jugend';
	demo.hauptrolle = 'jugend';
	demo.kontoId = 'k-sophie';
};
const alsKatrinElternteil = () => {
	demo.hauptrolle = 'leitung';
	demo.rolle = 'eltern';
	demo.ichId = 'p-katrin';
	demo.kontoId = 'k-familie-huber';
};
const alsLeitung = () => {
	demo.rolle = 'leitung';
	demo.hauptrolle = 'leitung';
	demo.ichId = 'p-sarah'; // P0b: GL mit Minis-Verantwortung
};

describe('Minis: Leitungsaktionen nur für die Leitung', () => {
	beforeEach(() => demoZuruecksetzen());

	for (const [name, setzen] of [
		['Familie Berger', alsBerger],
		['Sophie (Jugend)', alsSophie],
		['Katrin als Elternteil', alsKatrinElternteil]
	] as const) {
		it(`${name}: einteilen, bestätigen und ablehnen ändern nichts`, () => {
			setzen();
			const vorher = stand();
			expect(dienstEinteilen('g-1018', 4, 'Paul')).toBeNull();
			tauschBestaetigen('tb-1');
			uebernahmeAblehnen('tb-1');
			expect(stand()).toBe(vorher);
		});
	}

	it('die Leitung teilt ein, bestätigt und lehnt ab', () => {
		alsLeitung();
		expect(dienstEinteilen('g-1018', 4, 'Paul')).not.toBeNull();
		expect(dienst('g-1018', 4).mini).toBe('Paul');
		uebernahmeAblehnen('tb-1');
		expect(demo.tausch.find((t) => t.id === 'tb-1')?.uebernimmt).toBeUndefined();
	});
});

describe('Minis: nur für die eigenen Minis', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		alsBerger();
	});

	it('Berger sagt für Jonas zu und nimmt es zurück', () => {
		const umkehr = dienstZusagen('g-1018:Leuchter:Jonas');
		expect(umkehr).not.toBeNull();
		expect(demo.zugesagt).toEqual(['g-1018:Leuchter:Jonas']);
		zusageZuruecknehmen('g-1018:Leuchter:Jonas');
		expect(demo.zugesagt).toEqual([]);
	});

	it('Berger sagt nicht für Sophie zu', () => {
		expect(dienstZusagen('g-1025:Leuchter:Sophie')).toBeNull();
		expect(demo.zugesagt).toEqual([]);
	});

	it('keine Zusage für einen Dienst, den das eigene Mini gar nicht hat', () => {
		expect(dienstZusagen('g-1025:Leuchter:Jonas')).toBeNull();
		expect(dienstZusagen('g-1018:Kreuz:Jonas')).toBeNull();
	});

	it('eine fremde Zusage lässt sich nicht zurücknehmen', () => {
		alsSophie();
		dienstZusagen('g-1025:Leuchter:Sophie');
		alsBerger();
		zusageZuruecknehmen('g-1025:Leuchter:Sophie');
		expect(demo.zugesagt).toEqual(['g-1025:Leuchter:Sophie']);
	});

	it('Tausch nur für eigene Dienste anfragen', () => {
		expect(tauschAnfragen('g-1025', 'Leuchter', 'Sophie')).toBeNull();
		expect(tauschAnfragen('g-1025', 'Leuchter', 'Jonas')).toBeNull();
		expect(tauschAnfragen('g-1018', 'Leuchter', 'Jonas')).not.toBeNull();
		expect(demo.tausch).toHaveLength(4);
	});

	it('eine fremde Tauschanfrage lässt sich nicht zurückziehen', () => {
		tauschZurueckziehen('g-1101', 'Leuchter', 'Hanna');
		expect(demo.tausch.some((t) => t.id === 'tb-2')).toBe(true);
	});

	it('die eigene Tauschanfrage lässt sich zurückziehen', () => {
		tauschAnfragen('g-1018', 'Leuchter', 'Jonas');
		tauschZurueckziehen('g-1018', 'Leuchter', 'Jonas');
		expect(demo.tausch).toHaveLength(3);
	});

	it('übernehmen nur als eigenes Mini und nie die eigene Anfrage', () => {
		expect(uebernehmen('tb-2', 'Sophie')).toBeNull();
		tauschAnfragen('g-1018', 'Leuchter', 'Jonas');
		const eigene = demo.tausch.find((t) => t.von === 'Jonas')!;
		expect(uebernehmen(eigene.id, 'Jonas')).toBeNull();
		expect(uebernehmen('tb-2', 'Jonas')).not.toBeNull();
		expect(demo.tausch.find((t) => t.id === 'tb-2')?.uebernimmt).toBe('Jonas');
	});

	it('eine fremde Übernahme lässt sich nicht zurückziehen', () => {
		alsSophie();
		uebernehmen('tb-2', 'Sophie');
		alsBerger();
		uebernahmeZurueckziehen('tb-2');
		expect(demo.tausch.find((t) => t.id === 'tb-2')?.uebernimmt).toBe('Sophie');
	});

	it('Sophie sagt für sich selbst zu', () => {
		alsSophie();
		expect(dienstZusagen('g-1025:Leuchter:Sophie')).not.toBeNull();
	});

	it('die Leitung hat hier keine eigenen Minis', () => {
		alsLeitung();
		const vorher = stand();
		expect(dienstZusagen('g-1018:Leuchter:Jonas')).toBeNull();
		expect(tauschAnfragen('g-1018', 'Leuchter', 'Jonas')).toBeNull();
		expect(uebernehmen('tb-2', 'Jonas')).toBeNull();
		expect(stand()).toBe(vorher);
	});
});
