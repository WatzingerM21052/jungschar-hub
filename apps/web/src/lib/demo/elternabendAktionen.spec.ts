import { beforeEach, describe, expect, it } from 'vitest';
import { abendTerminId } from '../elternbriefe/abendKalender';
import { termineFuer } from './familie.svelte';
import {
	abendAendern,
	abendAnlegen,
	abendEingeladen,
	abendEinladung,
	abendFamilien,
	abendLoeschen,
	abendPerId,
	abendSichtbar,
	abendWiederherstellen,
	abendZurueckholen,
	abendeSichtbar,
	einladungAnlegen,
	meineZusage,
	protokollAnlegen,
	zusageMoeglich,
	zusagePapier,
	zusagePapierZuruecksetzen,
	zusageSetzen,
	zusageZuruecksetzen,
	zusagenVon
} from './elternabendAktionen.svelte';
import { START_ABEND_HERBST, START_ABEND_KOMMEND } from './elternabendStart';
import {
	briefKontext,
	briefLoeschen,
	briefPerId,
	briefVerschicken,
	briefZurueckziehen
} from './elternbriefeAktionen.svelte';
import { START_BRIEF_ELTERNABEND } from './elternbriefeStart';
import { anmelden } from './sitzung.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';
import { briefWerte, offenePlatzhalter } from '../elternbriefe/platzhalter';

/* Block F2: Elternabende im Demo-Zustand (Planung, Zusagen, Kalender, Protokoll). */
const termin = (abendId: string) => demo.termine.find((t) => t.id === abendTerminId(abendId));
const ECK = {
	titel: 'Elternabend Lager',
	datum: '2027-03-02',
	beginn: '19:00',
	ende: '20:30',
	ort: 'Pfarrheim',
	gruppen: ['fuechse']
};

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung'); // Katrin, GL der Füchse
});

describe('Startdaten', () => {
	it('kommender Abend mit verschickter Einladung steht im Kalender', () => {
		expect(abendEingeladen(START_ABEND_KOMMEND)).toBe(true);
		expect(abendEinladung(START_ABEND_KOMMEND)?.id).toBe(START_BRIEF_ELTERNABEND);
		const t = termin(START_ABEND_KOMMEND)!;
		expect(t).toMatchObject({ gruppe: 'eltern', titel: 'Elternabend der Füchse' });
		expect(t.fuer).toContain('k-lena');
		expect(t.start.slice(11, 16)).toBe('19:30');
	});

	it('vergangener Abend ohne Einladung: kein Termin, Notizen da', () => {
		expect(termin(START_ABEND_HERBST)).toBeUndefined();
		expect(abendPerId(START_ABEND_HERBST)!.notizen.length).toBeGreaterThan(0);
	});

	it('zwei Antworten, Familie Berger noch offen', () => {
		const z = zusagenVon(START_ABEND_KOMMEND);
		expect(Object.keys(z)).toHaveLength(2);
		expect(z['k-familie-berger']).toBeUndefined();
		expect(
			Object.values(z)
				.map((x) => x.herkunft)
				.sort()
		).toEqual(['app', 'papier']);
	});

	it('Reihenfolge: kommende zuerst, dann vergangene', () => {
		anmelden('verantwortlich');
		expect(abendeSichtbar().map((a) => a.id)).toEqual([START_ABEND_KOMMEND, START_ABEND_HERBST]);
	});

	it('Einladung füllt Datum und Ort aus dem Abend', () => {
		const b = briefPerId(START_BRIEF_ELTERNABEND)!;
		const k = briefKontext(b);
		expect(k.elternabend?.ort).toBe('Pfarrheim, großer Saal');
		expect(offenePlatzhalter(b, briefWerte(b, k))).toEqual([]);
	});
});

describe('Planen und Rechte', () => {
	it('Katrin plant für die Füchse, mit Vorschlags-Tagesordnung', () => {
		const id = abendAnlegen(ECK)!;
		const a = abendPerId(id)!;
		expect(a).toMatchObject({ titel: 'Elternabend Lager', vonId: 'p-katrin' });
		expect(a.tagesordnung.length).toBeGreaterThan(2);
		// Ohne Einladung noch nicht im Kalender.
		expect(termin(id)).toBeUndefined();
	});

	it('nicht für fremde Gruppen, nicht für alle, nicht mit Fehlern', () => {
		expect(abendAnlegen({ ...ECK, gruppen: ['wichtel'] })).toBeNull();
		expect(abendAnlegen({ ...ECK, gruppen: 'alle' })).toBeNull();
		expect(abendAnlegen({ ...ECK, ort: ' ' })).toBeNull();
	});

	it('ohne Recht „planen“ nur ansehen', () => {
		demo.personen.find((p) => p.id === 'p-katrin')!.eingeschraenkt = ['planen'];
		expect(abendAnlegen(ECK)).toBeNull();
		expect(abendAendern(START_ABEND_KOMMEND, (a) => (a.ort = 'Anders'))).toBe(false);
		expect(abendSichtbar(abendPerId(START_ABEND_KOMMEND)!)).toBe(true);
	});

	it('Änderung mit Fehler wird ganz zurückgesetzt', () => {
		const ok = abendAendern(START_ABEND_KOMMEND, (a) => {
			a.ort = 'Turnsaal';
			a.tagesordnung.push({ k: 'x', titel: ' ' });
		});
		expect(ok).toBe(false);
		const a = abendPerId(START_ABEND_KOMMEND)!;
		expect(a.ort).toBe('Pfarrheim, großer Saal');
		expect(a.tagesordnung.some((p) => p.k === 'x')).toBe(false);
	});

	it('neuer Termin wandert in den Kalender, Rückgängig auch', () => {
		const vorher = JSON.parse(JSON.stringify(abendPerId(START_ABEND_KOMMEND)));
		expect(abendAendern(START_ABEND_KOMMEND, (a) => (a.beginn = '20:00'))).toBe(true);
		expect(termin(START_ABEND_KOMMEND)!.start.slice(11, 16)).toBe('20:00');
		abendWiederherstellen(vorher);
		expect(termin(START_ABEND_KOMMEND)!.start.slice(11, 16)).toBe('19:30');
	});

	it('Jugendliche sehen den Elternabend nicht im Kalender', () => {
		const t = termin(START_ABEND_KOMMEND)!;
		anmelden('jugend');
		expect(termineFuer(demo.termine, 'jugend', null)).not.toContain(t);
	});
});

