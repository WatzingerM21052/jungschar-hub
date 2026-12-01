import { beforeEach, describe, expect, it } from 'vitest';
import type { Kind } from '../verwaltung/modell';
import { gottesdiensteDerWoche, tagPlus, wochenEnde } from '../minis/dienstwochen';
import { ausgabeTitel } from '../minis/kirchenjahr';
import { GRUSS_MAX, TITEL_MAX, wochenDerAusgabe } from '../minis/katalog';
import { minisAus, PLAN_AB, startAusgaben, startDienstwochen, startMinisMerkmale } from './minis';
import {
	alleGottesdienste,
	alleMinis,
	eintragenMoeglich,
	jetztLokal,
	vertretungEintragen,
	zeitraumEintragen
} from './minisAktionen.svelte';
import {
	ausgabeBeschriften,
	entwurfAbweichungen,
	entwurfErstellen,
	entwurfsHinweise,
	entwurfTextSetzen,
	entwurfVerwerfen,
	fruehesterStart,
	geschwisterLoesen,
	geschwisterVerbinden,
	geschwisterVon,
	merkmalSetzen,
	miniInTeamVerschieben,
	planVeroeffentlichen,
	wocheAnpassen,
	entwurfFerienHinweise,
	istFerienwocheJetzt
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
		g: demo.meldungen,
		a: demo.ausgaben,
		t: demo.minisEntwurfText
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

	it('ein altes Rückgängig nimmt spätere Änderungen nicht still mit', () => {
		const id = demo.minisEntwurf!.wochen[1].id;
		const umkehrAnpassen = wocheAnpassen(id, ['k-theo', 'k-jonas'], false)!;
		const ziel = (teamVon('k-valentin') + 1) % 3;
		miniInTeamVerschieben('k-valentin', ziel);
		const danach = JSON.stringify(demo.minisEntwurf);
		umkehrAnpassen();
		expect(JSON.stringify(demo.minisEntwurf)).toBe(danach);
		expect(teamVon('k-valentin')).toBe(ziel);
		expect(demo.minisEntwurf!.angepasst).toEqual([id]);
	});
});

