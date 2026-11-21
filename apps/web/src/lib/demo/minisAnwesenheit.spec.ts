import { beforeEach, describe, expect, it } from 'vitest';
import {
	gottesdiensteDerWoche,
	tagPlus,
	wochenBeginn,
	type Dienstwoche
} from '../minis/dienstwochen';
import { darfAbhaken, imAbhakFenster, zuErfassen } from '../minis/gerechtigkeit';
import {
	gottesdiensteAus,
	startAnwesenheiten,
	startDienstwochen,
	startEingesprungen,
	startVertretungen
} from './minis';
import {
	abhakenFuer,
	anwesenheitSpeichern,
	einsaetzeAlle,
	einsaetzeJetzt,
	erfassungFuerLeitung,
	meineAbhakbaren,
	meineMiniZahlen,
	offeneErfassungen
} from './minisAnwesenheit.svelte';
import { jetztLokal } from './minisAktionen.svelte';
import { termine as starttermine, type KalenderTermin } from './termine';
import { demo, demoZuruecksetzen } from './zustand.svelte';

/*
 * Rework P9f1 (Spez. §1, §5, §6): Wer abhaken darf und was er dabei sieht.
 * Eigene Gottesdienste relativ zur echten Demo-Zeit (gestern, vor zehn
 * Tagen, morgen), damit die Tests an jedem Stichtag gleich laufen.
 */
const jetzt = jetztLokal();
const heute = jetzt.slice(0, 10);
const um = (tage: number) => `${tagPlus(heute, tage)}T09:30`;
const messe = (id: string, start: string): KalenderTermin => ({
	id,
	start,
	titel: 'Pfarrgottesdienst',
	ort: 'Pfarrkirche',
	gruppe: 'minis',
	gottesdienst: true
});
const termine = [messe('g-gestern', um(-1)), messe('g-alt', um(-10)), messe('g-morgen', um(1))];
const woche = (start: string, minis: string[]): Dienstwoche => ({
	id: `dw-${wochenBeginn(start.slice(0, 10))}`,
	beginn: wochenBeginn(start.slice(0, 10)),
	minis,
	veroeffentlicht: true
});
const ELIAS_TEAM = ['k-elias', 'k-theo', 'k-marie'];

const alsElias = () => {
	demo.rolle = 'jugend';
	demo.hauptrolle = 'jugend';
	demo.kontoId = 'k-elias';
};
const alsSophie = () => {
	demo.rolle = 'jugend';
	demo.hauptrolle = 'jugend';
	demo.kontoId = 'k-sophie';
};
const alsMarkus = () => {
	demo.rolle = 'leitung';
	demo.hauptrolle = 'leitung';
	demo.ichId = 'p-markus';
};

beforeEach(() => {
	demoZuruecksetzen();
	demo.termine = structuredClone(termine);
	// Gestern und morgen können in derselben Woche liegen: dann eine Woche.
	const wochen = [woche(um(-10), ['k-hannah', 'k-simon']), woche(um(-1), ELIAS_TEAM)];
	const morgen = woche(um(1), ['k-katharina', 'k-julia']);
	if (!wochen.some((w) => w.id === morgen.id)) wochen.push(morgen);
	demo.dienstwochen = wochen;
	demo.vertretungen = [];
	demo.minisAnwesenheit = [];
	demo.zeitraeume = [];
});

describe('Obermini (Elias, eigenes Konto)', () => {
	it('hakt den eigenen Gottesdienst ab und sieht nur dessen Minis', () => {
		alsElias();
		const a = abhakenFuer('g-gestern')!;
		expect(a.eingeteilt).toEqual(ELIAS_TEAM);
		expect(a.weitere).toEqual([]);
		expect(a.bestehend).toBeUndefined();
		expect(anwesenheitSpeichern('g-gestern', ['k-elias', 'k-theo'])).not.toBeNull();
		expect(demo.minisAnwesenheit).toMatchObject([
			{ gottesdienstId: 'g-gestern', da: ['k-elias', 'k-theo'], erfasstVon: 'obermini' }
		]);
		// Danach korrigiert nur die Leitung.
		expect(abhakenFuer('g-gestern')).toBeNull();
		expect(anwesenheitSpeichern('g-gestern', ELIAS_TEAM)).toBeNull();
	});

	it('nur Eingeteilte, nichts Fremdes, nichts Künftiges, nichts nach 7 Tagen', () => {
		alsElias();
		expect(anwesenheitSpeichern('g-gestern', ['k-elias', 'k-hannah'])).toBeNull();
		expect(abhakenFuer('g-alt')).toBeNull();
		expect(abhakenFuer('g-morgen')).toBeNull();
		expect(meineAbhakbaren().map((e) => e.gottesdienst.id)).toEqual(['g-gestern']);
		// Keine Zahlen und keine Erfassungen für Familien.
		expect(einsaetzeJetzt().size).toBe(0);
		expect(offeneErfassungen()).toEqual([]);
		anwesenheitSpeichern('g-gestern', []);
		expect(erfassungFuerLeitung('g-gestern')).toBeUndefined();
		expect(meineAbhakbaren()).toEqual([]);
	});

	it('Wochen für alle: kein Abhaken durch den Obermini', () => {
		alsElias();
		demo.dienstwochen = demo.dienstwochen.map((w) =>
			w.id === woche(um(-1), []).id ? { ...w, minis: [], alle: true } : w
		);
		expect(abhakenFuer('g-gestern')).toBeNull();
	});
});

