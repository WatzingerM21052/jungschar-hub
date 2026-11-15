import { beforeEach, describe, expect, it } from 'vitest';
import type { Kind } from '../verwaltung/modell';
import { wochenEnde } from '../minis/dienstwochen';
import { minisAus, startMinisMerkmale } from './minis';
import {
	alleMinis,
	eintragenMoeglich,
	vertretungEintragen,
	zeitraumEintragen
} from './minisAktionen.svelte';
import {
	entwurfErstellen,
	entwurfVerwerfen,
	fruehesterStart,
	geschwisterLoesen,
	geschwisterVerbinden,
	geschwisterVon,
	merkmalSetzen,
	miniInTeamVerschieben,
	planVeroeffentlichen,
	wocheAnpassen
} from './minisPlanAktionen.svelte';
import { startKinder } from './verwaltung';
import { demo, demoZuruecksetzen } from './zustand.svelte';

/*
 * Rework P9b (Spez. §2–§4): Entwurf, Merkmale, Hand-Familien und Vertretung
 * von Hand. Den Plan führen nur Minis-Verantwortliche (Markus, Sarah) und die
 * Verwaltung in der Leitungsansicht; Familie, Jugendliche und Katrin als GL
 * ohne Minis-Recht ändern nichts. Der Start-Plan endet mit der Woche ab
 * 3.1.2027, an jedem Stichtag (13.10.–12.12.) beginnt ein neuer Plan darum
 * frühestens am 10.1.2027.
 */

const alsLeitung = (ichId = 'p-markus') => {
	demo.rolle = 'leitung';
	demo.hauptrolle = 'leitung';
	demo.ichId = ichId;
};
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
const ohneRecht: [string, () => void][] = [
	['Familie Berger', alsBerger],
	['Sophie (Jugend)', alsSophie],
	['Katrin (GL ohne Minis-Recht)', () => alsLeitung('p-katrin')],
	['Katrin im Familienbereich', alsKatrinElternteil]
];

const stand = () =>
	JSON.stringify({
		w: demo.dienstwochen,
		v: demo.vertretungen,
		e: demo.minisEntwurf,
		f: demo.minisFamilien,
		m: demo.minisMerkmale,
		g: demo.meldungen
	});
const ERSTER = '2027-01-10';
const teamVon = (id: string) => demo.minisEntwurf!.teams.findIndex((t) => t.includes(id));
const woche = (id: string) => demo.minisEntwurf!.wochen.find((w) => w.id === id)!;

beforeEach(() => {
	demoZuruecksetzen();
	alsLeitung();
});

describe('Entwurf erstellen', () => {
	it('frühestens die Woche nach dem veröffentlichten Plan', () => {
		expect(fruehesterStart()).toBe(ERSTER);
	});

	it('13 Wochen ab 10.1., drei Teams mit allen Minis, nichts veröffentlicht', () => {
		const vorher = JSON.stringify(demo.dienstwochen);
		expect(entwurfErstellen(ERSTER, 13)).not.toBeNull();
		const e = demo.minisEntwurf!;
		expect(e.ab).toBe(ERSTER);
		expect(e.wochen).toHaveLength(13);
		expect(e.wochen.every((w) => !w.veroeffentlicht)).toBe(true);
		expect(e.teams).toHaveLength(3);
		expect(e.teams.flat().sort()).toEqual(
			alleMinis()
				.map((m) => m.id)
				.sort()
		);
		// Die Teams wechseln sich ab.
		expect(e.wochen.slice(0, 4).map((w) => e.teamJeWoche[w.id])).toEqual([0, 1, 2, 0]);
		expect(JSON.stringify(demo.dienstwochen)).toBe(vorher);
	});

	it('ein Tag mitten in der Woche beginnt mit deren Sonntag', () => {
		entwurfErstellen('2027-01-20', 4);
		expect(demo.minisEntwurf!.ab).toBe('2027-01-17');
		expect(demo.minisEntwurf!.wochen).toHaveLength(4);
	});

	it('zu früh, zu wenige oder zu viele Wochen: nichts', () => {
		expect(entwurfErstellen('2027-01-03', 13)).toBeNull();
		expect(entwurfErstellen(ERSTER, 3)).toBeNull();
		expect(entwurfErstellen(ERSTER, 14)).toBeNull();
		expect(entwurfErstellen(ERSTER, 4.5)).toBeNull();
		expect(entwurfErstellen('kein Tag', 13)).toBeNull();
		expect(demo.minisEntwurf).toBeNull();
	});

	it('Weihnachten ist als Woche für alle vorbelegt', () => {
		demo.dienstwochen = [];
		const start = fruehesterStart();
		expect(start <= '2026-12-20').toBe(true);
		entwurfErstellen(start, 13);
		const weihnachten = demo.minisEntwurf!.wochen.find((w) => w.beginn === '2026-12-20')!;
		expect(weihnachten).toMatchObject({ alle: true, minis: [] });
		expect(demo.minisEntwurf!.teamJeWoche[weihnachten.id]).toBeUndefined();
	});

	it('neu vorschlagen ersetzt den Entwurf, die Umkehr holt ihn zurück', () => {
		entwurfErstellen(ERSTER, 13);
		const erster = JSON.stringify(demo.minisEntwurf);
		const umkehr = entwurfErstellen(ERSTER, 6)!;
		expect(demo.minisEntwurf!.wochen).toHaveLength(6);
		umkehr();
		expect(JSON.stringify(demo.minisEntwurf)).toBe(erster);
	});

	it('verwerfen und zurückholen', () => {
		entwurfErstellen(ERSTER, 13);
		const umkehr = entwurfVerwerfen()!;
		expect(demo.minisEntwurf).toBeNull();
		umkehr();
		expect(demo.minisEntwurf).not.toBeNull();
		entwurfVerwerfen();
		expect(entwurfVerwerfen()).toBeNull();
	});
});

