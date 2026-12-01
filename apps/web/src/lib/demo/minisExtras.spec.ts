import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tagPlus } from '../minis/dienstwochen';
import { gesuchtText } from '../minis/extras';
import { eigeneKinder, kinderFuer } from './familie.svelte';
import { alleMinis, jetztLokal } from './minisAktionen.svelte';
import { dienstZaehlungJetzt, einsaetzeJetzt } from './minisAnwesenheit.svelte';
import {
	anhangUrl,
	darfIchMelden,
	extraAblehnen,
	extraAbsagen,
	extraAendern,
	extraBestaetigen,
	extraEintragen,
	extraMelden,
	extraVon,
	extraVorschlaege,
	extrasKommend,
	extraZurueckziehen,
	extraAbsageZuruecknehmen,
	gesuchtFuerMich,
	offeneExtraMeldungen,
	probeAbsagen,
	probeAbsageZuruecknehmen,
	probeAendern,
	probeAnsetzen,
	probeAntwort,
	probeBeantworten,
	probenKommend,
	probenStandFuer,
	bestaetigteExtrasIm,
	zeitraumMitExtras,
	extraPasst,
	extraGehtNicht,
	offeneExtraAbsprunge,
	extraAbsprungQuittieren,
	darfPassen,
	darfZurueckziehen,
	darfBestaetigen,
	darfAblehnen,
	darfAbsprungQuittieren,
	meineVortagTermine
} from './minisExtras.svelte';
import { meineMeldungen } from './meldungenAktionen.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

/*
 * Rework P9f2a (Spez. §1, §3.4): Dienst-Börse und Proben. Startdaten relativ
 * zur Demo-Zeit (siehe `startExtras`/`startProben`), damit die Tests an jedem
 * Stichtag gleich laufen.
 */
const heute = jetztLokal().slice(0, 10);
const am = (tage: number, uhr: string) => `${tagPlus(heute, tage)}T${uhr}`;

/** Die Meldung direkt aus dem Zustand (ohne Rechteprüfung, nur für die Tests). */
const meineMeldung = (terminId: string, miniId: string) =>
	demo.minisExtras.find((x) => x.terminId === terminId)?.meldungen.find((m) => m.miniId === miniId);

const alsElias = () => {
	demo.rolle = 'jugend';
	demo.hauptrolle = 'jugend';
	demo.kontoId = 'k-elias';
};
const alsLeitung = () => {
	demo.rolle = 'leitung';
	demo.hauptrolle = 'leitung';
	demo.ichId = 'p-markus';
};
const alsKatrin = () => {
	demo.rolle = 'leitung';
	demo.hauptrolle = 'leitung';
	demo.ichId = 'p-katrin';
};

beforeEach(() => demoZuruecksetzen());