describe('Andere Konten', () => {
	it('Nicht-Obermini (Sophie) und Familie Berger dürfen nicht', () => {
		demo.dienstwochen[1].minis = [...ELIAS_TEAM, 'k-sophie', 'k-jonas'];
		alsSophie();
		expect(abhakenFuer('g-gestern')).toBeNull();
		expect(anwesenheitSpeichern('g-gestern', ['k-sophie'])).toBeNull();
		demo.rolle = 'eltern';
		demo.hauptrolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		expect(abhakenFuer('g-gestern')).toBeNull();
		expect(demo.minisAnwesenheit).toEqual([]);
	});

	it('Katrin (Leitung Füchse, kein Minis-Recht) darf nicht', () => {
		demo.rolle = 'leitung';
		demo.ichId = 'p-katrin';
		expect(abhakenFuer('g-gestern')).toBeNull();
	});
});

describe('Leitung (Markus)', () => {
	it('hakt auch ältere ab, wählt unter allen Minis und korrigiert mit Rückgängig', () => {
		alsMarkus();
		const a = abhakenFuer('g-alt')!;
		expect(a.eingeteilt).toEqual(['k-hannah', 'k-simon']);
		expect(a.weitere).toContain('k-elias');
		expect(a.weitere).not.toContain('k-hannah');
		expect(anwesenheitSpeichern('g-alt', ['k-hannah', 'k-elias'])).not.toBeNull();
		expect(abhakenFuer('g-alt')!.bestehend).toEqual(['k-hannah', 'k-elias']);
		const umkehr = anwesenheitSpeichern('g-alt', ['k-simon'])!;
		expect(demo.minisAnwesenheit).toHaveLength(1);
		expect(erfassungFuerLeitung('g-alt')?.da).toEqual(['k-simon']);
		umkehr();
		expect(erfassungFuerLeitung('g-alt')?.da).toEqual(['k-hannah', 'k-elias']);
		expect(anwesenheitSpeichern('g-morgen', [])).toBeNull();
		expect(anwesenheitSpeichern('g-alt', ['kein-mini'])).toBeNull();
	});

	it('Review K1: Ehemalige werden für Gottesdienste vor dem Abschied mit angeboten, danach nicht', () => {
		alsMarkus();
		demo.minisMerkmale = {
			...demo.minisMerkmale,
			'k-elias': { ausgeschieden: { am: heute, gemeldetVon: 'leitung' } }
		};
		expect(abhakenFuer('g-alt')!.weitere).toContain('k-elias');
		demo.minisMerkmale = {
			...demo.minisMerkmale,
			'k-elias': { ausgeschieden: { am: tagPlus(heute, -20), gemeldetVon: 'leitung' } }
		};
		expect(abhakenFuer('g-alt')!.weitere).not.toContain('k-elias');
	});

	it('Review K1: in einer Woche für alle steht der Ehemalige als Kachel, wenn der Gottesdienst davor war', () => {
		alsMarkus();
		demo.dienstwochen = demo.dienstwochen.map((w) =>
			w.minis.includes('k-hannah') ? { ...w, minis: [], alle: true } : w
		);
		demo.minisMerkmale = {
			...demo.minisMerkmale,
			'k-elias': { ausgeschieden: { am: heute, gemeldetVon: 'leitung' } }
		};
		expect(abhakenFuer('g-alt')!.eingeteilt).toContain('k-elias');
	});

	it('„Bitte erledigen“: nur die letzten 7 Tage ohne Erfassung', () => {
		alsMarkus();
		expect(offeneErfassungen().map((e) => e.gottesdienst.id)).toEqual(['g-gestern']);
		anwesenheitSpeichern('g-gestern', ELIAS_TEAM);
		expect(offeneErfassungen()).toEqual([]);
	});

	it('Zählung: erfasst zählt, wer da war', () => {
		alsMarkus();
		anwesenheitSpeichern('g-alt', ['k-hannah', 'k-elias']);
		const z = einsaetzeJetzt();
		expect(z.get('k-elias')).toEqual({ da: 2, nichtDa: 0, erfasst: 1 });
		expect(z.get('k-simon')).toEqual({ da: 0, nichtDa: 1, erfasst: 1 });
	});
});