describe('Teams umstellen', () => {
	beforeEach(() => {
		entwurfErstellen(ERSTER, 13);
	});

	it('Valentin wechselt das Team, Magdalena (gleiches Konto) wandert mit', () => {
		const alt = teamVon('k-valentin');
		expect(teamVon('k-magdalena')).toBe(alt);
		const ziel = (alt + 1) % 3;
		const umkehr = miniInTeamVerschieben('k-valentin', ziel)!;
		expect(teamVon('k-valentin')).toBe(ziel);
		expect(teamVon('k-magdalena')).toBe(ziel);
		const e = demo.minisEntwurf!;
		for (const w of e.wochen) {
			if (e.teamJeWoche[w.id] === ziel) expect(w.minis).toContain('k-valentin');
			if (e.teamJeWoche[w.id] === alt) expect(w.minis).not.toContain('k-valentin');
		}
		umkehr();
		expect(teamVon('k-valentin')).toBe(alt);
	});

	it('von Hand angepasste Wochen bleiben, wie sie sind', () => {
		const alt = teamVon('k-valentin');
		const ziel = (alt + 1) % 3;
		const e = demo.minisEntwurf!;
		const zielWoche = e.wochen.find((w) => e.teamJeWoche[w.id] === ziel)!;
		wocheAnpassen(zielWoche.id, ['k-theo', 'k-marie'], false);
		miniInTeamVerschieben('k-valentin', ziel);
		expect(woche(zielWoche.id).minis).toEqual(['k-theo', 'k-marie']);
		expect(demo.minisEntwurf!.angepasst).toEqual([zielWoche.id]);
	});

	it('Hand-Geschwister wandern gemeinsam', () => {
		geschwisterVerbinden('k-elias', 'k-theo');
		const ziel = (teamVon('k-elias') + 1) % 3;
		miniInTeamVerschieben('k-elias', ziel);
		expect(teamVon('k-theo')).toBe(ziel);
	});

	it('ungültiges Team oder schon dort: nichts', () => {
		expect(miniInTeamVerschieben('k-theo', 7)).toBeNull();
		expect(miniInTeamVerschieben('k-theo', teamVon('k-theo'))).toBeNull();
		expect(miniInTeamVerschieben('k-lena', 0)).toBeNull();
	});

	it('Woche anpassen: Auswahl ohne Doppelte und Unbekannte, oder für alle', () => {
		const id = demo.minisEntwurf!.wochen[1].id;
		const umkehr = wocheAnpassen(id, ['k-theo', 'k-theo', 'k-niemand', 'k-jonas'], false)!;
		expect(woche(id).minis).toEqual(['k-theo', 'k-jonas']);
		expect(demo.minisEntwurf!.angepasst).toEqual([id]);
		umkehr();
		expect(demo.minisEntwurf!.angepasst).toEqual([]);
		expect(woche(id).minis.length).toBeGreaterThanOrEqual(5);
		wocheAnpassen(id, ['k-theo'], true);
		expect(woche(id)).toMatchObject({ alle: true, minis: [] });
		expect(wocheAnpassen('dw-gibts-nicht', [], false)).toBeNull();
	});
});

