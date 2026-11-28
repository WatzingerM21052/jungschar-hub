import { beforeEach, describe, expect, it } from 'vitest';
import { tagPlus } from '../minis/dienstwochen';
import { fristVorschlag, ooeFerien, tagPunkt } from '../minis/ferien';
import { alleMinis, jetztLokal } from './minisAktionen.svelte';
import {
	abfrageBeenden,
	abfrageErinnern,
	abfrageStandJetzt,
	abfrageStarten,
	abfrageWochenImPlan,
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

// Die hinterlegten Ferien am Demo-Stichtag (voriges bis nächstes Schuljahr).
const OOE_FERIEN = ooeFerien(jetztLokal().slice(0, 10));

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
const alsKofler = () => {
	demo.rolle = 'eltern';
	demo.hauptrolle = 'eltern';
	demo.kontoId = 'k-familie-kofler';
};
const alsSophie = () => {
	demo.rolle = 'jugend';
	demo.hauptrolle = 'jugend';
	demo.kontoId = 'k-sophie';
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
		expect(meine.kinder).toEqual([
			{ miniId: 'k-elias', wochen: [], sonntage: [], geantwortet: false }
		]);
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
		expect(meineFerienAbfrage()!.beantwortet).toBe(false);
		expect(nirgendsWeg()).not.toBeNull();
		expect(meineFerienAbfrage()!.nirgends).toBe(true);
		expect(meineFerienAbfrage()!.beantwortet).toBe(true);
		// Review W2: je Kind eine leere Antwort.
		expect(offeneAbfrage()!.antworten.filter((x) => kinder.includes(x.miniId))).toEqual(
			kinder.map((miniId) => expect.objectContaining({ miniId, wochen: [] }))
		);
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

	it('Review W2: Bei zwei Kindern antwortet eines, die Familie bleibt offen und wird erinnert', () => {
		const { b } = abfrageMitTestferien();
		alsKofler();
		expect(meineFerienAbfrage()!.kinder.map((k) => k.miniId)).toEqual([
			'k-valentin',
			'k-magdalena'
		]);
		ferienAntworten('k-valentin', [b]);
		expect(meineFerienAbfrage()!.beantwortet).toBe(false);
		alsLeitung();
		const offen = abfrageStandJetzt()!.offen.find((f) => f.namen.includes('Magdalena'));
		expect(offen?.namen).toEqual(['Valentin', 'Magdalena']);
		abfrageErinnern();
		const erinnerung = demo.meldungen.find((m) => m.id.includes(':erinnerung:'))!;
		expect(erinnerung.an).toContain('k-familie-kofler');
		alsKofler();
		ferienAntworten('k-magdalena', []);
		expect(meineFerienAbfrage()!.beantwortet).toBe(true);
		alsLeitung();
		expect(abfrageStandJetzt()!.offen.some((f) => f.namen.includes('Magdalena'))).toBe(false);
	});

	it('Review W2: „Ich bin nirgends weg“ einer Jugendlichen gilt nur für sie', () => {
		abfrageMitTestferien();
		alsSophie();
		expect(nirgendsWeg()).not.toBeNull();
		expect(offeneAbfrage()!.antworten.map((x) => x.miniId)).toEqual(['k-sophie']);
	});

	it('„nirgends weg“ nimmt die eigenen Zeiträume weg, eine Antwort danach hebt es auf; Umkehr', () => {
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

	it('Review K3: Zeitraum über „Meine Abwesenheiten“ gelöscht → kein Häkchen mehr', () => {
		const { a, b } = abfrageMitTestferien();
		alsElias();
		ferienAntworten('k-elias', [b]);
		demo.zeitraeume = demo.zeitraeume.filter((z) => z.ausAbfrage !== a.id);
		expect(meineFerienAbfrage()!.kinder[0]).toEqual({
			miniId: 'k-elias',
			wochen: [],
			sonntage: [],
			geantwortet: true
		});
	});

	it('Fix-Runde: Sonntag in den Ferien (Ostersonntag/-montag) wird mitgefragt, nur die Ferientage', () => {
		const { von } = planZeitraum();
		const b = tagPlus(von, 7);
		const ostern = tagPlus(von, 21); // Sonntag
		demo.minisFerien = [
			{ id: 't', name: 'Testferien', von: b, bis: tagPlus(b, 6) },
			{ id: 'o', name: 'Osterferien', von: tagPlus(ostern, -2), bis: tagPlus(ostern, 1) }
		];
		alsLeitung();
		expect(abfrageWochenImPlan().map((w) => w.beginn)).toEqual([b, ostern]);
		abfrageStarten(fristVorschlag(heute(), von)!);
		const a = offeneAbfrage()!;
		expect(a.wochen).toEqual([b, ostern]);
		alsElias();
		expect(meineFerienAbfrage()!.wochen[1]).toMatchObject({ von: ostern, bis: tagPlus(ostern, 1) });
		ferienAntworten('k-elias', [ostern]);
		expect(demo.zeitraeume.filter((z) => z.ausAbfrage === a.id)).toEqual([
			expect.objectContaining({ von: ostern, bis: tagPlus(ostern, 1) })
		]);
		expect(meineFerienAbfrage()!.kinder[0].wochen).toEqual([ostern]);
	});

	it('P9f2c: Mo–Sa-Ferien – Woche nur mit Ferientagen, Sonntag davor/danach als Häkchen', () => {
		const { von } = planZeitraum();
		const b = tagPlus(von, 7);
		demo.minisFerien = [{ id: 't', name: 'Testferien', von: tagPlus(b, 1), bis: tagPlus(b, 6) }];
		// Sonntagsgottesdienste an beiden Sonntagen (der Demo-Kalender endet früher).
		const muster = demo.termine.find((t) => t.gottesdienst)!;
		for (const tag of [b, tagPlus(b, 7)])
			demo.termine.push({
				...muster,
				id: `gd-test-${tag}`,
				start: `${tag}T09:30`,
				ende: undefined
			});
		alsLeitung();
		abfrageStarten(fristVorschlag(heute(), von)!);
		const a = offeneAbfrage()!;
		alsElias();
		const meine = meineFerienAbfrage()!;
		expect(meine.wochen[0]).toMatchObject({ beginn: b, von: tagPlus(b, 1), bis: tagPlus(b, 6) });
		expect(meine.sonntage).toEqual([
			{ ferienId: 't', name: 'Testferien', davor: b, danach: tagPlus(b, 7) }
		]);
		// Nur die Woche: Mo–Sa.
		ferienAntworten('k-elias', [b]);
		expect(demo.zeitraeume.filter((z) => z.ausAbfrage === a.id)).toEqual([
			expect.objectContaining({ von: tagPlus(b, 1), bis: tagPlus(b, 6) })
		]);
		// Mit beiden Sonntagen: die kommen mit in die Abwesenheit.
		const u = ferienAntworten('k-elias', [b], [tagPlus(b, 7), b]);
		expect(u).not.toBeNull();
		const zeiten = demo.zeitraeume
			.filter((z) => z.ausAbfrage === a.id)
			.map((z) => [z.von, z.bis])
			.sort();
		expect(zeiten).toEqual([
			[b, b],
			[tagPlus(b, 1), tagPlus(b, 6)],
			[tagPlus(b, 7), tagPlus(b, 7)]
		]);
		expect(meineFerienAbfrage()!.kinder[0]).toMatchObject({
			wochen: [b],
			sonntage: [b, tagPlus(b, 7)]
		});
		expect(offeneAbfrage()!.antworten.at(-1)).toMatchObject({ sonntage: [b, tagPlus(b, 7)] });
		// Rückgängig stellt die vorige Antwort her (nur die Woche).
		u!();
		expect(meineFerienAbfrage()!.kinder[0]).toMatchObject({ wochen: [b], sonntage: [] });
		// Nur ein Sonntag ohne Woche geht auch; der Sonntag ist keine Woche.
		ferienAntworten('k-elias', [], [b]);
		expect(meineFerienAbfrage()!.kinder[0]).toMatchObject({ wochen: [], sonntage: [b] });
		// Review: Ein Sonntag allein ist auch „weg“, nicht „nirgends weg“.
		expect(meineFerienAbfrage()!.nirgends).toBe(false);
		// Kein erlaubter Sonntag: abgelehnt.
		expect(ferienAntworten('k-elias', [b], [tagPlus(b, 14)])).toBeNull();
		expect(ferienAntworten('k-elias', [b], [tagPlus(b, 3)])).toBeNull();
	});

	it('P9f2c: Reicht der Kalender nicht so weit, zählt der Sonntag als Gottesdienst-Tag', () => {
		const { von } = planZeitraum();
		const b = tagPlus(von, 7);
		demo.minisFerien = [{ id: 't', name: 'Testferien', von: tagPlus(b, 1), bis: tagPlus(b, 6) }];
		alsLeitung();
		abfrageStarten(fristVorschlag(heute(), von)!);
		alsElias();
		expect(meineFerienAbfrage()!.sonntage).toEqual([
			{ ferienId: 't', name: 'Testferien', davor: b, danach: tagPlus(b, 7) }
		]);
	});

	it('Review K7: Die Glocke gilt bis zur Frist', () => {
		const { a, frist } = abfrageMitTestferien();
		expect(demo.meldungen.find((m) => m.id === `minis-ferien:${a.id}`)?.bis).toBe(frist);
	});

	it('Review K4: Rückgängig von „Abfrage beenden“ legt die Glocke zurück', () => {
		const { a } = abfrageMitTestferien();
		const u = abfrageBeenden()!;
		expect(demo.meldungen.some((m) => m.id === `minis-ferien:${a.id}`)).toBe(false);
		u();
		expect(demo.meldungen.some((m) => m.id === `minis-ferien:${a.id}`)).toBe(true);
	});

	it('Review K5: Rückgängig ohne Wirkung sagt, warum', () => {
		const { von } = planZeitraum();
		const b = tagPlus(von, 7);
		demo.minisFerien = [{ id: 't', name: 'Testferien', von: b, bis: tagPlus(b, 6) }];
		alsLeitung();
		const u = abfrageStarten(fristVorschlag(heute(), von)!)!;
		alsElias();
		ferienAntworten('k-elias', [b]);
		expect(u()).toBe('Geht nicht mehr: Es hat schon jemand geantwortet.');
		alsLeitung();
		const aendern = ferienAendern('t', { name: 'Neu', von: b, bis: tagPlus(b, 6) })!;
		ferienAendern('t', { name: 'Noch neuer', von: b, bis: tagPlus(b, 6) });
		expect(aendern()).toBe('Geht nicht mehr: Die Ferien wurden inzwischen geändert.');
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

describe('P9f2b Ferien-Abfrage – Gesamt-Review K5', () => {
	/** Test-Ferien auf der 2. Planwoche; Elias hört (bestätigt) am Tag `ab` auf. */
	function mitAbschied(ab: (beginn: string) => string) {
		const { von } = planZeitraum();
		const b = tagPlus(von, 7);
		demo.minisFerien = [{ id: 't', name: 'Testferien', von: b, bis: tagPlus(b, 6) }];
		demo.minisMerkmale = {
			...demo.minisMerkmale,
			'k-elias': {
				...demo.minisMerkmale['k-elias'],
				ausgeschieden: { am: ab(b), gemeldetVon: 'leitung' }
			}
		};
		alsLeitung();
		expect(abfrageStarten(fristVorschlag(heute(), von)!)).not.toBeNull();
		return offeneAbfrage()!;
	}

	it('Abschied vor Ferienbeginn: keine Glocke, nicht im Stand, keine Karte', () => {
		const a = mitAbschied((b) => tagPlus(b, -1));
		const glocke = demo.meldungen.find((m) => m.id === `minis-ferien:${a.id}`)!;
		expect(glocke.an).not.toContain('k-elias');
		const stand = abfrageStandJetzt()!;
		expect(stand.offen.flatMap((f) => f.namen)).not.toContain('Elias');
		alsElias();
		expect(meineFerienAbfrage()).toBeUndefined();
		expect(darfFerienAntworten('k-elias')).toBe(false);
		expect(darfNirgendsWeg()).toBe(false);
	});

	it('Abschied erst nach Ferienbeginn: Elias wird weiter gefragt', () => {
		const a = mitAbschied((b) => tagPlus(b, 3));
		expect(demo.meldungen.find((m) => m.id === `minis-ferien:${a.id}`)!.an).toContain('k-elias');
		expect(abfrageStandJetzt()!.offen.flatMap((f) => f.namen)).toContain('Elias');
		alsElias();
		expect(meineFerienAbfrage()).toBeDefined();
	});
});