describe('Löschen', () => {
	it('mit verschickter Einladung nicht', () => {
		expect(abendLoeschen(START_ABEND_KOMMEND)).toBeNull();
	});

	it('ohne verschickten Brief: Entwürfe gehen mit, Rückgängig holt alles zurück', () => {
		const id = abendAnlegen(ECK)!;
		const brief = einladungAnlegen(id)!;
		const stand = abendLoeschen(id)!;
		expect(abendPerId(id)).toBeUndefined();
		expect(briefPerId(brief)).toBeUndefined();
		expect(abendZurueckholen(stand)).toBe(true);
		expect(abendPerId(id)).toBeDefined();
		expect(briefPerId(brief)).toBeDefined();
	});
});

describe('Einladung und Kalender', () => {
	it('Einladung anlegen öffnet eine bestehende statt eine zweite', () => {
		const id = abendAnlegen(ECK)!;
		const b1 = einladungAnlegen(id)!;
		expect(einladungAnlegen(id)).toBe(b1);
		expect(briefPerId(b1)!.bezug).toEqual({ art: 'elternabend', id });
	});

	it('Verschicken bringt den Termin, Zurückziehen nimmt ihn wieder', () => {
		const id = abendAnlegen(ECK)!;
		const b = einladungAnlegen(id)!;
		expect(briefVerschicken(b)).toBe(true);
		expect(termin(id)).toBeDefined();
		expect(briefZurueckziehen(b)).toBe(true);
		expect(termin(id)).toBeUndefined();
	});
});

describe('Zusagen', () => {
	it('Familie Berger sagt zu, nimmt zurück per Rückgängig', () => {
		anmelden('eltern');
		expect(zusageMoeglich(START_ABEND_KOMMEND)).toBe(true);
		const r = zusageSetzen(START_ABEND_KOMMEND, 'ja');
		expect(r).not.toBe(false);
		expect(meineZusage(START_ABEND_KOMMEND)).toMatchObject({ antwort: 'ja', herkunft: 'app' });
		zusageZuruecksetzen(START_ABEND_KOMMEND, r ? r.vorher : undefined);
		expect(meineZusage(START_ABEND_KOMMEND)).toBeUndefined();
	});

	it('nicht ohne verschickte Einladung, nicht nach dem Abend', () => {
		const id = abendAnlegen(ECK)!;
		anmelden('eltern');
		expect(zusageSetzen(id, 'ja')).toBe(false);
		anmelden('leitung');
		abendAendern(START_ABEND_KOMMEND, (a) => (a.datum = '2020-01-01'));
		anmelden('eltern');
		expect(zusageSetzen(START_ABEND_KOMMEND, 'ja')).toBe(false);
	});

	it('Leitung trägt Papier ein, nur für eingeladene Familien', () => {
		const a = abendPerId(START_ABEND_KOMMEND)!;
		expect(abendFamilien(a).some((k) => k.id === 'k-familie-berger')).toBe(true);
		const r = zusagePapier(START_ABEND_KOMMEND, 'k-familie-berger', 'nein');
		expect(r).not.toBe(false);
		expect(zusagenVon(START_ABEND_KOMMEND)['k-familie-berger']).toMatchObject({
			antwort: 'nein',
			herkunft: 'papier'
		});
		expect(zusagePapier(START_ABEND_KOMMEND, 'k-fremd', 'ja')).toBe(false);
		zusagePapierZuruecksetzen(START_ABEND_KOMMEND, 'k-familie-berger', r ? r.vorher : undefined);
		expect(zusagenVon(START_ABEND_KOMMEND)['k-familie-berger']).toBeUndefined();
	});
});

describe('Protokoll als Brief', () => {
	it('braucht Notizen und ein Recht an allen Gruppen', () => {
		// Katrin darf den Herbst-Abend (alle Gruppen) nicht schreiben.
		expect(protokollAnlegen(START_ABEND_HERBST)).toBeNull();
		expect(protokollAnlegen(START_ABEND_KOMMEND)).toBeNull(); // noch keine Notizen
	});

	it('Theresa: aus den Notizen, idempotent, nach dem Löschen neu', () => {
		anmelden('verantwortlich');
		const id = protokollAnlegen(START_ABEND_HERBST)!;
		const b = briefPerId(id)!;
		expect(b).toMatchObject({ vorlage: 'protokoll', gruppen: 'alle' });
		expect(b.titel).toBe('Protokoll: Elternabend zum Jungscharstart');
		expect(b.bausteine.filter((x) => x.art === 'text')).toHaveLength(5);
		expect(protokollAnlegen(START_ABEND_HERBST)).toBe(id);
		briefLoeschen(id);
		const neu = protokollAnlegen(START_ABEND_HERBST)!;
		expect(neu).not.toBe(id);
		expect(abendPerId(START_ABEND_HERBST)!.protokollBriefId).toBe(neu);
	});
});