describe('P9f2a Dienst-Börse', () => {
	it('Startdaten: Begräbnis sucht 2, Hochzeit 1 von 2, Taufe vergangen', () => {
		alsLeitung();
		const kommend = extrasKommend();
		expect(kommend.map((s) => s.termin.id)).toEqual(['x-start-begraebnis', 'x-start-hochzeit']);
		expect(gesuchtText(kommend[0].extra)).toBe('noch 2 von 2 gesucht');
		expect(gesuchtText(kommend[1].extra)).toBe('noch 1 von 2 gesucht');
		expect(extraVon('x-start-taufe')?.extra.gesucht).toBe(2);
		expect(offeneExtraMeldungen()).toEqual([]);
	});

	it('Familie meldet eigenes Kind, Leitung bestätigt, Kalender zeigt es nur dieser Familie', () => {
		alsElias();
		const termin = demo.termine.find((t) => t.id === 'x-start-begraebnis')!;
		expect(kinderFuer(termin, eigeneKinder())).toHaveLength(0);
		expect(extraMelden('x-start-begraebnis', 'k-elias')).not.toBeNull();
		expect(meineMeldung('x-start-begraebnis', 'k-elias')?.bestaetigt).toBe(false);
		// Unbestätigt: noch keine Marke im Kalender.
		expect(kinderFuer(termin, eigeneKinder())).toHaveLength(0);
		alsLeitung();
		expect(offeneExtraMeldungen()).toHaveLength(1);
		expect(offeneExtraMeldungen()[0].miniId).toBe('k-elias');
		expect(extraBestaetigen('x-start-begraebnis', 'k-elias')).not.toBeNull();
		expect(offeneExtraMeldungen()).toHaveLength(0);
		alsElias();
		const kinder = eigeneKinder();
		expect(kinderFuer(termin, kinder)).toHaveLength(1);
		expect(kinderFuer(termin, kinder)[0].id).toBe('k-elias');
		// Familie Berger sieht keine Marke.
		demo.rolle = 'eltern';
		demo.hauptrolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		expect(kinderFuer(termin, eigeneKinder())).toHaveLength(0);
	});

	it('fremdes Kind melden, als Leitung melden, doppelt melden: null', () => {
		alsElias();
		expect(extraMelden('x-start-begraebnis', 'k-hannah')).toBeNull();
		expect(extraMelden('x-start-begraebnis', 'k-elias')).not.toBeNull();
		expect(extraMelden('x-start-begraebnis', 'k-elias')).toBeNull();
		expect(extraMelden('gibt-es-nicht', 'k-elias')).toBeNull();
		// Vergangener Extra-Dienst (Taufe).
		expect(extraMelden('x-start-taufe', 'k-elias')).toBeNull();
		alsLeitung();
		expect(extraMelden('x-start-hochzeit', 'k-elias')).toBeNull();
		// Nur die Leitung bestätigt: Elias selbst nicht.
		alsElias();
		expect(extraBestaetigen('x-start-begraebnis', 'k-elias')).toBeNull();
		expect(extraAblehnen('x-start-begraebnis', 'k-elias')).toBeNull();
		expect(offeneExtraMeldungen()).toEqual([]);
	});

	it('Zurückziehen nur unbestätigt; Umkehr stellt wieder her', () => {
		alsElias();
		extraMelden('x-start-begraebnis', 'k-elias');
		const umkehr = extraZurueckziehen('x-start-begraebnis', 'k-elias')!;
		expect(umkehr).not.toBeNull();
		expect(meineMeldung('x-start-begraebnis', 'k-elias')).toBeUndefined();
		umkehr();
		expect(meineMeldung('x-start-begraebnis', 'k-elias')).toEqual({
			miniId: 'k-elias',
			bestaetigt: false
		});
		alsLeitung();
		extraBestaetigen('x-start-begraebnis', 'k-elias');
		alsElias();
		expect(extraZurueckziehen('x-start-begraebnis', 'k-elias')).toBeNull();
		expect(meineMeldung('x-start-begraebnis', 'k-elias')?.bestaetigt).toBe(true);
		// Leitung lehnt ab, Umkehr bringt die Meldung zurück.
		extraMelden('x-start-hochzeit', 'k-elias');
		alsLeitung();
		expect(offeneExtraMeldungen()).toHaveLength(1);
		const ab = extraAblehnen('x-start-hochzeit', 'k-elias')!;
		expect(offeneExtraMeldungen()).toHaveLength(0);
		ab();
		expect(offeneExtraMeldungen()).toHaveLength(1);
	});

	it('Ablehnen (Nachtrag F5): Meldung bleibt als abgelehnt, kein Melden, kein Zurückziehen', () => {
		alsElias();
		extraMelden('x-start-hochzeit', 'k-elias');
		alsLeitung();
		const ab = extraAblehnen('x-start-hochzeit', 'k-elias')!;
		expect(meineMeldung('x-start-hochzeit', 'k-elias')).toEqual({
			miniId: 'k-elias',
			bestaetigt: false,
			abgelehnt: true
		});
		expect(offeneExtraMeldungen()).toEqual([]);
		// Zweimal ablehnen oder bestätigen geht nicht.
		expect(extraAblehnen('x-start-hochzeit', 'k-elias')).toBeNull();
		expect(extraBestaetigen('x-start-hochzeit', 'k-elias')).toBeNull();
		alsElias();
		expect(darfIchMelden('x-start-hochzeit', 'k-elias')).toBe(false);
		expect(extraMelden('x-start-hochzeit', 'k-elias')).toBeNull();
		expect(extraZurueckziehen('x-start-hochzeit', 'k-elias')).toBeNull();
		// Weiter sichtbar (eigene Meldung).
		expect(gesuchtFuerMich().map((s) => s.termin.id)).toContain('x-start-hochzeit');
		ab();
		expect(meineMeldung('x-start-hochzeit', 'k-elias')).toEqual({
			miniId: 'k-elias',
			bestaetigt: false
		});
		alsLeitung();
		expect(offeneExtraMeldungen()).toHaveLength(1);
	});

	it('Familie zieht zurück nach Ablehnen? Melden-Umkehr lässt die Ablehnung stehen (F5)', () => {
		alsElias();
		const melden = extraMelden('x-start-hochzeit', 'k-elias')!;
		alsLeitung();
		extraAblehnen('x-start-hochzeit', 'k-elias');
		alsElias();
		melden();
		expect(meineMeldung('x-start-hochzeit', 'k-elias')?.abgelehnt).toBe(true);
	});

	it('Besetzt (Nachtrag F5): bleibt für Familien sichtbar, Melden geht nicht', () => {
		alsLeitung();
		demo.minisExtras
			.find((x) => x.terminId === 'x-start-hochzeit')!
			.meldungen.push({ miniId: 'k-theo', bestaetigt: true });
		alsElias();
		expect(gesuchtFuerMich().map((s) => s.termin.id)).toContain('x-start-hochzeit');
		expect(darfIchMelden('x-start-hochzeit', 'k-elias')).toBe(false);
		// Besetzt und abgesagt, ohne eigene Meldung: weg.
		alsLeitung();
		extraAbsagen('x-start-hochzeit');
		alsElias();
		expect(gesuchtFuerMich().map((s) => s.termin.id)).not.toContain('x-start-hochzeit');
	});

	it('Leitung trägt ein mit gleich bestätigten Minis; Familie kann nicht eintragen', () => {
		const eingabe = {
			art: 'andacht' as const,
			start: am(5, '18:00'),
			ort: 'Kapelle',
			gesucht: 2,
			notiz: 'Weihrauch vorbereiten',
			gleichBestaetigt: ['k-hannah', 'k-theo', 'k-marie', 'k-gibtsnicht']
		};
		alsElias();
		expect(extraEintragen(eingabe)).toBeNull();
		alsKatrin();
		expect(extraEintragen(eingabe)).toBeNull();
		alsLeitung();
		expect(extraEintragen({ ...eingabe, gesucht: 0 })).toBeNull();
		expect(extraEintragen({ ...eingabe, gesucht: 9 })).toBeNull();
		expect(extraEintragen({ ...eingabe, start: am(-1, '18:00') })).toBeNull();
		expect(extraEintragen({ ...eingabe, ort: '  ' })).toBeNull();
		expect(extraEintragen({ ...eingabe, notiz: 'x'.repeat(301) })).toBeNull();
		expect(extraEintragen({ ...eingabe, ort: 'x'.repeat(61) })).toBeNull();
		expect(extraEintragen({ ...eingabe, art: 'sonstiges', titel: 'x'.repeat(81) })).toBeNull();
		const { id } = extraEintragen(eingabe)!;
		expect(id).toMatch(/^x/);
		const s = extraVon(id)!;
		expect(s.termin).toMatchObject({
			titel: 'Andacht',
			ort: 'Kapelle',
			gruppe: 'minis',
			extra: true
		});
		// Höchstens `gesucht` Minis, unbekannte fallen weg. Nachtrag F7: eingeteilt,
		// bis die Familie „Passt“ oder „Geht nicht“ sagt.
		expect(s.extra.meldungen).toEqual([
			{ miniId: 'k-hannah', bestaetigt: true, eingeteilt: true },
			{ miniId: 'k-theo', bestaetigt: true, eingeteilt: true }
		]);
		expect(s.extra.notiz).toBe('Weihrauch vorbereiten');
		const frei = extraEintragen({
			...eingabe,
			art: 'sonstiges',
			titel: 'Firmung',
			gleichBestaetigt: []
		})!.id;
		expect(extraVon(frei)?.termin.titel).toBe('Firmung');
	});

	it('Absagen: verschwindet aus gesuchtFuerMich und aus der Zählung', () => {
		alsElias();
		expect(gesuchtFuerMich().map((s) => s.termin.id)).toContain('x-start-begraebnis');
		alsLeitung();
		const umkehr = extraAbsagen('x-start-begraebnis')!;
		expect(umkehr).not.toBeNull();
		expect(extraAbsagen('x-start-begraebnis')).toBeNull();
		expect(demo.abgesagt).toContain('x-start-begraebnis');
		expect(extrasKommend().find((s) => s.termin.id === 'x-start-begraebnis')?.abgesagt).toBe(true);
		expect(offeneExtraMeldungen()).toEqual([]);
		alsElias();
		expect(gesuchtFuerMich().map((s) => s.termin.id)).not.toContain('x-start-begraebnis');
		expect(extraMelden('x-start-begraebnis', 'k-elias')).toBeNull();
		// Abgesagte Taufe zählt nicht.
		alsLeitung();
		const vorher = einsaetzeJetzt().get('k-jonas')?.da ?? 0;
		extraAbsagen('x-start-taufe');
		expect(einsaetzeJetzt().get('k-jonas')?.da ?? 0).toBe(vorher - 1);
		umkehr();
		expect(demo.abgesagt).not.toContain('x-start-begraebnis');
	});

	it('Abgesagt mit eigener Meldung: bleibt für die Familie sichtbar (Gesamt-Review I1)', () => {
		alsElias();
		extraMelden('x-start-begraebnis', 'k-elias');
		alsLeitung();
		extraAbsagen('x-start-begraebnis');
		extraAbsagen('x-start-hochzeit');
		alsElias();
		const sicht = gesuchtFuerMich();
		// Gemeldet: bleibt als abgesagt; nicht gemeldet: weg.
		expect(sicht.find((s) => s.termin.id === 'x-start-begraebnis')?.abgesagt).toBe(true);
		expect(sicht.some((s) => s.termin.id === 'x-start-hochzeit')).toBe(false);
	});

	it('Absage zurücknehmen: nur Leitung, nur abgesagt, Umkehr sagt wieder ab (Gesamt-Review M5)', () => {
		alsLeitung();
		expect(extraAbsageZuruecknehmen('x-start-begraebnis')).toBeNull();
		extraAbsagen('x-start-begraebnis');
		alsElias();
		expect(extraAbsageZuruecknehmen('x-start-begraebnis')).toBeNull();
		alsLeitung();
		const umkehr = extraAbsageZuruecknehmen('x-start-begraebnis')!;
		expect(umkehr).not.toBeNull();
		expect(demo.abgesagt).not.toContain('x-start-begraebnis');
		umkehr();
		expect(demo.abgesagt).toContain('x-start-begraebnis');
		// Proben genauso; ein Extra-Dienst ist keine Probe und umgekehrt.
		expect(probeAbsageZuruecknehmen('x-start-begraebnis')).toBeNull();
		probeAbsagen('p-start-probe');
		expect(extraAbsageZuruecknehmen('p-start-probe')).toBeNull();
		const probe = probeAbsageZuruecknehmen('p-start-probe')!;
		expect(demo.abgesagt).not.toContain('p-start-probe');
		probe();
		expect(demo.abgesagt).toContain('p-start-probe');
	});

	it('Umkehr-Randfälle: Melden-Umkehr lässt Bestätigtes, Ablehnen-Umkehr nur solange möglich (M6)', () => {
		alsElias();
		const melden = extraMelden('x-start-begraebnis', 'k-elias')!;
		alsLeitung();
		extraBestaetigen('x-start-begraebnis', 'k-elias');
		alsElias();
		melden();
		expect(meineMeldung('x-start-begraebnis', 'k-elias')?.bestaetigt).toBe(true);

		// Hochzeit: Elias meldet, Leitung lehnt ab, dann füllt Theo den Dienst.
		extraMelden('x-start-hochzeit', 'k-elias');
		alsLeitung();
		const ab = extraAblehnen('x-start-hochzeit', 'k-elias')!;
		demo.minisExtras
			.find((x) => x.terminId === 'x-start-hochzeit')!
			.meldungen.push({ miniId: 'k-theo', bestaetigt: true });
		ab();
		// Nachtrag F5: die Meldung bleibt, nur eben abgelehnt.
		expect(meineMeldung('x-start-hochzeit', 'k-elias')?.abgelehnt).toBe(true);

		// Abgesagt: ebenfalls nicht zurück.
		demo.minisExtras
			.find((x) => x.terminId === 'x-start-begraebnis')!
			.meldungen.push({ miniId: 'k-sophie', bestaetigt: false });
		alsLeitung();
		const ab2 = extraAblehnen('x-start-begraebnis', 'k-sophie')!;
		extraAbsagen('x-start-begraebnis');
		ab2();
		expect(meineMeldung('x-start-begraebnis', 'k-sophie')?.abgelehnt).toBe(true);

		// Vorbei: auch nicht.
		demo.abgesagt = [];
		demo.minisExtras
			.find((x) => x.terminId === 'x-start-begraebnis')!
			.meldungen.push({ miniId: 'k-marie', bestaetigt: false });
		const ab3 = extraAblehnen('x-start-begraebnis', 'k-marie')!;
		demo.termine.find((t) => t.id === 'x-start-begraebnis')!.start = am(-1, '10:00');
		ab3();
		expect(meineMeldung('x-start-begraebnis', 'k-marie')?.abgelehnt).toBe(true);
	});

	it('Gerechtigkeit: die Taufe zählt für Jonas und Sophie', () => {
		alsLeitung();
		const mit = einsaetzeJetzt();
		demo.minisExtras = [];
		const ohne = einsaetzeJetzt();
		expect(mit.get('k-jonas')?.da).toBe((ohne.get('k-jonas')?.da ?? 0) + 1);
		expect(mit.get('k-sophie')?.da).toBe((ohne.get('k-sophie')?.da ?? 0) + 1);
		// Die kommende Hochzeit (Hannah bestätigt) zählt noch nicht.
		expect(mit.get('k-hannah')?.da ?? 0).toBe(ohne.get('k-hannah')?.da ?? 0);
	});

	it('Notiz nach 3 Tagen nicht mehr lesbar', () => {
		alsLeitung();
		expect(extraVon('x-start-taufe')!.extra.notiz).toBeUndefined();
		expect(extraVon('x-start-taufe')!.extra.meldungen).toHaveLength(2);
		expect(extraVon('x-start-begraebnis')!.extra.notiz).toBe('Bitte 13:45 in der Sakristei.');
	});
});

