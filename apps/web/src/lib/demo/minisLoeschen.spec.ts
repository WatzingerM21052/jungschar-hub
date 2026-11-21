import { beforeEach, describe, expect, it } from 'vitest';
import { jetztLokal } from './minisAktionen.svelte';
import { gewandSetzen } from './minisGewand.svelte';
import { MINI_GELOESCHT } from './minisLoeschen.svelte';
import { merkmalSetzen } from './minisPlanAktionen.svelte';
import { verlaufJetzt } from './minisVerlauf.svelte';
import {
	kindLoeschen,
	loeschanfrageBestaetigen,
	wiederherstellen
} from './verwaltungAktionen.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

/*
 * Review Block 4 W1: Löschrecht geht vor Archiv. „Kind löschen“ (auch eine
 * bestätigte Löschanfrage, Art. 17) nimmt alle Minis-Daten des Kindes mit;
 * fremde Datensätze, an denen es beteiligt war, bleiben für das andere Kind
 * stimmig, nennen aber keine ID des gelöschten Kindes mehr. Der Papierkorb
 * bringt alles zurück.
 */
const WEG = 'k-elias';
const ANDERES = 'k-theo';

const alsLeitung = () => {
	demo.rolle = 'leitung';
	demo.hauptrolle = 'leitung';
	demo.ichId = 'p-markus';
};
const alsAdmin = () => {
	demo.rolle = 'leitung';
	demo.hauptrolle = 'leitung';
	demo.ichId = 'p-johanna';
};
const minisDaten = () =>
	JSON.stringify({
		dienstwochen: demo.dienstwochen,
		vertretungen: demo.vertretungen,
		anwesenheit: demo.minisAnwesenheit,
		extras: demo.minisExtras,
		proben: demo.minisProbenAntworten,
		zeitraeume: demo.zeitraeume,
		merkmale: demo.minisMerkmale,
		merkmalVerlauf: demo.minisMerkmalVerlauf,
		gewandVerlauf: demo.minisGewandVerlauf,
		gewandMeldungen: demo.minisGewandMeldungen,
		ferien: demo.minisFerienAbfragen,
		abschiede: demo.minisAbschiede,
		zurueck: demo.minisVertretungenZurueck,
		entwurf: demo.minisEntwurf,
		familien: demo.minisFamilien
	});
const verlaufText = (id: string) => {
	alsLeitung();
	const v = verlaufJetzt(id);
	return JSON.stringify(v && { eintraege: v.eintraege, summe: v.summe });
};

/** Elias hat in jeder Minis-Liste etwas, teils gemeinsam mit Theo. */
function eliasUeberall() {
	alsLeitung();
	merkmalSetzen(WEG, 'obermini', false);
	gewandSetzen(WEG, 150);
	const a = demo.minisAnwesenheit.find((x) => x.da.includes(WEG))!;
	const basis = { dienstwocheId: a.dienstwocheId, gottesdienstId: a.gottesdienstId };
	const am = jetztLokal();
	demo.vertretungen.push(
		{ ...basis, id: 'v-w1', von: WEG, uebernimmt: ANDERES, bestaetigt: true },
		{ ...basis, id: 'v-w2', von: ANDERES, uebernimmt: WEG, bestaetigt: true },
		{ ...basis, id: 'v-w3', von: WEG, bestaetigt: false }
	);
	const zurueck = { ...basis, bestaetigt: false, zurueckgenommen: am };
	demo.minisVertretungenZurueck.push(
		{ ...zurueck, id: 'v-z1', von: WEG, uebernimmt: ANDERES, betrifft: 'von' },
		{ ...zurueck, id: 'v-z2', von: ANDERES, uebernimmt: WEG, betrifft: 'uebernimmt' }
	);
	const x = demo.minisExtras[0];
	x.meldungen.push({ miniId: WEG, bestaetigt: true });
	x.abgesprungen = [...(x.abgesprungen ?? []), WEG];
	demo.minisProbenAntworten.push({ terminId: 't-probe', miniId: WEG, kommt: true });
	demo.zeitraeume.push({ id: 'z-w', miniId: WEG, von: '2026-12-01', bis: '2026-12-03' });
	demo.minisGewandMeldungen.push({ id: 'gm-w', miniId: WEG, am });
	demo.minisFerienAbfragen.push({
		id: 'fa-w',
		wochen: [],
		frist: '2026-12-01',
		gestartet: am,
		antworten: [
			{ familie: 'fam-w', miniId: WEG, wochen: [], am },
			{ familie: 'fam-t', miniId: ANDERES, wochen: [], am }
		]
	});
	demo.minisAbschiede.push({
		id: 'ab-w',
		miniId: WEG,
		ab: '2026-12-24',
		grund: 'Schule',
		von: 'familie',
		gemeldetAm: am,
		stand: 'offen'
	});
	demo.minisFamilien = { ...demo.minisFamilien, [WEG]: 'hf-1', [ANDERES]: 'hf-1' };
	demo.minisEntwurf = {
		id: 'e-w',
		ab: '2027-01-03',
		anzahl: 1,
		teams: [[WEG, ANDERES]],
		wochen: [{ id: 'ew-1', beginn: '2027-01-03', minis: [WEG, ANDERES], veroeffentlicht: false }],
		teamJeWoche: { 'ew-1': 0 },
		angepasst: [],
		merkmale: { [WEG]: {}, [ANDERES]: {} }
	};
	expect(minisDaten()).toContain(WEG);
}

