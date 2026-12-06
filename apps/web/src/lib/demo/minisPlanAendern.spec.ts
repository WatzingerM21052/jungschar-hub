import { beforeEach, describe, expect, it } from 'vitest';
import { teamNummern, type Dienstwoche } from '../minis/dienstwochen';
import { wochenDerAusgabe } from '../minis/katalog';
import { alleMinis, jetztLokal } from './minisAktionen.svelte';
import {
	aenderbareWochen,
	ausgabeZurueckziehen,
	letzteAusgabe,
	miniInVeroeffentlichtesTeam,
	veroeffentlichteWocheAendern,
	veroeffentlichteWocheEntfernen,
	wocheAenderbar
} from './minisPlanAendern.svelte';
import { entwurfErstellen, fruehesterStart, geschwisterVon } from './minisPlanAktionen.svelte';
import { verabschieden } from './minisAbschied.svelte';
import { demo, demoZuruecksetzen, kennungenFuerKind } from './zustand.svelte';

/*
 * P9f2c (#145): veröffentlichten Plan nachträglich ändern. Markus führt den
 * Plan. Die Wochen werden nie mit festem Datum gesucht, sondern relativ zu
 * heute (Lehre aus minis-dialoge.e2e.ts).
 */
const heute = () => jetztLokal().slice(0, 10);
const alsLeitung = () => {
	demo.rolle = 'leitung';
	demo.hauptrolle = 'leitung';
	demo.ichId = 'p-markus';
};
const veroeffentlicht = () => demo.dienstwochen.filter((w) => w.veroeffentlicht);
const ausgabe = () => letzteAusgabe()!;
const nummern = () => teamNummern(wochenDerAusgabe(ausgabe(), veroeffentlicht()));
const kuenftige = () => aenderbareWochen(ausgabe().id).filter((w) => !w.alle);
const namen = () => alleMinis().map((m) => m.name);
const glockenNeu = () => demo.meldungen.filter((m) => m.id.startsWith('minisplan-geaendert:'));
const woche = (id: string) => demo.dienstwochen.find((w) => w.id === id)!;
/** Ein Mini, der in `w` nicht eingeteilt ist. */
const fremd = (w: Dienstwoche) => alleMinis().find((m) => !w.minis.includes(m.id))!.id;

beforeEach(() => {
	demoZuruecksetzen();
	alsLeitung();
});

describe('Woche ändern', () => {
	it('tauscht einen Mini, setzt „geändert“ und meldet nur den Betroffenen, ohne Namen', () => {
		// Eine Woche ohne Vertretungen: sonst kommt zu Recht eine zweite Meldung
		// („Die Vertretung fällt weg“) dazu, die eigene Tests prüfen. Welche Woche
		// das ist, hängt vom Datum ab (ab 6.12. hatte die erste eine Vertretung).
		const w = kuenftige().find((x) => !demo.vertretungen.some((v) => v.dienstwocheId === x.id))!;
		expect(w).toBeDefined();
		const raus = w.minis[0];
		const rein = fremd(w);
		const teamsVorher = Math.max(...nummern().values());
		const umkehr = veroeffentlichteWocheAendern(w.id, [...w.minis.slice(1), rein], false);
		expect(umkehr).toBeTypeOf('function');
		expect(woche(w.id).minis).toContain(rein);
		expect(woche(w.id).minis).not.toContain(raus);
		expect(demo.minisGeaendert).toContain(w.id);
		// Keine neuen Team-Nummern („Team 4“), die Woche behält ihre.
		expect(Math.max(...nummern().values())).toBe(teamsVorher);
		const g = glockenNeu();
		expect(g).toHaveLength(1);
		expect(g[0].an.sort()).toEqual(
			[...new Set([...kennungenFuerKind(raus), ...kennungenFuerKind(rein)])].sort()
		);
		for (const n of namen()) expect(g[0].text).not.toContain(n);
	});

	it('eine laufende oder vergangene Woche ist nicht änderbar', () => {
		const laufend = veroeffentlicht().find((w) => w.beginn <= heute())!;
		expect(wocheAenderbar(laufend)).toBe(false);
		expect(veroeffentlichteWocheAendern(laufend.id, [], true)).toBeNull();
	});

	it('Familien dürfen nicht ändern', () => {
		demo.rolle = 'eltern';
		const w = kuenftige()[0];
		expect(veroeffentlichteWocheAendern(w.id, [], true)).toBeNull();
	});

	it('„Woche für alle“ nimmt die Vertretungen der Woche zurück und meldet allen', () => {
		const w = kuenftige().find((x) => demo.vertretungen.some((v) => v.dienstwocheId === x.id));
		if (!w) return expect.fail('Startdaten: keine künftige Woche mit Vertretung');
		const anzahl = demo.vertretungen.filter((v) => v.dienstwocheId === w.id).length;
		veroeffentlichteWocheAendern(w.id, [], true);
		expect(woche(w.id).alle).toBe(true);
		expect(demo.vertretungen.some((v) => v.dienstwocheId === w.id)).toBe(false);
		expect(demo.minisVertretungenZurueck.filter((v) => v.dienstwocheId === w.id)).toHaveLength(
			anzahl
		);
	});

	it('wer neu in die Woche kommt und dort übernommen hat: die Übernahme gilt nicht mehr', () => {
		const w = kuenftige()[0];
		const helfer = fremd(w);
		demo.vertretungen.push({
			id: 'v-test',
			dienstwocheId: w.id,
			gottesdienstId: 'g-test',
			von: w.minis[0],
			uebernimmt: helfer,
			bestaetigt: true
		});
		veroeffentlichteWocheAendern(w.id, [...w.minis, helfer], false);
		const v = demo.vertretungen.find((x) => x.id === 'v-test')!;
		expect(v.uebernimmt).toBeUndefined();
		expect(v.bestaetigt).toBe(false);
		expect(demo.minisVertretungenZurueck.some((x) => x.id === 'v-test')).toBe(true);
	});

	it('Rückgängig stellt alles wieder her; nach einer weiteren Änderung geht es nicht mehr', () => {
		const [a, b] = kuenftige();
		const vorher = JSON.stringify(demo.dienstwochen);
		const umkehr = veroeffentlichteWocheAendern(a.id, [], true)!;
		expect(umkehr()).toBeUndefined();
		expect(JSON.stringify(demo.dienstwochen)).toBe(vorher);
		expect(glockenNeu()).toHaveLength(0);

		const zweite = veroeffentlichteWocheAendern(a.id, [], true)!;
		veroeffentlichteWocheAendern(b.id, [], true);
		expect(zweite()).toMatch(/^Geht nicht mehr/);
		expect(woche(a.id).alle).toBe(true);
	});
});