describe('P9f2a Proben', () => {
	it('eigenes Kind beantwortet, ändern, Umkehr; fremdes null; Leitung sieht Stand', () => {
		alsElias();
		expect(probenKommend().map((p) => p.termin.id)).toEqual(['p-start-probe', 'p-start-stunde']);
		expect(probeAntwort('p-start-probe', 'k-elias')).toBeUndefined();
		const erste = probeBeantworten('p-start-probe', 'k-elias', true)!;
		expect(erste).not.toBeNull();
		expect(probeAntwort('p-start-probe', 'k-elias')).toBe(true);
		const aendern = probeBeantworten('p-start-probe', 'k-elias', false)!;
		expect(probeAntwort('p-start-probe', 'k-elias')).toBe(false);
		aendern();
		expect(probeAntwort('p-start-probe', 'k-elias')).toBe(true);
		erste();
		expect(probeAntwort('p-start-probe', 'k-elias')).toBeUndefined();
		// Fremdes Kind, Fremdantwort nicht lesbar, kein Stand für Familien.
		expect(probeBeantworten('p-start-probe', 'k-hannah', false)).toBeNull();
		expect(probeAntwort('p-start-probe', 'k-hannah')).toBeUndefined();
		expect(probenStandFuer('p-start-probe')).toBeUndefined();
		probeBeantworten('p-start-probe', 'k-elias', true);
		alsLeitung();
		expect(probeBeantworten('p-start-probe', 'k-elias', false)).toBeNull();
		const stand = probenStandFuer('p-start-probe')!;
		expect(stand.kommen).toEqual(expect.arrayContaining(['k-hannah', 'k-jonas', 'k-elias']));
		expect(stand.nicht).toEqual(['k-sophie']);
		expect(stand.offen).not.toContain('k-elias');
		expect(stand.kommen.length + stand.nicht.length + stand.offen.length).toBeGreaterThan(5);
	});

	it('nach Beginn kein Beantworten mehr', () => {
		alsLeitung();
		const probe = { art: 'probe' as const, titel: 'Probe', ort: 'Kirche' };
		const { id } = probeAnsetzen({ ...probe, start: am(1, '10:00') })!;
		expect(id).toMatch(/^p/);
		expect(probeAnsetzen({ ...probe, titel: 'x'.repeat(81), start: am(1, '10:00') })).toBeNull();
		expect(probeAnsetzen({ ...probe, ort: 'x'.repeat(61), start: am(1, '10:00') })).toBeNull();
		expect(probeAnsetzen({ ...probe, start: am(-1, '10:00') })).toBeNull();
		// Beginn in die Vergangenheit schieben (die Leitung kann das nicht, der Test schon).
		demo.termine.find((t) => t.id === id)!.start = am(-1, '00:00');
		alsElias();
		expect(probeBeantworten(id, 'k-elias', true)).toBeNull();
		// Abgesagt: auch nicht.
		alsLeitung();
		expect(probeAbsagen('p-start-stunde')).not.toBeNull();
		alsElias();
		expect(probeBeantworten('p-start-stunde', 'k-elias', true)).toBeNull();
	});
});