describe('Veröffentlichen', () => {
	it('hängt nur hinten an, meldet den Familien, leert den Entwurf', () => {
		entwurfErstellen(ERSTER, 13);
		const bisher = JSON.stringify(demo.dienstwochen);
		const anzahl = demo.dienstwochen.length;
		expect(planVeroeffentlichen()).toBe(true);
		expect(demo.dienstwochen).toHaveLength(anzahl + 13);
		expect(JSON.stringify(demo.dienstwochen.slice(0, anzahl))).toBe(bisher);
		expect(demo.dienstwochen.slice(anzahl).every((w) => w.veroeffentlicht)).toBe(true);
		expect(demo.dienstwochen[anzahl].beginn).toBe(ERSTER);
		expect(demo.minisEntwurf).toBeNull();
		const meldung = demo.meldungen.find((m) => m.id === `minisplan:${ERSTER}`)!;
		expect(meldung).toMatchObject({ art: 'minis', pfad: '/minis' });
		expect(meldung.text).toBe('Neuer Minis-Plan ab 10. Jänner');
		expect(meldung.an).toEqual(expect.arrayContaining(['k-familie-berger', 'k-sophie']));
		// Danach beginnt der nächste Plan erst nach dem neuen.
		expect(fruehesterStart()).toBe('2027-04-11');
		expect(planVeroeffentlichen()).toBe(false);
	});

	it('ein Zeitraum nach dem Entwurf gilt auch für die Entwurfswochen', () => {
		entwurfErstellen(ERSTER, 13);
		const e = demo.minisEntwurf!;
		const w = e.wochen.find((x) => x.minis.includes('k-theo'))!;
		expect(zeitraumEintragen('k-theo', w.beginn, wochenEnde(w.beginn))).not.toBeNull();
		expect(planVeroeffentlichen()).toBe(true);
		expect(demo.dienstwochen.find((x) => x.id === w.id)!.minis).not.toContain('k-theo');
	});

	it('ohne Entwurf: nichts', () => {
		const vorher = stand();
		expect(planVeroeffentlichen()).toBe(false);
		expect(stand()).toBe(vorher);
	});
});

describe('Merkmale', () => {
	it('Obermini an und aus, mit Umkehr', () => {
		const umkehr = merkmalSetzen('k-theo', 'obermini', true)!;
		expect(alleMinis().find((m) => m.id === 'k-theo')?.obermini).toBe(true);
		umkehr();
		expect(demo.minisMerkmale['k-theo']).toBeUndefined();
		merkmalSetzen('k-elias', 'obermini', false);
		expect(demo.minisMerkmale['k-elias']).toBeUndefined();
	});

	it('Obermini und in Vorbereitung schließen sich aus', () => {
		expect(merkmalSetzen('k-elias', 'inVorbereitung', true)).toBeNull();
		expect(merkmalSetzen('k-amelie', 'obermini', true)).toBeNull();
		expect(merkmalSetzen('k-theo', 'obermini', false)).toBeNull();
		expect(merkmalSetzen('k-lena', 'obermini', true)).toBeNull();
	});
});