describe('Startdaten relativ zum Datum', () => {
	const gottesdienste = gottesdiensteAus(starttermine);
	// Jeder Tag des Prüffensters zu drei Uhrzeiten.
	const zeiten: string[] = [];
	for (let t = '2026-10-13'; t <= '2026-12-12'; t = tagPlus(t, 1))
		for (const u of ['00:05', '09:31', '13:00', '23:55']) zeiten.push(`${t}T${u}`);

	it('an jedem Stichtag kann Elias abhaken und die Leitung hat „Wer war da?“', () => {
		for (const jetzt of zeiten) {
			const vertretungen = [...startVertretungen, ...startEingesprungen(jetzt)];
			const anwesenheiten = startAnwesenheiten(jetzt, vertretungen);
			const offen = zuErfassen({ wochen: startDienstwochen, gottesdienste, anwesenheiten, jetzt });
			expect(offen.length, jetzt).toBeGreaterThan(0);
			const elias = offen.filter((e) =>
				darfAbhaken({
					wer: { art: 'obermini', oberminis: ['k-elias'] },
					woche: e.woche,
					gottesdienst: e.gottesdienst,
					vertretungen,
					anwesenheiten,
					jetzt
				})
			);
			expect(elias.length, jetzt).toBeGreaterThan(0);
		}
	});

	it('vor dem Fenster ist fast alles erfasst, im Fenster nichts', () => {
		const jetzt = '2026-11-17T10:00';
		const vertretungen = [...startVertretungen, ...startEingesprungen(jetzt)];
		const anwesenheiten = startAnwesenheiten(jetzt, vertretungen);
		expect(anwesenheiten.length).toBeGreaterThan(3);
		for (const a of anwesenheiten) {
			const g = gottesdienste.find((x) => x.id === a.gottesdienstId)!;
			expect(imAbhakFenster(g, jetzt)).toBe(false);
			expect(gottesdiensteDerWoche([g], a.dienstwocheId.slice(3))).toHaveLength(1);
		}
	});
});

describe('Meine Minis: Zahlen (P9f2b T0g)', () => {
	it('einsaetzeAlle zählt ohne Archivgrenze, auch ohne Leitungsrecht', () => {
		alsElias();
		const alt = messe('g-uralt', '2020-03-01T09:30');
		demo.termine.push(alt);
		demo.dienstwochen.push({ ...woche(alt.start, ['k-elias']), id: 'dw-uralt' });
		expect(einsaetzeJetzt().size).toBe(0);
		expect(einsaetzeAlle().get('k-elias')?.da).toBe(2);
	});

	it('eigenes Kind: Dienste aller Zeiten, seit der ersten Woche, Team der nächsten Woche', () => {
		alsElias();
		const alt = messe('g-uralt', '2020-03-01T09:30');
		demo.termine.push(alt);
		demo.dienstwochen.push({ ...woche(alt.start, ['k-elias']), id: 'dw-uralt' });
		// Die nächste eigene Woche (diese oder in 14 Tagen) liegt in der Ausgabe.
		const naechste = woche(`${tagPlus(heute, 14)}T09:30`, ELIAS_TEAM);
		const davor = woche(`${tagPlus(heute, 7)}T09:30`, ['k-hannah', 'k-simon']);
		demo.dienstwochen.push(davor, naechste);
		// Ab der Woche vor zehn Tagen (Hannah/Simon = Team 1, Elias' Team = Team 2).
		demo.ausgaben = [
			{ id: 'a-test', beginn: wochenBeginn(um(-10).slice(0, 10)), ende: naechste.beginn }
		];
		const z = meineMiniZahlen('k-elias')!;
		expect(z.dienste).toBe(2);
		expect(z.seit).toBe('2020-03-01');
		expect(z.team).toBe(2);
	});

	it('fremdes Kind oder Leitung: undefined', () => {
		alsElias();
		expect(meineMiniZahlen('k-hannah')).toBeUndefined();
		alsMarkus();
		expect(meineMiniZahlen('k-elias')).toBeUndefined();
	});

	it('P9f2b §3.3: auch für ein ehemaliges eigenes Kind', () => {
		alsElias();
		demo.minisMerkmale = {
			...demo.minisMerkmale,
			'k-elias': { ausgeschieden: { am: '2026-01-01', gemeldetVon: 'leitung' } }
		};
		expect(meineMiniZahlen('k-elias')).toBeDefined();
	});
});