describe('P9f2a Umkehr von Ändern und Bestätigen', () => {
	it('extraBestaetigen: Umkehr nimmt die Bestätigung zurück', () => {
		alsElias();
		extraMelden('x-start-begraebnis', 'k-elias');
		alsLeitung();
		const umkehr = extraBestaetigen('x-start-begraebnis', 'k-elias')!;
		expect(meineMeldung('x-start-begraebnis', 'k-elias')?.bestaetigt).toBe(true);
		umkehr();
		expect(meineMeldung('x-start-begraebnis', 'k-elias')?.bestaetigt).toBe(false);
		expect(offeneExtraMeldungen()).toHaveLength(1);
	});

	it('extraAendern: Werte ändern, Umkehr stellt alles wieder her; zu kleines gesucht: null', () => {
		alsLeitung();
		const vorher = {
			termin: { ...extraVon('x-start-hochzeit')!.termin },
			extra: { ...extraVon('x-start-hochzeit')!.extra }
		};
		const eingabe = {
			art: 'sonstiges' as const,
			titel: 'Jubiläum',
			start: am(12, '16:30'),
			ort: 'Pfarrheim',
			gesucht: 4,
			notiz: 'Neue Notiz',
			anhang: undefined
		};
		const umkehr = extraAendern('x-start-hochzeit', eingabe)!;
		expect(umkehr).not.toBeNull();
		const neu = extraVon('x-start-hochzeit')!;
		expect(neu.termin).toMatchObject({
			titel: 'Jubiläum',
			ort: 'Pfarrheim',
			start: am(12, '16:30')
		});
		expect(neu.extra).toMatchObject({ art: 'sonstiges', gesucht: 4, notiz: 'Neue Notiz' });
		expect(neu.extra.meldungen).toHaveLength(2); // Hannah eingeteilt, Moritz abgelehnt
		umkehr();
		const zurueck = extraVon('x-start-hochzeit')!;
		expect(zurueck.termin).toMatchObject(vorher.termin);
		expect(zurueck.extra).toEqual(vorher.extra);
		// Hannah ist bestätigt: weniger als 1 gesuchte Stelle geht nicht.
		expect(extraAendern('x-start-hochzeit', { ...eingabe, gesucht: 0 })).toBeNull();
		alsElias();
		expect(extraAendern('x-start-hochzeit', eingabe)).toBeNull();
	});

	it('probeAendern: Umkehr stellt Termin wieder her', () => {
		alsLeitung();
		const vorher = { ...demo.termine.find((t) => t.id === 'p-start-probe')! };
		const umkehr = probeAendern('p-start-probe', {
			art: 'ministunde',
			titel: 'Neu',
			start: am(20, '09:00'),
			ort: 'Garten'
		})!;
		const t = demo.termine.find((x) => x.id === 'p-start-probe')!;
		expect(t).toMatchObject({
			titel: 'Neu',
			ort: 'Garten',
			probe: 'ministunde',
			start: am(20, '09:00')
		});
		expect(t.ende).toBeUndefined();
		umkehr();
		expect(demo.termine.find((x) => x.id === 'p-start-probe')).toEqual(vorher);
		expect(
			probeAendern('p-start-probe', { art: 'probe', titel: 'X', start: am(-1, '09:00'), ort: 'Y' })
		).toBeNull();
	});
});