describe('Hinweise und Änderungen seit dem Vorschlag', () => {
	it('14 fixe Minis in zwei Teams zu 7: kein Hinweis „größer als geplant“', () => {
		merkmalSetzen('k-theo', 'inVorbereitung', true);
		expect(alleMinis().filter((m) => !m.inVorbereitung)).toHaveLength(14);
		entwurfErstellen(ERSTER, 13);
		const e = demo.minisEntwurf!;
		expect(e.teams).toHaveLength(2);
		for (const w of e.wochen) {
			const h = entwurfsHinweise(w);
			expect(h).not.toContain('groesser-als-geplant');
			expect(h).not.toContain('mehr-als-geplant');
		}
	});

	it('mehr als geplant ohne Geschwister: neutraler Hinweis', () => {
		entwurfErstellen(ERSTER, 13);
		const w = demo.minisEntwurf!.wochen[0];
		const minis = alleMinis();
		const ohneGeschwister = minis
			.filter(
				(m) =>
					!m.inVorbereitung &&
					!minis.some((x) => x.id !== m.id && x.familie && x.familie === m.familie)
			)
			.map((m) => m.id)
			.slice(0, 7);
		expect(ohneGeschwister).toHaveLength(7);
		wocheAnpassen(w.id, ohneGeschwister, false);
		expect(entwurfsHinweise(woche(w.id))).toContain('mehr-als-geplant');
	});

	it('ohne Änderung: nichts zu melden', () => {
		entwurfErstellen(ERSTER, 13);
		expect(entwurfAbweichungen()).toEqual({
			ohneTeam: [],
			keinMini: [],
			getrennt: [],
			merkmale: []
		});
	});

	it('neuer fixer Mini ohne Team: Veröffentlichen gesperrt', () => {
		entwurfErstellen(ERSTER, 13);
		const vorlage = demo.kinder.find((k) => k.id === 'k-theo')!;
		const kopie = JSON.parse(JSON.stringify(vorlage)) as Kind;
		demo.kinder.push({ ...kopie, id: 'k-neu', vorname: 'Ilvy', eltern: [] });
		expect(entwurfAbweichungen().ohneTeam).toEqual(['k-neu']);
		expect(planVeroeffentlichen()).toBe(false);
		expect(demo.minisEntwurf).not.toBeNull();
	});

	it('kein Mini mehr: Veröffentlichen gesperrt', () => {
		entwurfErstellen(ERSTER, 13);
		const theo = demo.kinder.find((k) => k.id === 'k-theo')!;
		theo.gruppen = theo.gruppen.filter((g) => g !== 'minis');
		expect(entwurfAbweichungen().keinMini).toEqual(['k-theo']);
		expect(planVeroeffentlichen()).toBe(false);
	});

	it('getrennte Geschwister und geänderte Merkmale: nur gemeldet', () => {
		entwurfErstellen(ERSTER, 13);
		const anderer = demo.minisEntwurf!.teams[(teamVon('k-elias') + 1) % 3][0];
		expect(geschwisterVerbinden('k-elias', anderer)).not.toBeNull();
		merkmalSetzen('k-theo', 'obermini', true);
		const a = entwurfAbweichungen();
		expect(a.getrennt).toHaveLength(1);
		expect(a.getrennt[0]).toEqual(expect.arrayContaining(['k-elias', anderer]));
		expect(a.merkmale).toEqual(['k-theo']);
		expect(planVeroeffentlichen()).toBe(true);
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

	it('angepasste Woche mit Theo, danach sein Zeitraum: Ersatz-Meldung beim Veröffentlichen', () => {
		entwurfErstellen(ERSTER, 13);
		const w = demo.minisEntwurf!.wochen.find(
			(x) => !x.alle && gottesdiensteDerWoche(alleGottesdienste(), x.beginn).length > 0
		)!;
		const andere = alleMinis()
			.map((m) => m.id)
			.filter((id) => id !== 'k-theo')
			.slice(0, 4);
		wocheAnpassen(w.id, ['k-theo', ...andere], false);
		zeitraumEintragen('k-theo', w.beginn, wochenEnde(w.beginn));
		// Ein zweiter, überlappender Zeitraum macht keine doppelte Meldung.
		zeitraumEintragen('k-theo', w.beginn, w.beginn);
		expect(planVeroeffentlichen()).toBe(true);
		expect(demo.dienstwochen.find((x) => x.id === w.id)!.minis).toContain('k-theo');
		const meldungen = demo.vertretungen.filter(
			(v) => v.dienstwocheId === w.id && v.von === 'k-theo'
		);
		const anzahl = gottesdiensteDerWoche(alleGottesdienste(), w.beginn).length;
		expect(meldungen).toHaveLength(anzahl);
		expect(meldungen.every((v) => v.automatisch && !v.bestaetigt)).toBe(true);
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
		// P9f2b: Die Gewandgröße bleibt stehen.
		expect(demo.minisMerkmale['k-elias']).toEqual({ gewand: '140' });
	});

	it('P9f2b: Obermini aus lässt die Gewandgröße stehen, Umkehr stellt beides her', () => {
		const umkehr = merkmalSetzen('k-elias', 'obermini', false);
		expect(umkehr).not.toBeNull();
		expect(demo.minisMerkmale['k-elias']).toEqual({ gewand: '140' });
		umkehr!();
		expect(demo.minisMerkmale['k-elias']).toEqual({ obermini: true, gewand: '140' });
	});

	it('ein altes Rückgängig greift nicht mehr nach einer späteren Änderung', () => {
		const umkehr = merkmalSetzen('k-theo', 'obermini', true)!;
		merkmalSetzen('k-marie', 'obermini', true);
		const danach = JSON.stringify(demo.minisMerkmale);
		umkehr();
		expect(JSON.stringify(demo.minisMerkmale)).toBe(danach);
	});

	it('P9f2b §4.1: hält die Änderung mit Datum fest, die Umkehr nimmt genau diesen Eintrag weg', () => {
		demo.minisMerkmalVerlauf.push({
			miniId: 'k-theo',
			am: '2020-01-01T10:00',
			art: 'obermini',
			wert: true
		});
		const umkehr = merkmalSetzen('k-theo', 'obermini', true)!;
		expect(demo.minisMerkmalVerlauf.at(-1)).toMatchObject({
			id: expect.stringMatching(/^mv-/),
			miniId: 'k-theo',
			am: jetztLokal(),
			art: 'obermini',
			wert: true
		});
		expect(demo.minisMerkmalVerlauf).toHaveLength(2);
		umkehr();
		expect(demo.minisMerkmalVerlauf).toEqual([
			{ miniId: 'k-theo', am: '2020-01-01T10:00', art: 'obermini', wert: true }
		]);
		// Abgelehnt: kein Eintrag.
		expect(merkmalSetzen('k-elias', 'inVorbereitung', true)).toBeNull();
		expect(demo.minisMerkmalVerlauf).toHaveLength(1);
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
			expect(entwurfTextSetzen({ titel: 'Anders' })).toBe(false);
			expect(stand()).toBe(vorher);
		});
});

describe('Ausgaben (P9c)', () => {
	const C = () => demo.ausgaben.find((a) => a.beginn === PLAN_AB)!;

	it('Startdaten: drei Ausgaben, überlappen nicht, jede Woche in genau einer', () => {
		expect(startAusgaben).toHaveLength(3);
		expect(startAusgaben.map((a) => [a.beginn, a.ende])).toEqual([
			['2026-04-05', '2026-07-04'],
			['2026-07-05', '2026-10-10'],
			['2026-10-11', '2027-01-09']
		]);
		for (let i = 1; i < startAusgaben.length; i++)
			expect(startAusgaben[i].beginn > startAusgaben[i - 1].ende).toBe(true);
		expect(new Set(startAusgaben.map((a) => a.id)).size).toBe(3);
		for (const w of startDienstwochen)
			expect(startAusgaben.filter((a) => a.beginn <= w.beginn && w.beginn <= a.ende)).toHaveLength(
				1
			);
		expect(startAusgaben.map((a) => wochenDerAusgabe(a, startDienstwochen).length)).toEqual([
			13, 14, 13
		]);
		expect(new Set(startDienstwochen.map((w) => w.id)).size).toBe(startDienstwochen.length);
		expect(startDienstwochen.every((w) => w.veroeffentlicht)).toBe(true);
		// Nach Beginn geordnet.
		expect(startDienstwochen.map((w) => w.beginn)).toEqual(
			[...startDienstwochen.map((w) => w.beginn)].sort()
		);
	});

	it('Startdaten: Titel aus dem Kirchenjahr, Gruß nur bei der aktuellen', () => {
		const titel = startAusgaben.map((a) =>
			ausgabeTitel(wochenDerAusgabe(a, startDienstwochen).map((w) => w.beginn))
		);
		expect(titel).toEqual(['Osterzeit', 'Zeit im Jahreskreis', 'Advent & Weihnachten']);
		expect(startAusgaben.every((a) => a.titel === undefined)).toBe(true);
		expect(startAusgaben.map((a) => a.gruss)).toEqual([
			undefined,
			undefined,
			'Probe für die Christmette: Sa., 19. Dez., 10 Uhr'
		]);
		expect(demo.ausgaben).toEqual(startAusgaben);
	});

	it('Veröffentlichen legt die Ausgabe an: automatischer Titel wird nicht gespeichert', () => {
		entwurfErstellen(ERSTER, 13);
		expect(planVeroeffentlichen({ titel: ' Fastenzeit & Ostern ', gruss: '  ' })).toBe(true);
		const neu = demo.ausgaben.at(-1)!;
		expect(neu).toEqual({ id: neu.id, beginn: ERSTER, ende: '2027-04-10' });
		expect(demo.ausgaben).toHaveLength(4);
	});

	it('Veröffentlichen ohne Beschriftung: Ausgabe ohne Titel und Gruß', () => {
		entwurfErstellen(ERSTER, 6);
		expect(planVeroeffentlichen()).toBe(true);
		expect(demo.ausgaben.at(-1)).toMatchObject({ beginn: ERSTER, ende: '2027-02-20' });
		expect(demo.ausgaben.at(-1)).not.toHaveProperty('titel');
		expect(demo.ausgaben.at(-1)).not.toHaveProperty('gruss');
	});

	it('Veröffentlichen mit eigenem Titel und Gruß (getrimmt)', () => {
		entwurfErstellen(ERSTER, 13);
		expect(planVeroeffentlichen({ titel: '  Minis im Frühling ', gruss: ' Danke! ' })).toBe(true);
		expect(demo.ausgaben.at(-1)).toMatchObject({ titel: 'Minis im Frühling', gruss: 'Danke!' });
	});

	it('Gruß zu lang: Veröffentlichen lehnt ab, nichts ändert sich', () => {
		entwurfErstellen(ERSTER, 13);
		const vorher = stand();
		expect(planVeroeffentlichen({ gruss: 'x'.repeat(GRUSS_MAX + 1) })).toBe(false);
		expect(stand()).toBe(vorher);
		expect(planVeroeffentlichen({ gruss: 'x'.repeat(GRUSS_MAX) })).toBe(true);
	});

	it('beschriften: Titel und Gruß setzen, Umkehr stellt den alten Stand her', () => {
		const vorher = JSON.parse(JSON.stringify(C()));
		const umkehr = ausgabeBeschriften(C().id, { titel: ' Minis im Advent ', gruss: 'Hallo' })!;
		expect(umkehr).not.toBeNull();
		expect(C()).toMatchObject({ titel: 'Minis im Advent', gruss: 'Hallo' });
		umkehr();
		expect(C()).toEqual(vorher);
	});

	it('beschriften: leerer oder automatischer Titel entfernt den eigenen, leerer Gruß auch', () => {
		ausgabeBeschriften(C().id, { titel: 'Minis im Advent', gruss: 'Hallo' });
		ausgabeBeschriften(C().id, { titel: 'Advent & Weihnachten', gruss: ' ' });
		expect(C()).not.toHaveProperty('titel');
		expect(C()).not.toHaveProperty('gruss');
		ausgabeBeschriften(C().id, { titel: 'Eigener' });
		ausgabeBeschriften(C().id, { titel: '' });
		expect(C()).not.toHaveProperty('titel');
	});

	it('beschriften: zu langer Gruß, unbekannte ID oder keine Änderung: nichts', () => {
		const vorher = stand();
		expect(ausgabeBeschriften(C().id, { gruss: 'x'.repeat(GRUSS_MAX + 1) })).toBeNull();
		expect(ausgabeBeschriften('gibts-nicht', { titel: 'X' })).toBeNull();
		expect(ausgabeBeschriften(C().id, { gruss: ` ${C().gruss} ` })).toBeNull();
		expect(stand()).toBe(vorher);
	});

	it('beschriften: ein altes Rückgängig greift nach einer späteren Änderung nicht mehr', () => {
		const umkehr = ausgabeBeschriften(C().id, { titel: 'Erster' })!;
		ausgabeBeschriften(C().id, { titel: 'Zweiter' });
		umkehr();
		expect(C().titel).toBe('Zweiter');
	});

	for (const [wer, als] of [
		['Familie Berger', alsBerger],
		['Katrin (GL ohne Minis-Rolle)', () => alsLeitung('p-katrin')]
	] as [string, () => void][])
		it(`${wer}: weder beschriften noch mit Titel veröffentlichen`, () => {
			entwurfErstellen(ERSTER, 13);
			als();
			const vorher = stand();
			expect(ausgabeBeschriften(C().id, { titel: 'Anders', gruss: 'Hallo' })).toBeNull();
			expect(planVeroeffentlichen({ titel: 'Anders' })).toBe(false);
			expect(entwurfTextSetzen({ titel: 'Anders', gruss: 'Hallo' })).toBe(false);
			expect(stand()).toBe(vorher);
		});

	it('Entwurfs-Text: gemerkt bis zum Veröffentlichen, zu langer Gruß nicht', () => {
		expect(entwurfTextSetzen({ titel: 'X' })).toBe(false); // ohne Entwurf
		entwurfErstellen(ERSTER, 13);
		expect(entwurfTextSetzen({ titel: 'Frühling', gruss: 'x'.repeat(GRUSS_MAX + 1) })).toBe(false);
		expect(entwurfTextSetzen({ titel: 'Frühling', gruss: 'Hallo' })).toBe(true);
		expect(demo.minisEntwurfText).toEqual({ titel: 'Frühling', gruss: 'Hallo' });
		// Tippen blockiert ein Rückgängig am Entwurf nicht.
		const id = demo.minisEntwurf!.wochen[1].id;
		const vorher = JSON.stringify(demo.minisEntwurf);
		const umkehr = wocheAnpassen(id, ['k-theo'], false)!;
		entwurfTextSetzen({ titel: 'Sommer' });
		umkehr();
		expect(JSON.stringify(demo.minisEntwurf)).toBe(vorher);
		expect(planVeroeffentlichen(demo.minisEntwurfText)).toBe(true);
		expect(demo.ausgaben.at(-1)!.titel).toBe('Sommer');
		expect(demo.minisEntwurfText).toEqual({});
	});

	it('Entwurfs-Text: Verwerfen leert ihn, die Umkehr holt ihn mit dem Entwurf zurück', () => {
		entwurfErstellen(ERSTER, 13);
		entwurfTextSetzen({ titel: 'Minis im Frühling', gruss: 'Hallo' });
		const umkehr = entwurfVerwerfen()!;
		expect(demo.minisEntwurfText).toEqual({});
		umkehr();
		expect(demo.minisEntwurf).not.toBeNull();
		expect(demo.minisEntwurfText).toEqual({ titel: 'Minis im Frühling', gruss: 'Hallo' });
		// Ein neuer Vorschlag nach dem Verwerfen startet ohne alten Text.
		entwurfVerwerfen();
		entwurfErstellen(ERSTER, 13);
		expect(demo.minisEntwurfText).toEqual({});
	});

	it(`Titel höchstens ${TITEL_MAX} Zeichen, auch ohne Eingabefeld`, () => {
		const lang = 'x'.repeat(TITEL_MAX + 1);
		expect(ausgabeBeschriften(C().id, { titel: lang })).toBeNull();
		entwurfErstellen(ERSTER, 13);
		expect(entwurfTextSetzen({ titel: lang })).toBe(false);
		expect(planVeroeffentlichen({ titel: lang })).toBe(false);
		expect(ausgabeBeschriften(C().id, { titel: 'x'.repeat(TITEL_MAX) })).not.toBeNull();
	});

	it('Zurücksetzen holt die Start-Ausgaben zurück', () => {
		ausgabeBeschriften(C().id, { titel: 'Anders' });
		demoZuruecksetzen();
		expect(demo.ausgaben).toEqual(startAusgaben);
	});
});

describe('P9f2b: Ferien im Entwurf', () => {
	it('ohne Entwurf und ohne Ferien: keine Hinweise', () => {
		alsLeitung();
		expect(entwurfFerienHinweise()).toEqual([]);
		demo.minisFerien = [];
		entwurfErstellen(fruehesterStart(), 6);
		expect(entwurfFerienHinweise()).toEqual([]);
		expect(demo.minisEntwurf!.wochen.some((w) => istFerienwocheJetzt(w.beginn))).toBe(false);
	});
	it('drei Ferienwochen hintereinander bei drei Teams: je eine, kein Hinweis', () => {
		alsLeitung();
		const start = fruehesterStart();
		demo.minisFerien = [
			{ id: 't', name: 'Testferien', von: tagPlus(start, 7), bis: tagPlus(start, 27) }
		];
		entwurfErstellen(start, 6);
		const e = demo.minisEntwurf!;
		expect(e.teams).toHaveLength(3);
		expect(e.wochen.filter((w) => istFerienwocheJetzt(w.beginn))).toHaveLength(3);
		expect(entwurfFerienHinweise()).toEqual([]);
	});
	it('Ferien auf Woche 2 und 5 bei drei Teams: dasselbe Team, Hinweis „2 von 2“', () => {
		alsLeitung();
		const start = fruehesterStart();
		demo.minisFerien = [1, 4].map((n) => ({
			id: `t${n}`,
			name: 'Testferien',
			von: tagPlus(start, 7 * n),
			bis: tagPlus(start, 7 * n + 6)
		}));
		entwurfErstellen(start, 6);
		expect(demo.minisEntwurf!.teams).toHaveLength(3);
		expect(entwurfFerienHinweise()).toEqual([{ team: 1, ferien: 2, von: 2 }]);
	});
});
