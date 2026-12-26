import { beforeEach, describe, expect, it } from 'vitest';
import { startAktionen } from './aktionen';
import { serverAktionenSetzen } from '../echt/aktionen.svelte';
import { geraet } from '../testraum/art';
import type { KontoStand } from '../testraum/konto';
import { kontoStand } from '../testraum/kontoStand.svelte';
import { kinderDerGruppe } from './auswahl.svelte';
import { leitungsEinzelAufgaben } from './aufgabenJetzt.svelte';
import {
	anwesenheitVierWochen,
	gruppenStaende,
	kommendeTermine,
	lagerStaende,
	offeneAktionen,
	zaehler,
	zahlKurz
} from './leitungsraum.svelte';
import { anmelden } from './sitzung.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

const heute = '2026-11-24';

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('admin');
	demo.rolle = 'leitung';
});

describe('Anwesenheit der letzten vier Wochen', () => {
	it('rechnet aus eingetragenen Stunden, Wochen ohne Eintrag bleiben leer', () => {
		const kinder = kinderDerGruppe('fuechse');
		demo.anwesenheit = { 'f-1120': kinder.slice(0, 2).map((k) => k.id) };
		const a = anwesenheitVierWochen(['fuechse'], heute)!;
		const soll = Math.round((2 / kinder.length) * 100);
		expect(a.prozent).toBe(soll);
		expect(a.wochen).toEqual([null, null, null, soll]);
	});

	it('nichts eingetragen: null statt 0 %', () => {
		demo.anwesenheit = {};
		expect(anwesenheitVierWochen(['fuechse'], heute)).toBeNull();
		demo.anwesenheit = { 'f-1120': [] };
		expect(anwesenheitVierWochen(['fuechse'], heute)).toBeNull();
	});

	it('Kinder, die nicht mehr in der Gruppe sind, heben die Quote nie über 100 %', () => {
		const alle = kinderDerGruppe('fuechse').map((k) => k.id);
		demo.anwesenheit = { 'f-1120': [...alle, 'k-weg'] };
		expect(anwesenheitVierWochen(['fuechse'], heute)!.prozent).toBe(100);
	});
});

describe('Echtes Konto ohne Verbindung', () => {
	it('kennt die Zahl der Angemeldeten nicht und zeigt keine Null', () => {
		geraet.echt = true;
		kontoStand.wert = { stark: true, rollen: [{ art: 'admin' }] } as unknown as KontoStand;
		try {
			demo.aktionen = [{ ...startAktionen[0], anmeldeschluss: '2099-01-01' }];
			serverAktionenSetzen(null);
			expect(offeneAktionen(heute).map((a) => a.angemeldet)).toEqual([null]);
			serverAktionenSetzen({
				aktionen: [{ ...demo.aktionen[0], angemeldet: 3 }],
				meine: [],
				kinder: []
			});
			expect(offeneAktionen(heute).map((a) => a.angemeldet)).toEqual([3]);
		} finally {
			geraet.echt = false;
			kontoStand.wert = null;
			serverAktionenSetzen(null);
		}
	});
});

describe('Listen je Rolle', () => {
	it('Stand der Gruppen: jede sichtbare Gruppe einmal, nächste Stunde zuerst', () => {
		const staende = gruppenStaende(heute);
		expect(staende.map((s) => s.gruppe.id).sort()).toEqual(demo.gruppen.map((g) => g.id).sort());
		const starts = staende.flatMap((s) => (s.naechste ? [s.naechste.start] : []));
		expect(starts).toEqual([...starts].sort());
	});

	it('eine abgesagte Stunde ist weder die nächste noch fehlt ihr ein Programm', () => {
		anmelden('leitung');
		const stunde = gruppenStaende(heute)[0].naechste!;
		delete stunde.programm;
		const aufgabe = () =>
			leitungsEinzelAufgaben(heute).some((a) => a.id === `programm:${stunde.id}`);
		expect(aufgabe()).toBe(true);
		demo.abgesagt.push(stunde.id);
		expect(gruppenStaende(heute)[0].naechste?.id).not.toBe(stunde.id);
		expect(aufgabe()).toBe(false);
	});

	it('Stand-Tafel und Aufgaben zählen dieselben offenen Listen, Abgesagtes fehlt in beiden', () => {
		anmelden('leitung');
		const tafel = () => gruppenStaende(heute)[0].offeneListen;
		const offen = () => leitungsEinzelAufgaben(heute).filter((a) => a.art === 'anwesenheit');
		const vorher = offen().length;
		expect(vorher).toBeGreaterThan(0);
		expect(tafel()).toBe(vorher);
		demo.abgesagt.push(offen()[0].id.replace('anwesenheit:', ''));
		expect(offen()).toHaveLength(vorher - 1);
		expect(tafel()).toBe(vorher - 1);
	});

	it('reine Minis-Verantwortliche: nur Pfarr- und Minis-Termine, kein Lager', () => {
		anmelden('minis');
		const gruppen = new Set(kommendeTermine('2026-10-13').map((t) => t.gruppe));
		expect([...gruppen].every((g) => g === 'pfarre' || g === 'minis')).toBe(true);
		expect(lagerStaende()).toEqual([]);
	});

	it('Abgesagtes steht nicht bei den kommenden Terminen', () => {
		const erster = kommendeTermine(heute)[0];
		demo.abgesagt.push(erster.id);
		expect(kommendeTermine(heute).map((t) => t.id)).not.toContain(erster.id);
	});
});

it('Zahlen kurz', () => {
	expect(zahlKurz(55)).toBe('55');
	expect(zahlKurz(1234)).toBe('1,2 Tsd.');
	expect(zaehler(99)).toBe('99');
	expect(zaehler(100)).toBe('99+');
});