describe('P9f2a Anhang-Lebenszyklus', () => {
	let n = 0;
	let erzeugt: string[];
	let widerrufen: string[];
	beforeEach(() => {
		erzeugt = [];
		widerrufen = [];
		vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
			const url = `blob:test-${++n}`;
			erzeugt.push(url);
			return url;
		});
		vi.spyOn(URL, 'revokeObjectURL').mockImplementation((url) => {
			widerrufen.push(url);
		});
	});
	afterEach(() => vi.restoreAllMocks());

	const datei = (name: string) => new File(['x'], name, { type: 'application/pdf' });
	const eingabe = (name: string) => ({
		art: 'begraebnis' as const,
		start: am(4, '10:00'),
		ort: 'Kirche',
		gesucht: 2,
		anhang: { datei: datei(name) }
	});

	it('Eintragen, Ersetzen, Absagen, Umkehr, nach 3 Tagen nicht mehr lesbar', () => {
		alsLeitung();
		const { id } = extraEintragen(eingabe('parte.pdf'))!;
		expect(anhangUrl(id)).toBe(erzeugt[0]);
		expect(extraVon(id)!.extra.anhang?.name).toBe('parte.pdf');

		// Ersetzen widerruft die alte URL.
		const ersetzt = extraAendern(id, eingabe('parte2.pdf'))!;
		expect(widerrufen).toEqual([erzeugt[0]]);
		expect(anhangUrl(id)).toBe(erzeugt[1]);
		// Rückgängig: neue URL aus der gehaltenen Datei, die ersetzte wird widerrufen.
		ersetzt();
		expect(widerrufen).toEqual([erzeugt[0], erzeugt[1]]);
		expect(anhangUrl(id)).toBe(erzeugt[2]);
		expect(extraVon(id)!.extra.anhang?.name).toBe('parte.pdf');

		// Entfernen (Eingabe ohne Anhang) widerruft ebenfalls.
		const ohne = extraAendern(id, { ...eingabe('x'), anhang: undefined })!;
		expect(widerrufen).toContain(erzeugt[2]);
		expect(anhangUrl(id)).toBeUndefined();
		expect(extraVon(id)!.extra.anhang).toBeUndefined();
		ohne();
		expect(anhangUrl(id)).toBe(erzeugt[3]);

		// Absagen: URL weg und Metadaten weg, Umkehr stellt beides wieder her.
		const absage = extraAbsagen(id)!;
		expect(widerrufen).toContain(erzeugt[3]);
		expect(anhangUrl(id)).toBeUndefined();
		expect(extraVon(id)!.extra.anhang).toBeUndefined();
		absage();
		expect(anhangUrl(id)).toBe(erzeugt[4]);
		expect(extraVon(id)!.extra.anhang?.name).toBe('parte.pdf');

		// Beginn + 3 Tage: Löschregel greift auch für die URL.
		demo.termine.find((t) => t.id === id)!.start = am(-4, '10:00');
		expect(anhangUrl(id)).toBeUndefined();
	});

	it('demoZuruecksetzen leert die Anhänge und widerruft ihre URLs (Gesamt-Review M7)', () => {
		alsLeitung();
		const { id } = extraEintragen(eingabe('parte.pdf'))!;
		demoZuruecksetzen();
		expect(widerrufen).toEqual([erzeugt[0]]);
		// Gleiche ID nach dem Zurücksetzen: kein alter Anhang.
		alsLeitung();
		const neu = extraEintragen({ ...eingabe('x'), anhang: undefined })!;
		expect(neu.id === id ? anhangUrl(neu.id) : undefined).toBeUndefined();
	});

	it('Rückgängig nach dem Eintragen: Termin, Extra und Anhang sind weg', () => {
		alsLeitung();
		const vorher = demo.termine.length;
		const { id, umkehr } = extraEintragen({
			...eingabe('parte.pdf'),
			gleichBestaetigt: ['k-theo']
		})!;
		expect(demo.termine).toHaveLength(vorher + 1);
		umkehr();
		expect(demo.termine).toHaveLength(vorher);
		expect(demo.termine.some((t) => t.id === id)).toBe(false);
		expect(demo.minisExtras.some((x) => x.terminId === id)).toBe(false);
		expect(widerrufen).toEqual([erzeugt[0]]);
		expect(anhangUrl(id)).toBeUndefined();
	});
});

describe('P9f2a Rückgängig nach dem Ansetzen', () => {
	it('Probe: Termin und Antworten sind weg', () => {
		alsLeitung();
		const vorher = demo.termine.length;
		const { id, umkehr } = probeAnsetzen({
			art: 'probe',
			titel: 'Probe',
			ort: 'Kirche',
			start: am(2, '10:00')
		})!;
		alsElias();
		expect(probeBeantworten(id, 'k-elias', true)).not.toBeNull();
		alsLeitung();
		umkehr();
		expect(demo.termine).toHaveLength(vorher);
		expect(demo.minisProbenAntworten.some((a) => a.terminId === id)).toBe(false);
	});
});

describe('P9f2a Vorschläge für einen neuen Extra-Dienst', () => {
	it('Leitung: fünf fixe Minis, seltenere zuerst; sonst leer', () => {
		alsLeitung();
		const liste = extraVorschlaege();
		expect(liste).toHaveLength(5);
		const zaehlung = dienstZaehlungJetzt();
		const dienste = liste.map((v) => v.dienste);
		expect(dienste).toEqual([...dienste].sort((a, b) => a - b));
		expect(liste.map((v) => zaehlung.get(v.miniId) ?? 0)).toEqual(dienste);
		const vorbereitung = alleMinis()
			.filter((m) => m.inVorbereitung)
			.map((m) => m.id);
		expect(liste.some((v) => vorbereitung.includes(v.miniId))).toBe(false);

		alsElias();
		expect(extraVorschlaege()).toEqual([]);
	});
});

/*
 * Nachtrag 20.11. (Spez. §8): „Gleich bestätigen“ mit Glocke, „Passt“ /
 * „Geht nicht“ (F7) und „kann nicht“ trotz Bestätigung (F2).
 */
