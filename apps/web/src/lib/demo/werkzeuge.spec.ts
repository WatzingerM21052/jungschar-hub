import { beforeEach, describe, expect, it } from 'vitest';
import { icons } from '../icons';
import { anmelden } from './sitzung.svelte';
import {
	schnellAnSetzen,
	schnellLesen,
	schnellWahlSetzen
} from '../darstellung/schnellzugriffe.svelte';
import { meineSchnellwege, moeglicheWege, standardWege } from './schnellwege.svelte';
import { werkzeuge, werkzeugSuche } from './werkzeuge.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

const seiten = Object.keys(import.meta.glob('../../routes/**/+page.svelte')).map((p) =>
	p.replace('../../routes', '').replace('/+page.svelte', '')
);
/** Gibt es zu dem Pfad eine Seite? `[id]` passt auf einen Abschnitt. */
const gibtEs = (pfad: string) => {
	const teile = pfad.split(/[?#]/)[0].split('/');
	return seiten.some((s) => {
		const muster = s.split('/');
		return (
			muster.length === teile.length && muster.every((m, i) => m.startsWith('[') || m === teile[i])
		);
	});
};
const als = (rolle: 'leitung' | 'minis' | 'verantwortlich' | 'admin') => {
	demoZuruecksetzen();
	anmelden(rolle);
	demo.rolle = 'leitung';
};
const alle = (wort: string) => werkzeugSuche(wort).flatMap((b) => b.treffer.map((t) => t.titel));

beforeEach(() => als('admin'));

describe('Verzeichnis', () => {
	for (const rolle of ['leitung', 'minis', 'verantwortlich', 'admin'] as const)
		it(`${rolle}: jeder Weg führt auf eine echte Seite, jedes Icon gibt es`, () => {
			als(rolle);
			const liste = werkzeuge();
			for (const w of liste) {
				expect(gibtEs(w.pfad), w.pfad).toBe(true);
				expect(w.icon in icons, w.icon).toBe(true);
			}
			expect(new Set(liste.map((w) => w.id)).size).toBe(liste.length);
			expect(meineSchnellwege('leitung')).toHaveLength(4);
		});

	it('reine Minis-Verantwortliche: nichts aus der Jungschar, auch nicht über die Suche', () => {
		als('minis');
		const gruppen = new Set(werkzeuge().map((w) => w.gruppe));
		expect([...gruppen].sort()).toEqual(['minis', 'planen']);
		expect(alle('packliste')).toEqual([]);
		expect(alle('kind aufnehmen')).toEqual([]);
	});

	it('GL ohne Recht „planen“: kein Termin, keine Info, kein neuer Brief', () => {
		als('leitung');
		demo.personen.find((p) => p.id === 'p-katrin')!.eingeschraenkt = ['planen'];
		const ids = werkzeuge().map((w) => w.id);
		for (const id of ['termin-neu', 'info', 'elternbrief-neu', 'rezept-neu'])
			expect(ids).not.toContain(id);
		expect(ids).toContain('gruppen');
	});
});

describe('Suche', () => {
	it('findet Aktionen ohne Menüpunkt und andere Wörter', () => {
		expect(alle('packliste')[0]).toBe('Packliste');
		expect(alle('zeltlager')).toContain('Lagerprogramm');
		expect(alle('beleg')).toContain('Lager-Kassa');
		expect(alle('wer war da')).toContain('Anwesenheit eintragen');
	});

	it('Umlaute auch als „ue“, Groß und Klein egal, alle Wörter müssen passen', () => {
		expect(alle('KUECHE')).toContain('Küche & Rezepte');
		expect(alle('küche')).toContain('Küche & Rezepte');
		expect(alle('elternbrief xyz')).toEqual([]);
	});

	it('Ideenkiste: Titel wie eingegeben, höchstens fünf je Block', () => {
		const spiel = demo.spiele[0];
		expect(alle(spiel.titel)).toContain(spiel.titel);
		for (const b of werkzeugSuche('e')) expect(b.treffer.length).toBeLessThanOrEqual(5);
		expect(werkzeugSuche('  ')).toEqual([]);
	});
});

describe('Schnellzugriffe (0033)', () => {
	beforeEach(() => {
		schnellAnSetzen(false);
		schnellWahlSetzen('leitung', []);
	});
	const ids = () => meineSchnellwege('leitung').map((w) => w.id);

	it('ausgeschaltet gilt der Standard, auch mit gemerkter Wahl', () => {
		schnellWahlSetzen('leitung', ['spiele']);
		expect(ids()).toEqual(standardWege('leitung').map((w) => w.id));
		schnellAnSetzen(true);
		expect(ids()).toEqual(['spiele']);
	});
	it('fehlt das Recht, fällt der Weg weg', () => {
		schnellAnSetzen(true);
		schnellWahlSetzen('leitung', ['verwaltung', 'dienstplan']);
		expect(ids()).toEqual(['verwaltung', 'dienstplan']);
		als('minis');
		expect(ids()).toEqual(['dienstplan']);
	});
	it('Familien bekommen nur offene Seiten, nie etwas aus der Leitung', () => {
		demoZuruecksetzen();
		anmelden('eltern');
		const wege = moeglicheWege('familie');
		expect(wege.length).toBeGreaterThan(4);
		for (const w of wege) {
			expect(gibtEs(w.pfad), w.pfad).toBe(true);
			expect(w.pfad.startsWith('/leitung')).toBe(false);
		}
		expect(standardWege('familie')).toHaveLength(4);
	});
	it('verträgt kaputte Einträge am Gerät', () => {
		const leer = { an: false, leitung: [], familie: [] };
		for (const roh of [null, 'x', 'null', '[]', '{"leitung":5}'])
			expect(schnellLesen(roh)).toEqual(leer);
		expect(schnellLesen('{"an":true,"leitung":["a","a",1,"b","c","d","e"]}').leitung).toEqual([
			'a',
			'b',
			'c',
			'd'
		]);
	});
});