describe('Geschwister von Hand', () => {
	it('Elias mit Valentin: auch mit Magdalena (Konto der Koflers)', () => {
		geschwisterVerbinden('k-elias', 'k-valentin');
		expect(geschwisterVon('k-elias').sort()).toEqual(['k-elias', 'k-magdalena', 'k-valentin']);
		expect(alleMinis().find((m) => m.id === 'k-elias')?.familie).toBe('k-familie-kofler');
	});

	it('ohne Konto: eine eigene Hand-Familie', () => {
		const kinder: Kind[] = startKinder.map((k) => (k.id === 'k-theo' ? { ...k, eltern: [] } : k));
		const minis = minisAus(kinder, startMinisMerkmale, { 'k-elias': 'x', 'k-theo': 'x' });
		expect(minis.find((m) => m.id === 'k-elias')?.familie).toBe('hand-x');
		expect(minis.find((m) => m.id === 'k-theo')?.familie).toBe('hand-x');
	});

	it('schon Geschwister, sich selbst oder kein Mini: nichts', () => {
		expect(geschwisterVerbinden('k-valentin', 'k-magdalena')).toBeNull();
		expect(geschwisterVerbinden('k-elias', 'k-elias')).toBeNull();
		expect(geschwisterVerbinden('k-elias', 'k-lena')).toBeNull();
		expect(demo.minisFamilien).toEqual({});
	});

	it('lösen: Hand-Verbindung weg, Konto-Geschwister bleiben', () => {
		const umkehr = geschwisterVerbinden('k-elias', 'k-theo')!;
		expect(geschwisterLoesen('k-magdalena')).toBeNull();
		expect(geschwisterLoesen('k-elias')).not.toBeNull();
		expect(demo.minisFamilien).toEqual({});
		expect(geschwisterVon('k-elias')).toEqual(['k-elias']);
		// Die alte Umkehr greift nicht mehr, weil sich seither etwas geändert hat.
		umkehr();
		expect(demo.minisFamilien).toEqual({});
	});

	it('zwei Hand-Familien verschmelzen', () => {
		geschwisterVerbinden('k-elias', 'k-theo');
		geschwisterVerbinden('k-marie', 'k-simon');
		geschwisterVerbinden('k-theo', 'k-simon');
		expect(new Set(Object.values(demo.minisFamilien)).size).toBe(1);
		expect(geschwisterVon('k-elias')).toHaveLength(4);
	});
});

describe('Vertretung von Hand', () => {
	const offen = () => demo.vertretungen.find((v) => v.id === 'v-start-offen')!;

	it('Markus trägt Jonas ein: sofort bestätigt, Umkehr nimmt es zurück', () => {
		const umkehr = vertretungEintragen('v-start-offen', 'k-jonas')!;
		expect(offen()).toMatchObject({ uebernimmt: 'k-jonas', bestaetigt: true });
		umkehr();
		expect(offen().bestaetigt).toBe(false);
		expect(offen().uebernimmt).toBeUndefined();
	});

	it('nicht, wer selbst schon dient oder sich abgemeldet hat', () => {
		const w = demo.dienstwochen.find((x) => x.id === offen().dienstwocheId)!;
		const dabei = w.minis.find((id) => id !== offen().von)!;
		expect(eintragenMoeglich('v-start-offen', dabei)).toBe(false);
		expect(vertretungEintragen('v-start-offen', dabei)).toBeNull();
		expect(vertretungEintragen('v-start-offen', offen().von)).toBeNull();
		expect(vertretungEintragen('v-start-offen', 'k-lena')).toBeNull();
		// Schon vergeben: nicht noch einmal von Hand.
		expect(vertretungEintragen('v-start-wartet', 'k-jonas')).toBeNull();
	});

	it('Sarah (GL mit Minis-Rolle) darf es auch', () => {
		alsLeitung('p-sarah');
		expect(vertretungEintragen('v-start-offen', 'k-jonas')).not.toBeNull();
	});
});

describe('Ohne Recht ändert sich nichts', () => {
	for (const [wer, als] of ohneRecht)
		it(wer, () => {
			entwurfErstellen(ERSTER, 13);
			geschwisterVerbinden('k-elias', 'k-theo');
			als();
			const vorher = stand();
			const id = demo.minisEntwurf!.wochen[0].id;
			expect(entwurfErstellen(ERSTER, 6)).toBeNull();
			expect(miniInTeamVerschieben('k-valentin', (teamVon('k-valentin') + 1) % 3)).toBeNull();
			expect(wocheAnpassen(id, ['k-theo'], false)).toBeNull();
			expect(planVeroeffentlichen()).toBe(false);
			expect(merkmalSetzen('k-theo', 'obermini', true)).toBeNull();
			expect(geschwisterVerbinden('k-marie', 'k-simon')).toBeNull();
			expect(geschwisterLoesen('k-elias')).toBeNull();
			expect(vertretungEintragen('v-start-offen', 'k-jonas')).toBeNull();
			expect(entwurfVerwerfen()).toBeNull();
			expect(stand()).toBe(vorher);
		});
});