describe('P9f2a Nachtrag: Einteilung und Absprung', () => {
	const eingabe = {
		art: 'begraebnis' as const,
		start: am(6, '14:00'),
		ort: 'Pfarrkirche',
		gesucht: 2,
		gleichBestaetigt: ['k-elias', 'k-jonas']
	};
	const glocke = (id: string) => demo.meldungen.filter((m) => m.id.startsWith(`minis-extra:${id}`));
	const tag = tagPlus(heute, 6);

	it('Eintragen: je eingeteiltem Kind eine Glocken-Meldung an die Familie, ohne Namen', () => {
		alsLeitung();
		const neu = extraEintragen(eingabe)!;
		const liste = glocke(neu.id);
		expect(liste.map((m) => m.id)).toEqual([
			`minis-extra:${neu.id}:k-elias`,
			`minis-extra:${neu.id}:k-jonas`
		]);
		const elias = liste[0];
		expect(elias).toMatchObject({
			art: 'minis',
			pfad: `/minis?bereich=meine#antwort-einteilung-${neu.id}-k-elias`,
			an: ['k-elias']
		});
		expect(liste[1].an).toEqual(['k-familie-berger']);
		expect(elias.text).toMatch(/^Eingeteilt: Begräbnis am .+, 14:00 – passt das\?$/);
		expect(elias.text).not.toMatch(/Elias|Jonas/);
		// Rückgängig nimmt die Meldungen mit.
		neu.umkehr();
		expect(glocke(neu.id)).toEqual([]);
	});

	it('Absagen entfernt die Glocken-Meldungen', () => {
		alsLeitung();
		const { id } = extraEintragen(eingabe)!;
		extraAbsagen(id);
		expect(glocke(id)).toEqual([]);
	});

	it('Passt: nur eigenes Kind, Flag und Glocke weg, Umkehr setzt das Flag zurück', () => {
		alsLeitung();
		const { id } = extraEintragen(eingabe)!;
		expect(extraPasst(id, 'k-elias')).toBeNull();
		alsElias();
		expect(extraPasst(id, 'k-jonas')).toBeNull();
		const umkehr = extraPasst(id, 'k-elias')!;
		expect(meineMeldung(id, 'k-elias')).toEqual({ miniId: 'k-elias', bestaetigt: true });
		expect(glocke(id).map((m) => m.id)).toEqual([`minis-extra:${id}:k-jonas`]);
		// Nicht zweimal.
		expect(extraPasst(id, 'k-elias')).toBeNull();
		umkehr();
		expect(meineMeldung(id, 'k-elias')?.eingeteilt).toBe(true);
		// Nach Beginn nicht mehr.
		demo.termine.find((t) => t.id === id)!.start = am(-1, '10:00');
		expect(extraPasst(id, 'k-elias')).toBeNull();
	});

	it('Geht nicht: Platz wieder frei, „kann doch nicht“ bei der Leitung, Umkehr stellt wieder her', () => {
		alsLeitung();
		const { id } = extraEintragen(eingabe)!;
		alsElias();
		const umkehr = extraGehtNicht(id, 'k-elias')!;
		expect(umkehr).not.toBeNull();
		expect(meineMeldung(id, 'k-elias')).toBeUndefined();
		expect(extraVon(id)!.extra.abgesprungen).toEqual(['k-elias']);
		expect(glocke(id).map((m) => m.id)).toEqual([`minis-extra:${id}:k-jonas`]);
		expect(offeneExtraAbsprunge()).toEqual([]); // nur Leitung
		alsLeitung();
		expect(offeneExtraAbsprunge().map((a) => [a.termin.id, a.miniId])).toEqual([[id, 'k-elias']]);
		alsElias();
		umkehr();
		expect(meineMeldung(id, 'k-elias')).toEqual({
			miniId: 'k-elias',
			bestaetigt: true,
			eingeteilt: true
		});
		expect(extraVon(id)!.extra.abgesprungen ?? []).toEqual([]);

		// Inzwischen besetzt: Die Umkehr ändert nichts.
		const wieder = extraGehtNicht(id, 'k-elias')!;
		demo.minisExtras
			.find((x) => x.terminId === id)!
			.meldungen.push({ miniId: 'k-theo', bestaetigt: true });
		wieder();
		expect(meineMeldung(id, 'k-elias')).toBeUndefined();
		expect(extraVon(id)!.extra.abgesprungen).toEqual(['k-elias']);
	});

	it('Geht nicht: nur eingeteilt, eigenes Kind, nicht abgesagt', () => {
		alsLeitung();
		const { id } = extraEintragen(eingabe)!;
		expect(extraGehtNicht(id, 'k-elias')).toBeNull();
		alsElias();
		extraPasst(id, 'k-elias');
		// Schon „Passt“ gesagt: Dafür gibt es den Zeitraum „kann nicht“ (F2).
		expect(extraGehtNicht(id, 'k-elias')).toBeNull();
		alsLeitung();
		const zwei = extraEintragen(eingabe)!.id;
		extraAbsagen(zwei);
		alsElias();
		expect(extraGehtNicht(zwei, 'k-elias')).toBeNull();
	});

	it('Verstanden: nur Leitung, entfernt den Absprung, Umkehr bringt ihn zurück', () => {
		alsLeitung();
		const { id } = extraEintragen(eingabe)!;
		alsElias();
		extraGehtNicht(id, 'k-elias');
		expect(extraAbsprungQuittieren(id, 'k-elias')).toBeNull();
		alsLeitung();
		const umkehr = extraAbsprungQuittieren(id, 'k-elias')!;
		expect(offeneExtraAbsprunge()).toEqual([]);
		expect(extraAbsprungQuittieren(id, 'k-elias')).toBeNull();
		umkehr();
		expect(offeneExtraAbsprunge()).toHaveLength(1);
		// Abgesagt: nicht mehr in der Liste.
		extraAbsagen(id);
		expect(offeneExtraAbsprunge()).toEqual([]);
	});

	it('bestaetigteExtrasIm: bestätigte, kommende, nicht abgesagte im Zeitraum; nur eigenes Kind oder Leitung', () => {
		alsLeitung();
		const { id } = extraEintragen(eingabe)!;
		alsElias();
		expect(bestaetigteExtrasIm('k-elias', tag, tag).map((s) => s.termin.id)).toEqual([id]);
		expect(bestaetigteExtrasIm('k-elias', tagPlus(tag, 1), tagPlus(tag, 3))).toEqual([]);
		// Nur gemeldet zählt nicht.
		extraMelden('x-start-begraebnis', 'k-elias');
		expect(
			bestaetigteExtrasIm('k-elias', heute, tagPlus(heute, 30)).map((s) => s.termin.id)
		).toEqual([id]);
		expect(bestaetigteExtrasIm('k-jonas', tag, tag)).toEqual([]);
		alsLeitung();
		expect(bestaetigteExtrasIm('k-jonas', tag, tag)).toHaveLength(1);
		extraAbsagen(id);
		expect(bestaetigteExtrasIm('k-jonas', tag, tag)).toEqual([]);
	});

	it('zeitraumMitExtras: Zeitraum, Bestätigung aufheben, Absprung; Umkehr stellt alles wieder her', () => {
		alsLeitung();
		const { id } = extraEintragen(eingabe)!;
		alsElias();
		const umkehr = zeitraumMitExtras('k-elias', tag, tag)!;
		expect(umkehr).not.toBeNull();
		expect(demo.zeitraeume.some((z) => z.miniId === 'k-elias' && z.von === tag)).toBe(true);
		expect(meineMeldung(id, 'k-elias')).toBeUndefined();
		expect(extraVon(id)!.extra.abgesprungen).toEqual(['k-elias']);
		expect(glocke(id).map((m) => m.id)).toEqual([`minis-extra:${id}:k-jonas`]);
		// Verhindert: kein neues Melden.
		expect(darfIchMelden(id, 'k-elias')).toBe(false);
		umkehr();
		expect(demo.zeitraeume.some((z) => z.miniId === 'k-elias' && z.von === tag)).toBe(false);
		expect(meineMeldung(id, 'k-elias')?.bestaetigt).toBe(true);
		expect(extraVon(id)!.extra.abgesprungen ?? []).toEqual([]);
		// Fremdes Kind: wie zeitraumEintragen nichts.
		expect(zeitraumMitExtras('k-jonas', tag, tag)).toBeNull();
		// Ohne bestätigten Dienst im Zeitraum: nur der Zeitraum.
		const nur = zeitraumMitExtras('k-elias', tagPlus(tag, 1), tagPlus(tag, 2))!;
		expect(nur).not.toBeNull();
		expect(meineMeldung(id, 'k-elias')?.bestaetigt).toBe(true);
	});

	it('Review W1: Geht nicht → Ich kann → kein Absprung mehr; Umkehr des Meldens bringt ihn zurück', () => {
		alsLeitung();
		const { id } = extraEintragen(eingabe)!;
		alsElias();
		extraGehtNicht(id, 'k-elias');
		expect(darfIchMelden(id, 'k-elias')).toBe(true);
		const melden = extraMelden(id, 'k-elias')!;
		expect(extraVon(id)!.extra.abgesprungen ?? []).toEqual([]);
		alsLeitung();
		expect(offeneExtraAbsprunge()).toEqual([]);
		alsElias();
		melden();
		expect(extraVon(id)!.extra.abgesprungen).toEqual(['k-elias']);
	});

	it('Review K1: Umkehr von „Verstanden“ erzeugt keinen Absprung, wenn das Kind wieder dabei ist', () => {
		alsLeitung();
		const { id } = extraEintragen(eingabe)!;
		alsElias();
		const zeitraum = zeitraumMitExtras('k-elias', tag, tag)!;
		alsLeitung();
		const verstanden = extraAbsprungQuittieren(id, 'k-elias')!;
		alsElias();
		zeitraum();
		expect(meineMeldung(id, 'k-elias')?.bestaetigt).toBe(true);
		alsLeitung();
		verstanden();
		expect(extraVon(id)!.extra.abgesprungen ?? []).toEqual([]);
		expect(offeneExtraAbsprunge()).toEqual([]);
	});

	it('Review W3: Ändern ohne Verschieben erneuert nur die Glocke der noch eingeteilten Kinder', () => {
		alsLeitung();
		const { id } = extraEintragen(eingabe)!;
		alsElias();
		extraPasst(id, 'k-elias'); // Elias hat geantwortet: keine Glocke mehr
		alsLeitung();
		const text = () => glocke(id).map((m) => m.text);
		const alt = text();
		expect(alt).toHaveLength(1);
		const umkehr = extraAendern(id, { ...eingabe, art: 'hochzeit' })!;
		expect(text()).toHaveLength(1);
		expect(text()[0]).toMatch(/^Eingeteilt: Hochzeit am /);
		umkehr();
		expect(text()).toEqual(alt);
	});

	it('F4: Verschieben fragt alle bestätigten Kinder neu, „Geht nicht“ geht; Umkehr genau zurück', () => {
		alsLeitung();
		const { id } = extraEintragen(eingabe)!;
		alsElias();
		extraPasst(id, 'k-elias');
		alsLeitung();
		const vorher = glocke(id).map((m) => [m.id, m.text]);
		const umkehr = extraAendern(id, { ...eingabe, start: am(7, '10:00') })!;
		const texte = glocke(id).map((m) => m.text);
		expect(texte).toHaveLength(2);
		for (const t of texte)
			expect(t).toMatch(/^Verschoben: Begräbnis jetzt am .+, 10:00 – passt das\?$/);
		expect(meineMeldung(id, 'k-elias')?.eingeteilt).toBe(true);
		alsElias();
		expect(darfPassen(id, 'k-elias')).toBe(true);
		alsLeitung();
		umkehr();
		expect(meineMeldung(id, 'k-elias')).toEqual({ miniId: 'k-elias', bestaetigt: true });
		expect(glocke(id).map((m) => [m.id, m.text])).toEqual(vorher);
		// Nach dem Verschieben sagt Elias „Geht nicht“: Platz frei wie bei F7.
		extraAendern(id, { ...eingabe, start: am(7, '10:00') });
		alsElias();
		expect(extraGehtNicht(id, 'k-elias')).not.toBeNull();
		expect(meineMeldung(id, 'k-elias')).toBeUndefined();
	});

	it('F4: gemeldete Kinder bekommen einen Hinweis, abgelehnte nicht; Absagen räumt auf', () => {
		alsLeitung();
		const { id } = extraEintragen({ ...eingabe, gleichBestaetigt: [] })!;
		alsElias();
		extraMelden(id, 'k-elias');
		alsLeitung();
		extraAendern(id, { ...eingabe, gleichBestaetigt: [], start: am(7, '10:00') });
		expect(glocke(id).map((m) => [m.id, m.pfad])).toEqual([
			[`minis-extra:${id}:verschoben:k-elias`, `/minis?bereich=vertretung#extra-${id}`]
		]);
		extraAbsagen(id);
		expect(glocke(id)).toEqual([]);
		extraAbsageZuruecknehmen(id);
		extraAblehnen(id, 'k-elias');
		extraAendern(id, { ...eingabe, gleichBestaetigt: [], start: am(8, '10:00') });
		expect(glocke(id)).toEqual([]);
	});

	it('F4: Probe verschieben – eine Glocke je Termin, Antworten bleiben, Umkehr und Absagen räumen auf', () => {
		alsElias();
		probeBeantworten('p-start-probe', 'k-elias', true);
		alsLeitung();
		const t = demo.termine.find((x) => x.id === 'p-start-probe')!;
		const eingabeProbe = { art: t.probe!, titel: t.titel, ort: t.ort, start: am(9, '17:00') };
		const probeGlocke = () =>
			demo.meldungen.filter((m) => m.id.startsWith('minis-probe:p-start-probe'));
		const umkehr = probeAendern('p-start-probe', eingabeProbe)!;
		const [g] = probeGlocke();
		expect(probeGlocke()).toHaveLength(1);
		expect(g.text).toMatch(/^Verschoben: Probe jetzt am .+, 17:00 – passt das noch\?$/);
		expect(g.an).toEqual(expect.arrayContaining(['k-elias']));
		expect(new Set(g.an).size).toBe(g.an.length);
		expect(probeAntwort('p-start-probe', 'k-elias')).toBe(true);
		umkehr();
		expect(probeGlocke()).toEqual([]);
		probeAendern('p-start-probe', eingabeProbe);
		probeAbsagen('p-start-probe');
		expect(probeGlocke()).toEqual([]);
	});

	it('Review K2: bei „Sonstiges“ steht in der Glocke neutral „Extra-Dienst“, nicht der freie Titel', () => {
		alsLeitung();
		const { id } = extraEintragen({ ...eingabe, art: 'sonstiges', titel: 'Firmung Lisa' })!;
		const texte = glocke(id).map((m) => m.text);
		expect(texte[0]).toMatch(/^Eingeteilt: Extra-Dienst am /);
		expect(texte.join(' ')).not.toContain('Lisa');
	});

	it('Review W2: Prüfungen vorab, ohne etwas zu ändern', () => {
		alsLeitung();
		const { id } = extraEintragen(eingabe)!;
		expect(darfPassen(id, 'k-elias')).toBe(false);
		expect(darfAbsprungQuittieren(id, 'k-elias')).toBe(false);
		alsElias();
		expect(darfPassen(id, 'k-elias')).toBe(true);
		expect(darfZurueckziehen('x-start-begraebnis', 'k-elias')).toBe(false);
		extraMelden('x-start-begraebnis', 'k-elias');
		expect(darfZurueckziehen('x-start-begraebnis', 'k-elias')).toBe(true);
		alsLeitung();
		expect(darfBestaetigen('x-start-begraebnis', 'k-elias')).toBe(true);
		expect(darfAblehnen('x-start-begraebnis', 'k-elias')).toBe(true);
		expect(meineMeldung('x-start-begraebnis', 'k-elias')).toEqual({
			miniId: 'k-elias',
			bestaetigt: false
		});
		extraBestaetigen('x-start-begraebnis', 'k-elias');
		expect(darfBestaetigen('x-start-begraebnis', 'k-elias')).toBe(false);
		expect(darfAblehnen('x-start-begraebnis', 'k-elias')).toBe(false);
		alsElias();
		extraGehtNicht(id, 'k-elias');
		alsLeitung();
		expect(darfAbsprungQuittieren(id, 'k-elias')).toBe(true);
	});
});

