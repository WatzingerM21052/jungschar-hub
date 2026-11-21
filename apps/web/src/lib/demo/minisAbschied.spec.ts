import { beforeEach, describe, expect, it } from 'vitest';
import { tagPlus, wochenBeginn, wochenEnde, type Dienstwoche } from '../minis/dienstwochen';
import {
	abschiedBestaetigen,
	abschiedDochNicht,
	abschiedFolgenJetzt,
	abschiedMelden,
	abschiedNachfragen,
	abschiedZurueckziehen,
	dankesblattDaten,
	darfAbschiedMelden,
	darfAbschiedZurueckziehen,
	ehemalige,
	hoertAuf,
	istEhemalig,
	kommtZurueck,
	meinAbschied,
	offeneAbschiede,
	verabschieden
} from './minisAbschied.svelte';
import {
	alleGottesdienste,
	alleMinis,
	istMeinKind,
	istMeinMini,
	jetztLokal,
	planZeitraeume
} from './minisAktionen.svelte';
import { extraBestaetigen, extraEintragen, extraMelden } from './minisExtras.svelte';
import { demo, demoZuruecksetzen, kennungenFuerKind } from './zustand.svelte';

/*
 * Rework P9f2b §3: Abschied eines Minis. Elias (eigenes Konto, Obermini)
 * meldet, die Leitung (Markus) entscheidet. Die Woche `w` liegt nach heute
 * und hat Elias eingeteilt; gibt es sie in den Startdaten nicht, legt der
 * Test sie an.
 */
const heute = () => jetztLokal().slice(0, 10);
const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const BESTAETIGT = 'Der Abschied ist bestätigt. Danke fürs Ministrieren!';

const alsElias = () => {
	demo.rolle = 'jugend';
	demo.hauptrolle = 'jugend';
	demo.kontoId = 'k-elias';
};
const alsBerger = () => {
	demo.rolle = 'eltern';
	demo.hauptrolle = 'eltern';
	demo.kontoId = 'k-familie-berger';
};
const alsLeitung = () => {
	demo.rolle = 'leitung';
	demo.hauptrolle = 'leitung';
	demo.ichId = 'p-markus';
};

let w: Dienstwoche;
beforeEach(() => {
	demoZuruecksetzen();
	const da = demo.dienstwochen.find(
		(x) => x.veroeffentlicht && !x.alle && x.beginn > heute() && x.minis.includes('k-elias')
	);
	if (da) w = da;
	else {
		w = {
			id: 'dw-test-elias',
			beginn: tagPlus(wochenBeginn(heute()), 14),
			minis: ['k-elias', 'k-theo'],
			veroeffentlicht: true
		};
		demo.dienstwochen.push(w);
	}
});

describe('P9f2b Abschied – Familie', () => {
	it('melden: Stand offen, Grund nur für die Leitung, Zurückziehen mit Umkehr', () => {
		alsElias();
		expect(darfAbschiedMelden('k-elias')).toBe(true);
		expect(abschiedMelden('k-elias', { ab: tagPlus(heute(), -1) })).toBeNull(); // Vergangenheit
		const u = abschiedMelden('k-elias', { ab: w.beginn, grund: ' Zu viel Schule ' });
		expect(u).not.toBeNull();
		expect(meinAbschied('k-elias')).toMatchObject({ stand: 'offen', ab: w.beginn, von: 'familie' });
		expect(meinAbschied('k-elias')).not.toHaveProperty('grund');
		expect(demo.minisAbschiede[0].grund).toBe('Zu viel Schule');
		expect(darfAbschiedMelden('k-elias')).toBe(false); // schon gemeldet
		expect(darfAbschiedZurueckziehen('k-elias')).toBe(true);
		expect(abschiedMelden('k-hannah', { ab: w.beginn })).toBeNull(); // fremdes Kind
		const z = abschiedZurueckziehen('k-elias');
		expect(demo.minisAbschiede).toEqual([]); // zurückgezogen: keine Geschichte
		z!();
		expect(meinAbschied('k-elias')?.stand).toBe('offen');
		u!();
		expect(demo.minisAbschiede).toEqual([]);
	});

	it('leerer Grund wird nicht gespeichert; die Leitung kann nicht als Familie melden', () => {
		alsElias();
		abschiedMelden('k-elias', { ab: heute(), grund: '   ' });
		expect(demo.minisAbschiede[0]).not.toHaveProperty('grund');
		alsLeitung();
		expect(abschiedMelden('k-elias', { ab: heute() })).toBeNull();
		expect(darfAbschiedZurueckziehen('k-elias')).toBe(false);
	});
});

