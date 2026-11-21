import { beforeEach, describe, expect, it } from 'vitest';
import { tagPlus } from '../minis/dienstwochen';
import { fristVorschlag, OOE_FERIEN, tagPunkt } from '../minis/ferien';
import { alleMinis, jetztLokal } from './minisAktionen.svelte';
import {
	abfrageBeenden,
	abfrageErinnern,
	abfrageStandJetzt,
	abfrageStarten,
	darfAbfrageErinnern,
	darfFerienAntworten,
	darfNirgendsWeg,
	ferienAendern,
	ferienAntworten,
	ferienEntfernen,
	ferienErgaenzen,
	ferienJetzt,
	ferienwochenImPlan,
	ferienZuruecksetzen,
	meineFerienAbfrage,
	nirgendsWeg,
	offeneAbfrage,
	planZeitraum
} from './minisFerien.svelte';
import { entwurfErstellen, istFerienwocheJetzt } from './minisPlanAktionen.svelte';
import { demo, demoZuruecksetzen, kennungenFuerKind } from './zustand.svelte';

/* Rework P9f2b (Spez. §2): Ferien pflegen und Ferien-Abfrage in der Testversion. */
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
const heute = () => jetztLokal().slice(0, 10);

/** Test-Ferien auf genau der 2. Planwoche, dann die Abfrage als Leitung starten. */
function abfrageMitTestferien() {
	const { von } = planZeitraum();
	const b = tagPlus(von, 7);
	demo.minisFerien = [{ id: 't', name: 'Testferien', von: b, bis: tagPlus(b, 6) }];
	alsLeitung();
	const frist = fristVorschlag(heute(), von)!;
	expect(abfrageStarten(frist)).not.toBeNull();
	return { a: offeneAbfrage()!, b, frist, von };
}

beforeEach(() => demoZuruecksetzen());

describe('P9f2b Ferien pflegen', () => {
	it('Start: OÖ-Tabelle, keine Abfrage', () => {
		expect(ferienJetzt()).toEqual([...OOE_FERIEN].sort((a, b) => a.von.localeCompare(b.von)));
		expect(demo.minisFerienAbfragen).toEqual([]);
	});

	it('Leitung ergänzt, ändert, entfernt, setzt zurück, alles mit Umkehr', () => {
		alsLeitung();
		const neu = ferienErgaenzen({ name: ' Schulautonom ', von: '2027-05-07', bis: '2027-05-07' });
		expect(neu).not.toBeNull();
		expect(demo.minisFerien.find((f) => f.id === neu!.id)?.name).toBe('Schulautonom');
		expect(
			ferienAendern(neu!.id, { name: 'Autonom', von: '2027-05-08', bis: '2027-05-07' })
		).toBeNull();
		expect(
			ferienAendern('gibtsnicht', { name: 'X', von: '2027-05-07', bis: '2027-05-07' })
		).toBeNull();
		const u = ferienAendern(neu!.id, { name: 'Autonom', von: '2027-05-07', bis: '2027-05-08' });
		expect(demo.minisFerien.find((f) => f.id === neu!.id)?.name).toBe('Autonom');
		u!();
		expect(demo.minisFerien.find((f) => f.id === neu!.id)?.name).toBe('Schulautonom');
		const stelle = demo.minisFerien.findIndex((f) => f.id === neu!.id);
		const weg = ferienEntfernen(neu!.id);
		expect(demo.minisFerien.some((f) => f.id === neu!.id)).toBe(false);
		weg!();
		expect(demo.minisFerien.findIndex((f) => f.id === neu!.id)).toBe(stelle);
		const zurueck = ferienZuruecksetzen();
		expect(demo.minisFerien).toEqual(OOE_FERIEN);
		zurueck!();
		expect(demo.minisFerien.some((f) => f.id === neu!.id)).toBe(true);
		expect(ferienZuruecksetzen()).not.toBeNull();
		expect(ferienZuruecksetzen()).toBeNull(); // schon die hinterlegten Werte
		alsElias();
		expect(ferienErgaenzen({ name: 'X', von: '2027-05-07', bis: '2027-05-07' })).toBeNull();
		expect(ferienEntfernen(OOE_FERIEN[0].id)).toBeNull();
	});

	it('Umkehr von „ändern“ greift nicht, wenn die Ferien seither wieder geändert wurden', () => {
		alsLeitung();
		const id = OOE_FERIEN[0].id;
		const u = ferienAendern(id, { name: 'Eins', von: OOE_FERIEN[0].von, bis: OOE_FERIEN[0].bis });
		ferienAendern(id, { name: 'Zwei', von: OOE_FERIEN[0].von, bis: OOE_FERIEN[0].bis });
		u!();
		expect(demo.minisFerien.find((f) => f.id === id)?.name).toBe('Zwei');
	});
});