beforeEach(() => demoZuruecksetzen());

describe('Kind löschen nimmt alle Minis-Daten mit (Review Block 4 W1)', () => {
	it('kindLoeschen: keine ID des Kindes mehr in den Minis; Theos Verlauf bleibt stimmig', () => {
		eliasUeberall();
		const theoVorher = verlaufJetzt(ANDERES)!.eintraege;
		alsAdmin();
		expect(kindLoeschen(WEG, '2026-11-21')).toBe(true);
		expect(minisDaten()).not.toContain(WEG);
		alsLeitung();
		expect(verlaufJetzt(WEG)).toBeNull();
		const theo = verlaufJetzt(ANDERES)!.eintraege;
		// Theo hatte den Gottesdienst von Elias übernommen: steht weiter da, bestätigt.
		expect(theo.find((e) => e.id === 'vertretung-v-w1')).toMatchObject({
			titel: expect.stringMatching(/^Übernommen: /),
			status: 'bestätigt'
		});
		// Theos eigene Abmeldung, die Elias übernommen hatte: weiter „Ersatz bestätigt“.
		expect(theo.find((e) => e.id === 'vertretung-v-w2')).toMatchObject({
			status: 'Ersatz bestätigt'
		});
		// Theos Angebot für die zurückgenommene Abmeldung: weiter im Verlauf.
		expect(theo.some((e) => e.id.startsWith('vertretung-v-z1-zurueck'))).toBe(true);
		expect(theo.map((e) => e.id).sort()).toEqual(theoVorher.map((e) => e.id).sort());
		// Platzhalter statt der ID.
		expect(demo.vertretungen.find((v) => v.id === 'v-w1')!.von).toBe(MINI_GELOESCHT);
		expect(demo.vertretungen.find((v) => v.id === 'v-w2')!.uebernimmt).toBe(MINI_GELOESCHT);
		// Die offene Abmeldung ohne Ersatz und sein Teil im Archiv sind weg.
		expect(demo.vertretungen.some((v) => v.id === 'v-w3')).toBe(false);
		expect(demo.minisVertretungenZurueck.some((v) => v.id === 'v-z2')).toBe(false);
		// Theo bleibt im Entwurf und in der Ferien-Antwort.
		expect(demo.minisEntwurf!.wochen[0].minis).toEqual([ANDERES]);
		expect(demo.minisEntwurf!.teams[0]).toEqual([ANDERES]);
		expect(demo.minisFerienAbfragen.at(-1)!.antworten.map((a) => a.miniId)).toEqual([ANDERES]);
	});

	it('bestätigte Löschanfrage (Art. 17) nimmt ebenfalls alles mit', () => {
		eliasUeberall();
		demo.loeschanfragen.push({
			id: 'la-w',
			kindId: WEG,
			grund: 'eltern',
			vonId: 'k-familie-x',
			vonName: 'Familie',
			datum: '2026-11-20'
		});
		alsAdmin();
		expect(loeschanfrageBestaetigen('la-w', '2026-11-21')).toBe(true);
		expect(minisDaten()).not.toContain(WEG);
	});

	it('Wiederherstellen aus dem Papierkorb bringt die Minis-Daten zurück', () => {
		eliasUeberall();
		const eliasVorher = verlaufText(WEG);
		const theoVorher = verlaufText(ANDERES);
		const merkmale = JSON.stringify(demo.minisMerkmale[WEG]);
		alsAdmin();
		expect(kindLoeschen(WEG, '2026-11-21')).toBe(true);
		expect(wiederherstellen(demo.papierkorb.at(-1)!.id, '2026-11-22')).toBe(true);
		expect(verlaufText(WEG)).toBe(eliasVorher);
		expect(verlaufText(ANDERES)).toBe(theoVorher);
		expect(JSON.stringify(demo.minisMerkmale[WEG])).toBe(merkmale);
		expect(demo.minisEntwurf!.wochen[0].minis).toEqual([WEG, ANDERES]);
		expect(demo.minisEntwurf!.teams[0]).toEqual([WEG, ANDERES]);
		expect(demo.minisFamilien[WEG]).toBe('hf-1');
		expect(demo.minisAbschiede.find((a) => a.id === 'ab-w')!.grund).toBe('Schule');
		expect(JSON.stringify(demo.vertretungen)).not.toContain(MINI_GELOESCHT);
		expect(JSON.stringify(demo.minisVertretungenZurueck)).not.toContain(MINI_GELOESCHT);
	});
});