describe('P9f2b Abschied – Leitung', () => {
	it('offen mit Grund, Folgen, Bestätigen nimmt Elias heraus, Umkehr stellt alles her', () => {
		alsElias();
		abschiedMelden('k-elias', { ab: w.beginn, grund: 'Zu viel Schule' });
		alsLeitung();
		const [a] = offeneAbschiede();
		expect(a).toMatchObject({ miniId: 'k-elias', grund: 'Zu viel Schule', stand: 'offen' });
		const f = abschiedFolgenJetzt('k-elias', w.beginn)!;
		expect(f.wochen).toContain(w.id);
		const vorher = kopie(demo.dienstwochen);
		const u = abschiedBestaetigen(a.id);
		expect(u).not.toBeNull();
		expect(demo.dienstwochen.find((x) => x.id === w.id)!.minis).not.toContain('k-elias');
		expect(demo.minisMerkmale['k-elias'].ausgeschieden).toEqual({
			am: w.beginn,
			gemeldetVon: 'familie'
		});
		expect(demo.minisMerkmale['k-elias'].obermini).toBe(true); // andere Merkmale bleiben
		expect(offeneAbschiede()).toEqual([]);
		expect(planZeitraeume()).toContainEqual(
			expect.objectContaining({ miniId: 'k-elias', von: w.beginn, bis: '9999-12-31' })
		);
		const glocke = demo.meldungen.find((m) => m.id === `minis-abschied:${a.id}:bestaetigt`)!;
		expect(glocke.text).toBe(BESTAETIGT);
		expect(glocke.text).not.toContain('Elias');
		expect(glocke.an).toEqual(kennungenFuerKind('k-elias'));
		u!();
		expect(kopie(demo.dienstwochen)).toEqual(vorher);
		expect(demo.minisMerkmale['k-elias'].ausgeschieden).toBeUndefined();
		expect(offeneAbschiede()).toHaveLength(1);
		expect(offeneAbschiede()[0].entschiedenAm).toBeUndefined();
		expect(demo.meldungen.some((m) => m.id.startsWith(`minis-abschied:${a.id}`))).toBe(false);
	});

	it('Folgen: offene Extra-Meldung fällt weg, bestätigter Extra-Dienst wird abgesprungen, Übernahme wieder offen', () => {
		alsLeitung();
		const tag = tagPlus(w.beginn, 3);
		const offen = extraEintragen({
			art: 'sonstiges',
			titel: 'Ratschen',
			start: `${tag}T17:00`,
			ort: 'Kirche',
			gesucht: 4
		})!;
		const fix = extraEintragen({
			art: 'andacht',
			start: `${tag}T19:00`,
			ort: 'Kapelle',
			gesucht: 2
		})!;
		alsElias();
		expect(extraMelden(offen.id, 'k-elias')).not.toBeNull();
		expect(extraMelden(fix.id, 'k-elias')).not.toBeNull();
		alsLeitung();
		expect(extraBestaetigen(fix.id, 'k-elias')).not.toBeNull();
		const g = alleGottesdienste().find(
			(x) => x.start.slice(0, 10) >= w.beginn && x.start.slice(0, 10) <= wochenEnde(w.beginn)
		)!;
		demo.vertretungen.push({
			id: 'v-test',
			dienstwocheId: w.id,
			gottesdienstId: g.id,
			von: 'k-theo',
			uebernimmt: 'k-elias',
			bestaetigt: false
		});
		// Eine unbestätigte Abmeldung von Elias in seiner Woche fällt weg.
		demo.vertretungen.push({
			id: 'v-elias-ab',
			dienstwocheId: w.id,
			gottesdienstId: g.id,
			von: 'k-elias',
			bestaetigt: false
		});
		const stand = () => kopie({ x: demo.minisExtras, v: demo.vertretungen });
		const vorher = stand();
		const u = verabschieden('k-elias', w.beginn)!;
		const x = (id: string) => demo.minisExtras.find((y) => y.terminId === id)!;
		expect(x(offen.id).meldungen.some((m) => m.miniId === 'k-elias')).toBe(false);
		expect(x(fix.id).meldungen.some((m) => m.miniId === 'k-elias')).toBe(false);
		expect(x(fix.id).abgesprungen).toContain('k-elias');
		const vt = demo.vertretungen.find((y) => y.id === 'v-test')!;
		expect(vt.bestaetigt).toBe(false);
		expect(vt.uebernimmt).toBeUndefined();
		expect(demo.vertretungen.some((y) => y.id === 'v-elias-ab')).toBe(false);
		u();
		const nachher = stand();
		// Die Reihenfolge der Vertretungen darf sich ändern, der Inhalt nicht.
		const sortiert = (s: typeof vorher) => ({
			x: s.x,
			v: [...s.v].sort((a, b) => a.id.localeCompare(b.id))
		});
		expect(sortiert(nachher)).toEqual(sortiert(vorher));
	});

	it('Nachfragen: bleibt in der Liste; „Doch nicht“ schickt der Familie eine Glocke ohne Namen', () => {
		alsElias();
		abschiedMelden('k-elias', { ab: w.beginn });
		alsLeitung();
		const [a] = offeneAbschiede();
		expect(abschiedNachfragen(a.id)).not.toBeNull();
		expect(offeneAbschiede()[0]).toMatchObject({ stand: 'nachfragen' });
		expect(offeneAbschiede()[0].nachgefragtAm).toBeDefined();
		expect(abschiedNachfragen(a.id)).toBeNull(); // schon nachgefragt
		const u = abschiedDochNicht(a.id);
		expect(offeneAbschiede()).toEqual([]);
		const glocke = demo.meldungen.find((m) => m.id === `minis-abschied:${a.id}:dochnicht`)!;
		expect(glocke.text).toBe(
			'Der gemeldete Abschied bei den Minis gilt nicht. Die Minis-Verantwortlichen melden sich bei euch.'
		);
		expect(glocke.text).not.toContain('Elias');
		expect(glocke.an).toEqual(kennungenFuerKind('k-elias'));
		expect(demo.minisAbschiede[0].stand).toBe('doch-nicht'); // bleibt als Geschichte
		alsElias();
		expect(meinAbschied('k-elias')).toBeUndefined(); // „doch nicht“ zeigt nichts mehr
		expect(darfAbschiedMelden('k-elias')).toBe(true);
		alsLeitung();
		u!();
		expect(demo.meldungen.some((m) => m.id === `minis-abschied:${a.id}:dochnicht`)).toBe(false);
		expect(offeneAbschiede()[0].stand).toBe('nachfragen');
	});

	it('Verabschieden durch die Leitung, Ehemalige, Kommt zurück ohne Plan-Einteilung', () => {
		alsLeitung();
		const u = verabschieden('k-elias', heute());
		expect(u).not.toBeNull();
		expect(istEhemalig('k-elias')).toBe(true);
		expect(ehemalige().map((m) => m.id)).toEqual(['k-elias']);
		expect(alleMinis().some((m) => m.id === 'k-elias')).toBe(false);
		expect(demo.minisAbschiede[0]).toMatchObject({ von: 'leitung', stand: 'bestaetigt' });
		const id = demo.minisAbschiede[0].id;
		const glocke = demo.meldungen.find((m) => m.id === `minis-abschied:${id}:bestaetigt`)!;
		expect(glocke.text).toBe(BESTAETIGT);
		expect(glocke.an).toEqual(kennungenFuerKind('k-elias'));
		expect(verabschieden('k-elias', heute())).toBeNull(); // schon verabschiedet
		const zurueck = kommtZurueck('k-elias');
		expect(istEhemalig('k-elias')).toBe(false);
		expect(demo.minisAbschiede[0].zurueckAm).toBeDefined(); // bleibt als Geschichte
		expect(demo.dienstwochen.find((x) => x.id === w.id)!.minis).not.toContain('k-elias');
		zurueck!();
		expect(istEhemalig('k-elias')).toBe(true);
		expect(demo.minisAbschiede[0].zurueckAm).toBeUndefined();
		u!();
		expect(istEhemalig('k-elias')).toBe(false);
		expect(demo.minisAbschiede).toEqual([]);
		expect(demo.meldungen.some((m) => m.id === `minis-abschied:${id}:bestaetigt`)).toBe(false);
		alsElias();
		expect(verabschieden('k-elias', heute())).toBeNull();
		expect(kommtZurueck('k-elias')).toBeNull();
	});

	it('Verabschieden nicht, solange die Familie schon gemeldet hat', () => {
		alsElias();
		abschiedMelden('k-elias', { ab: w.beginn });
		alsLeitung();
		expect(verabschieden('k-elias', w.beginn)).toBeNull();
	});

	it('Bestätigt mit `ab` in 2 Wochen: noch aktiv, „hört auf“, kommt zurück ohne Sperre', () => {
		const ab = tagPlus(heute(), 14);
		alsElias();
		abschiedMelden('k-elias', { ab });
		alsLeitung();
		abschiedBestaetigen(offeneAbschiede()[0].id);
		expect(alleMinis().some((m) => m.id === 'k-elias')).toBe(true);
		expect(istEhemalig('k-elias')).toBe(false);
		expect(hoertAuf('k-elias')).toBe(ab);
		expect(verabschieden('k-elias', heute())).toBeNull(); // kein zweiter Abschied
		expect(kommtZurueck('k-elias')).not.toBeNull();
		expect(hoertAuf('k-elias')).toBeUndefined();
		expect(planZeitraeume().some((z) => z.miniId === 'k-elias' && z.bis === '9999-12-31')).toBe(
			false
		);
		alsElias();
		expect(istMeinMini('k-elias')).toBe(true);
	});

	it('Abschied, dessen Tag beim Bestätigen schon vorbei ist: Folgen erst ab heute', () => {
		alsElias();
		abschiedMelden('k-elias', { ab: heute() });
		// Das Nachfragen dauerte: Der gemeldete Tag liegt inzwischen eine Woche zurück.
		const frueher = tagPlus(heute(), -7);
		demo.minisAbschiede[0].ab = frueher;
		demo.dienstwochen.push({
			id: 'dw-vorbei',
			beginn: tagPlus(heute(), -3),
			minis: ['k-elias'],
			veroeffentlicht: true
		});
		alsLeitung();
		expect(abschiedBestaetigen(demo.minisAbschiede[0].id)).not.toBeNull();
		expect(demo.minisMerkmale['k-elias'].ausgeschieden?.am).toBe(heute());
		expect(demo.dienstwochen.find((x) => x.id === 'dw-vorbei')!.minis).toContain('k-elias');
		expect(demo.dienstwochen.find((x) => x.id === w.id)!.minis).not.toContain('k-elias');
	});

	it('Familie eines Ehemaligen: sieht Status und Dankesblatt, kann nichts mehr melden', () => {
		alsLeitung();
		verabschieden('k-elias', heute());
		alsElias();
		expect(istMeinKind('k-elias')).toBe(true);
		expect(meinAbschied('k-elias')).toMatchObject({ stand: 'bestaetigt' });
		expect(darfAbschiedMelden('k-elias')).toBe(false);
		const d = dankesblattDaten('k-elias')!;
		expect(d).toMatchObject({ name: 'Elias' });
		expect(d.dienste).toBeGreaterThan(0); // Elias war schon im Start-Plan dran
		expect(d.zeitraum).toMatch(/^\w+ \d{4}( – \w+ \d{4})?$/);
		alsBerger();
		expect(dankesblattDaten('k-elias')).toBeNull(); // fremdes Kind
		alsLeitung();
		expect(dankesblattDaten('k-elias')).not.toBeNull();
	});

	it('ohne bestätigten Abschied kein Dankesblatt, auch nach „Kommt zurück“ nicht', () => {
		alsLeitung();
		expect(dankesblattDaten('k-elias')).toBeNull();
		verabschieden('k-elias', heute());
		kommtZurueck('k-elias');
		expect(dankesblattDaten('k-elias')).toBeNull();
	});

	it('nur die Leitung entscheidet', () => {
		alsElias();
		abschiedMelden('k-elias', { ab: w.beginn });
		const id = demo.minisAbschiede[0].id;
		expect(offeneAbschiede()).toEqual([]);
		expect(abschiedFolgenJetzt('k-elias', w.beginn)).toBeNull();
		expect(abschiedBestaetigen(id)).toBeNull();
		expect(abschiedNachfragen(id)).toBeNull();
		expect(abschiedDochNicht(id)).toBeNull();
		expect(ehemalige()).toEqual([]);
	});
});