describe('P9f2b Ferien-Abfrage', () => {
	it('Leitung startet: Wochen, Frist, Glocke ohne Namen an die Minis-Familien; nur eine offen', () => {
		const { von } = planZeitraum();
		const b = tagPlus(von, 7);
		demo.minisFerien = [{ id: 't', name: 'Testferien', von: b, bis: tagPlus(b, 6) }];
		const frist = fristVorschlag(heute(), von)!;
		alsLeitung();
		expect(ferienwochenImPlan().map((w) => w.beginn)).toEqual([b]);
		const u = abfrageStarten(frist);
		expect(u).not.toBeNull();
		const a = offeneAbfrage()!;
		expect(a.wochen).toEqual([b]);
		expect(a.frist).toBe(frist);
		const glocke = demo.meldungen.find((m) => m.id === `minis-ferien:${a.id}`)!;
		expect(glocke.text).toBe(
			`Bitte bis ${tagPunkt(frist)} sagen, in welchen Ferienwochen ihr weg seid.`
		);
		expect(glocke.pfad).toBe('/minis?bereich=meine#antwort-ferien');
		expect(glocke.an).toEqual(expect.arrayContaining(kennungenFuerKind('k-elias')));
		expect(abfrageStarten(frist)).toBeNull(); // schon eine offen
		u!();
		expect(offeneAbfrage()).toBeUndefined();
		expect(demo.meldungen.some((m) => m.id === `minis-ferien:${a.id}`)).toBe(false);
		alsElias();
		expect(abfrageStarten(frist)).toBeNull();
	});

	it('ohne Ferienwochen im Plan oder mit falscher Frist: keine Abfrage', () => {
		alsLeitung();
		const { von } = planZeitraum();
		demo.minisFerien = [];
		expect(abfrageStarten(tagPlus(heute(), 1))).toBeNull();
		const b = tagPlus(von, 7);
		demo.minisFerien = [{ id: 't', name: 'Testferien', von: b, bis: tagPlus(b, 6) }];
		expect(abfrageStarten(heute())).toBeNull();
		expect(abfrageStarten(von)).toBeNull();
	});

	it('Umkehr des Starts greift nicht mehr, sobald jemand geantwortet hat', () => {
		const { von } = planZeitraum();
		const b = tagPlus(von, 7);
		demo.minisFerien = [{ id: 't', name: 'Testferien', von: b, bis: tagPlus(b, 6) }];
		alsLeitung();
		const u = abfrageStarten(fristVorschlag(heute(), von)!);
		alsElias();
		ferienAntworten('k-elias', [b]);
		u!();
		expect(offeneAbfrage()).toBeDefined();
	});

	it('Familie antwortet je Kind: Zeiträume „kann nicht“ mit Markierung, ändern ersetzt, Umkehr', () => {
		const { a, b } = abfrageMitTestferien();
		alsElias();
		const meine = meineFerienAbfrage()!;
		expect(meine.wochen.map((w) => w.beginn)).toEqual([b]);
		expect(meine.kinder).toEqual([{ miniId: 'k-elias', wochen: [] }]);
		expect(meine.nirgends).toBe(false);
		expect(darfFerienAntworten('k-elias')).toBe(true);
		const u = ferienAntworten('k-elias', [b, b]);
		expect(u).not.toBeNull();
		expect(demo.zeitraeume.filter((z) => z.ausAbfrage === a.id)).toEqual([
			expect.objectContaining({ miniId: 'k-elias', von: b, bis: tagPlus(b, 6) })
		]);
		expect(meineFerienAbfrage()!.kinder[0].wochen).toEqual([b]);
		u!();
		expect(demo.zeitraeume.some((z) => z.ausAbfrage === a.id)).toBe(false);
		expect(offeneAbfrage()!.antworten).toEqual([]);
		expect(ferienAntworten('k-elias', [b])).not.toBeNull();
		expect(ferienAntworten('k-elias', [])).not.toBeNull();
		expect(demo.zeitraeume.some((z) => z.ausAbfrage === a.id)).toBe(false);
		expect(meineFerienAbfrage()!.kinder[0].wochen).toEqual([]);
		// Eine leere Antwort zählt trotzdem als Antwort.
		expect(offeneAbfrage()!.antworten).toHaveLength(1);
		expect(ferienAntworten('k-elias', ['2099-01-04'])).toBeNull(); // keine Woche der Abfrage
		expect(ferienAntworten('k-hannah', [b])).toBeNull(); // fremdes Kind
		expect(darfFerienAntworten('k-hannah')).toBe(false);
	});

	it('andere Zeiträume des Kindes bleiben beim Ändern stehen', () => {
		const { a, b } = abfrageMitTestferien();
		alsElias();
		const vorher = demo.zeitraeume.filter((z) => !z.ausAbfrage).length;
		ferienAntworten('k-elias', [b]);
		ferienAntworten('k-elias', []);
		expect(demo.zeitraeume.filter((z) => !z.ausAbfrage)).toHaveLength(vorher);
		expect(demo.zeitraeume.some((z) => z.ausAbfrage === a.id)).toBe(false);
	});

	it('„Wir sind nirgends weg“ und Stand für die Leitung, Erinnern einmal am Tag', () => {
		const { a, b } = abfrageMitTestferien();
		alsElias();
		ferienAntworten('k-elias', [b]);
		alsBerger();
		expect(darfNirgendsWeg()).toBe(true);
		const kinder = meineFerienAbfrage()!.kinder.map((k) => k.miniId);
		expect(kinder.length).toBeGreaterThan(0);
		expect(nirgendsWeg()).not.toBeNull();
		expect(meineFerienAbfrage()!.nirgends).toBe(true);
		alsLeitung();
		const stand = abfrageStandJetzt()!;
		expect(stand.geantwortet).toBe(2);
		expect(stand.offen.some((f) => f.namen.includes('Elias'))).toBe(false);
		expect(stand.offen.some((f) => f.familie === 'k-familie-berger')).toBe(false);
		expect(stand.gesamt).toBe(new Set(alleMinis().map((m) => m.familie ?? m.id)).size);
		expect(stand.offen).toHaveLength(stand.gesamt - 2);
		expect(darfAbfrageErinnern()).toBe(true);
		expect(abfrageErinnern()).toBe(true);
		expect(abfrageErinnern()).toBe(false);
		expect(darfAbfrageErinnern()).toBe(false);
		const erinnerung = demo.meldungen.find((m) =>
			m.id.startsWith(`minis-ferien:${a.id}:erinnerung:`)
		)!;
		expect(erinnerung.text).toBe(demo.meldungen.find((m) => m.id === `minis-ferien:${a.id}`)!.text);
		// nur an offene Familien, also nicht an Elias und die Bergers
		expect(erinnerung.an).not.toContain('k-elias');
		expect(erinnerung.an).not.toContain('k-familie-berger');
		alsElias();
		expect(abfrageStandJetzt()).toBeUndefined();
		expect(abfrageErinnern()).toBe(false);
	});

	it('„nirgends weg“ nimmt die eigenen Antworten weg, eine Antwort danach hebt es auf', () => {
		const { a, b } = abfrageMitTestferien();
		alsBerger();
		const kind = meineFerienAbfrage()!.kinder[0].miniId;
		ferienAntworten(kind, [b]);
		const u = nirgendsWeg();
		expect(demo.zeitraeume.some((z) => z.ausAbfrage === a.id)).toBe(false);
		u!();
		expect(demo.zeitraeume.filter((z) => z.ausAbfrage === a.id)).toHaveLength(1);
		expect(meineFerienAbfrage()!.nirgends).toBe(false);
		nirgendsWeg();
		ferienAntworten(kind, [b]);
		expect(meineFerienAbfrage()!.nirgends).toBe(false);
	});

	it('nach „beenden“: keine Karte, keine Antwort, Zeiträume bleiben; Umkehr öffnet wieder', () => {
		const { a, b } = abfrageMitTestferien();
		alsElias();
		ferienAntworten('k-elias', [b]);
		alsLeitung();
		const u = abfrageBeenden();
		expect(u).not.toBeNull();
		expect(abfrageBeenden()).toBeNull();
		expect(demo.meldungen.some((m) => m.id.startsWith(`minis-ferien:${a.id}`))).toBe(false);
		alsElias();
		expect(meineFerienAbfrage()).toBeUndefined();
		expect(ferienAntworten('k-elias', [])).toBeNull();
		expect(darfNirgendsWeg()).toBe(false);
		expect(demo.zeitraeume.some((z) => z.ausAbfrage === a.id)).toBe(true);
		u!();
		expect(meineFerienAbfrage()).toBeDefined();
	});

	it('nach der Frist ist die Abfrage zu', () => {
		const { a } = abfrageMitTestferien();
		a.frist = tagPlus(heute(), -1);
		expect(offeneAbfrage()).toBeUndefined();
		alsElias();
		expect(meineFerienAbfrage()).toBeUndefined();
	});

	it('der Vorschlag berücksichtigt die Antwort: Elias fehlt in der Ferienwoche', () => {
		const { b } = abfrageMitTestferien();
		alsElias();
		ferienAntworten('k-elias', [b]);
		alsLeitung();
		entwurfErstellen(planZeitraum().von);
		const w = demo.minisEntwurf!.wochen.find((x) => x.beginn === b)!;
		expect(w.minis).not.toContain('k-elias');
		expect(istFerienwocheJetzt(b)).toBe(true);
		expect(istFerienwocheJetzt(tagPlus(b, 7))).toBe(false);
	});

	it('ohne Entwurf: gewählte Startwoche, nie vor dem frühesten Start', () => {
		const frueh = planZeitraum().von;
		expect(planZeitraum(4, tagPlus(frueh, 14))).toEqual({
			von: tagPlus(frueh, 14),
			bis: tagPlus(frueh, 41)
		});
		expect(planZeitraum(4, tagPlus(frueh, -14)).von).toBe(frueh);
		const b = tagPlus(frueh, 21);
		demo.minisFerien = [{ id: 't', name: 'Testferien', von: b, bis: tagPlus(b, 6) }];
		expect(ferienwochenImPlan(4, tagPlus(frueh, 14)).map((w) => w.beginn)).toEqual([b]);
		alsLeitung();
		const u = abfrageStarten(fristVorschlag(heute(), frueh)!, 4, tagPlus(frueh, 14));
		expect(u).not.toBeNull();
		expect(offeneAbfrage()!.wochen).toEqual([b]);
	});

	it('mit Entwurf gilt sein Zeitraum für die Abfrage', () => {
		alsLeitung();
		const start = tagPlus(planZeitraum().von, 14);
		entwurfErstellen(start, 4);
		expect(planZeitraum()).toEqual({ von: start, bis: tagPlus(start, 27) });
	});
});