describe('Woche entfernen und Ausgabe zurückziehen', () => {
	it('entfernt eine Woche; die Ausgabe passt sich an', () => {
		const letzte = kuenftige().at(-1)!;
		veroeffentlichteWocheEntfernen(letzte.id);
		expect(demo.dienstwochen.some((w) => w.id === letzte.id)).toBe(false);
		expect(ausgabe().ende < letzte.beginn).toBe(true);
		expect(glockenNeu()).toHaveLength(1);
	});

	it('nur die letzte Ausgabe lässt sich zurückziehen', () => {
		const frueher = demo.ausgaben.find((a) => a.id !== ausgabe().id)!;
		expect(ausgabeZurueckziehen(frueher.id)).toBeNull();
	});

	it('zurückziehen: nur künftige Wochen fallen weg, ein neuer Plan schließt direkt an', () => {
		const a = ausgabe();
		const bleiben = wochenDerAusgabe(a, veroeffentlicht()).filter((w) => w.beginn <= heute());
		expect(ausgabeZurueckziehen(a.id)).toBeTypeOf('function');
		expect(aenderbareWochen(a.id)).toHaveLength(0);
		for (const w of bleiben) expect(demo.dienstwochen.some((x) => x.id === w.id)).toBe(true);
		const glocke = glockenNeu().find((g) => /zurückgezogen/.test(g.text));
		expect(glocke?.an.length).toBeGreaterThan(0);
		const letzte = bleiben.at(-1)!.beginn;
		expect(fruehesterStart() > letzte).toBe(true);
	});

	it('Review: Rückgängig geht nicht mehr, sobald ein neuer Entwurf begonnen wurde', () => {
		const u = ausgabeZurueckziehen(ausgabe().id)!;
		expect(entwurfErstellen(fruehesterStart())).toBeTypeOf('function');
		expect(u()).toMatch(/Geht nicht mehr/);
	});
});

describe('Mini in ein anderes Team', () => {
	it('verschiebt in allen künftigen Wochen der Ausgabe, ohne neue Team-Nummern', () => {
		const w = kuenftige()[0];
		const nr = nummern();
		const von = nr.get(w.id)!;
		const ziel = [...new Set(nr.values())].find((n) => n !== von)!;
		// Ein Mini ohne Geschwister im Team.
		const mini = w.minis.find((id) => geschwisterVon(id).length === 1)!;
		const vergangen = JSON.stringify(veroeffentlicht().filter((x) => x.beginn <= heute()));
		expect(miniInVeroeffentlichtesTeam(mini, ausgabe().id, ziel)).toBeTypeOf('function');
		const nachher = nummern();
		for (const x of kuenftige()) {
			if (nachher.get(x.id) === ziel) expect(x.minis).toContain(mini);
			else expect(x.minis).not.toContain(mini);
		}
		expect(Math.max(...nachher.values())).toBe(Math.max(...nr.values()));
		// Begonnene Wochen bleiben, wie sie waren (bis auf die eingefrorene Nummer).
		const ohneTeam = (s: string) =>
			JSON.stringify(
				(JSON.parse(s) as Dienstwoche[]).map((w) => {
					delete w.team;
					return w;
				})
			);
		expect(ohneTeam(JSON.stringify(veroeffentlicht().filter((x) => x.beginn <= heute())))).toBe(
			ohneTeam(vergangen)
		);
		const g = glockenNeu().find((x) => x.text.includes('neues Team'));
		expect(g?.an).toEqual(kennungenFuerKind(mini));
	});
});

describe('Abschied behält die Team-Nummern', () => {
	it('fällt ein Mini aus künftigen Wochen, entsteht kein neues Team', () => {
		const w = kuenftige()[0];
		const mini = w.minis.find((id) => !alleMinis().find((m) => m.id === id)?.obermini)!;
		const vorher = Math.max(...nummern().values());
		expect(verabschieden(mini, w.beginn)).toBeTypeOf('function');
		expect(Math.max(...nummern().values())).toBe(vorher);
	});
});