describe('F3 (#146): Termine für die Vortags-Erinnerung', () => {
	const eingabe = {
		art: 'begraebnis' as const,
		start: am(3, '14:00'),
		ort: 'Pfarrkirche',
		gesucht: 2
	};
	const ids = (miniIds: string[]) => meineVortagTermine(miniIds).map((t) => t.id);

	it('Extra-Dienst nur mit bestätigter Meldung, nicht abgesagt; eine Zeile für Geschwister', () => {
		alsLeitung();
		const { id } = extraEintragen({ ...eingabe, gleichBestaetigt: ['k-elias', 'k-jonas'] })!;
		const { id: offen } = extraEintragen({ ...eingabe, start: am(4, '10:00') })!;
		alsElias();
		extraMelden(offen, 'k-elias');
		expect(ids(['k-elias', 'k-jonas']).filter((x) => x === id || x === offen)).toEqual([id]);
		expect(meineVortagTermine(['k-elias']).find((t) => t.id === id)).toMatchObject({
			was: 'Extra-Dienst · Begräbnis',
			ort: 'Pfarrkirche'
		});
		alsLeitung();
		extraAbsagen(id);
		expect(ids(['k-elias'])).not.toContain(id);
	});

	it('steht am Vortag in der Glocke der Familie', () => {
		alsLeitung();
		const { id } = extraEintragen({
			...eingabe,
			start: am(1, '14:00'),
			gleichBestaetigt: ['k-elias']
		})!;
		alsElias();
		const m = meineMeldungen().find((x) => x.id === `minis-vortag-termin:${id}`);
		expect(m?.text).toBe('Morgen 14:00: Extra-Dienst · Begräbnis, Pfarrkirche');
	});

	it('Sonstiges: neutral „Extra-Dienst“ ohne frei getippten Titel', () => {
		alsLeitung();
		const { id } = extraEintragen({
			...eingabe,
			art: 'sonstiges',
			titel: 'Firmung Lisa',
			gleichBestaetigt: ['k-elias']
		})!;
		const t = meineVortagTermine(['k-elias']).find((x) => x.id === id)!;
		expect(t.was).toBe('Extra-Dienst');
	});

	it('Probe nur mit „Kommt“, ohne den Titel', () => {
		alsElias();
		expect(ids(['k-elias'])).not.toContain('p-start-probe');
		probeBeantworten('p-start-probe', 'k-elias', false);
		expect(ids(['k-elias'])).not.toContain('p-start-probe');
		probeBeantworten('p-start-probe', 'k-elias', true);
		expect(meineVortagTermine(['k-elias']).find((t) => t.id === 'p-start-probe')?.was).toBe(
			'Probe'
		);
	});
});
