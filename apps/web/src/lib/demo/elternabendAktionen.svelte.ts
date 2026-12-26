/**
 * Elternabende im Demo-Zustand (Block F2, 20.12.2026).
 *
 * Rechte wie bei den Elternbriefen: Planen nur in der Leitungsansicht mit dem
 * Recht „planen“ und nur für die eigenen Gruppen; für „alle Gruppen“ nur die
 * Verwaltung. Ohne Recht bleibt die Planung zum Ansehen.
 *
 * Zusagen gelten je Familie (Elternkonto) wie die Lesebestätigung der Briefe,
 * gespeichert in `demo.elternabendZusagen`. Familien antworten in der App bis
 * zum Tag des Abends; die Leitung trägt Antworten vom Papier ein.
 */
import { neueKennung } from '../kennung';
import { elternabendKalenderAbgleichen } from './abendKalender.svelte';
import {
	alleBriefe,
	briefAnlegen,
	briefDarfSchreiben,
	briefFamilien,
	briefGruppenErlaubt,
	briefPerId,
	empfaengerGruppen
} from './elternbriefeAktionen.svelte';
import { lokalIso } from './minis';
import { demo, demoJetzt, familienKonto } from './zustand.svelte';
import { tagSchluessel } from '../kalender';
import { verschickteEinladung } from '../elternbriefe/abendKalender';
import {
	abendFehler,
	abendVorbei,
	protokollBausteine,
	punktFehler,
	type AbendPunkt,
	type Elternabend,
	type Zusage,
	type ZusageAntwort
} from '../elternbriefe/elternabend';
import { postBekannt } from '../echt/post.svelte';
import type { Elternbrief } from '../elternbriefe/modell';
import { briefAusVorlage } from '../elternbriefe/vorlagen';
import type { Konto } from '../verwaltung/modell';

const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const kopieVon = (z: Zusage | undefined) => (z ? kopie(z) : undefined);
const heute = () => tagSchluessel(demoJetzt());
const jetzt = () => lokalIso(demoJetzt());
const ich = () => demo.personen.find((p) => p.id === demo.ichId);

export const abendPerId = (id: string) => demo.elternabende.find((a) => a.id === id);

/** Darf die angemeldete Leitung diesen Elternabend planen und ändern? */
export const abendDarfSchreiben = (a: Pick<Elternabend, 'gruppen'>) =>
	briefDarfSchreiben({ gruppen: a.gruppen });

/** Sieht die Leitung den Elternabend (eigener oder an eigene Gruppen)? */
export function abendSichtbar(a: Elternabend): boolean {
	if (demo.rolle !== 'leitung') return false;
	if (a.vonId === demo.ichId) return true;
	const eigene = briefGruppenErlaubt();
	return empfaengerGruppen(a).some((g) => eigene.includes(g));
}

/** Elternabende für die Leitung: kommende zuerst (bald oben), dann vergangene (neueste oben). */
export function abendeSichtbar(): Elternabend[] {
	const tag = heute();
	const alle = demo.elternabende.filter(abendSichtbar);
	const kommend = alle
		.filter((a) => !abendVorbei(a, tag))
		.sort((a, b) => (a.datum + a.beginn).localeCompare(b.datum + b.beginn));
	const vorbei = alle
		.filter((a) => abendVorbei(a, tag))
		.sort((a, b) => (b.datum + b.beginn).localeCompare(a.datum + a.beginn));
	return [...kommend, ...vorbei];
}

export type AbendEckdaten = Pick<
	Elternabend,
	'titel' | 'datum' | 'beginn' | 'ende' | 'ort' | 'gruppen'
>;

const neuerSchluessel = () => neueKennung('a');

/** Vorschlag für die Tagesordnung eines neuen Elternabends. */
const START_PUNKTE: Omit<AbendPunkt, 'k'>[] = [
	{ titel: 'Begrüßung', dauer: 10 },
	{ titel: 'Rückblick', dauer: 15 },
	{ titel: 'Termine und Ausblick', dauer: 20 },
	{ titel: 'Eure Fragen und Ideen', dauer: 15 }
];

const sauber = (e: AbendEckdaten): AbendEckdaten => ({
	titel: e.titel.trim(),
	datum: e.datum,
	beginn: e.beginn,
	ende: e.ende || undefined,
	ort: e.ort.trim(),
	gruppen: e.gruppen === 'alle' ? 'alle' : [...e.gruppen]
});

/** Neuer Elternabend mit einer Vorschlags-Tagesordnung. Ohne Recht oder mit Fehlern: `null`. */
export function abendAnlegen(e: AbendEckdaten): string | null {
	const p = ich();
	const daten = sauber(e);
	if (!p || !abendDarfSchreiben(daten) || Object.keys(abendFehler(daten)).length) return null;
	const id = neueKennung('ea');
	const abend: Elternabend = {
		id,
		...daten,
		tagesordnung: START_PUNKTE.map((x) => ({ ...x, k: neuerSchluessel() })),
		notizen: [],
		erstellt: jetzt(),
		vonId: p.id
	};
	if (!abend.ende) delete abend.ende;
	demo.elternabende.unshift(abend);
	return id;
}

/**
 * Einen Elternabend ändern. `aendern` bekommt den reaktiven Abend. Ohne
 * Recht, mit ungültigen Eckdaten oder Punkten wird alles zurückgesetzt.
 */
export function abendAendern(id: string, aendern: (a: Elternabend) => void): boolean {
	const a = abendPerId(id);
	if (!a || !abendDarfSchreiben(a)) return false;
	const vorher = kopie(a);
	aendern(a);
	const ok =
		abendDarfSchreiben(a) &&
		!Object.keys(abendFehler(a)).length &&
		a.tagesordnung.every((p) => !punktFehler(p));
	if (!ok) {
		Object.assign(a, vorher);
		if (!vorher.ende) delete a.ende;
		if (!vorher.protokollBriefId) delete a.protokollBriefId;
		return false;
	}
	if (!a.ende) delete a.ende;
	// Entwürfe zum Abend gehen an dieselben Gruppen wie der Abend.
	for (const b of abendBriefe(id))
		if (!b.verschickt) b.gruppen = a.gruppen === 'alle' ? 'alle' : [...a.gruppen];
	elternabendKalenderAbgleichen(alleBriefe());
	return true;
}

/** Stand vor einer Änderung zurückholen (Rückgängig). */
export function abendWiederherstellen(stand: Elternabend): boolean {
	const a = abendPerId(stand.id);
	if (a) {
		if (!abendDarfSchreiben(a)) return false;
		Object.assign(a, kopie(stand));
		if (!stand.ende) delete a.ende;
		if (!stand.protokollBriefId) delete a.protokollBriefId;
	} else {
		if (!abendDarfSchreiben(stand)) return false;
		demo.elternabende.unshift(kopie(stand));
	}
	elternabendKalenderAbgleichen(alleBriefe());
	return true;
}

/** Briefe, die zu einem Elternabend gehören (Einladung, Protokoll, Entwürfe). */
export const abendBriefe = (abendId: string): Elternbrief[] =>
	alleBriefe().filter((b) => b.bezug.art === 'elternabend' && b.bezug.id === abendId);

/** Nicht, solange ein Brief dazu verschickt ist oder die App das gerade nicht weiß. */
export const abendLoeschbar = (a: Elternabend): boolean =>
	postBekannt() && abendDarfSchreiben(a) && !abendBriefe(a.id).some((b) => b.verschickt);

export type GeloeschterAbend = {
	abend: Elternabend;
	zusagen: Record<string, Zusage>;
	entwuerfe: Elternbrief[];
};

/**
 * Löschen geht nur, solange kein Brief dazu verschickt ist (sonst zuerst
 * zurückziehen). Entwürfe zum Abend gehen mit; alles kommt mit Rückgängig
 * (`abendZurueckholen`) wieder.
 */
export function abendLoeschen(id: string): GeloeschterAbend | null {
	const a = abendPerId(id);
	if (!a || !abendLoeschbar(a)) return null;
	const entwuerfe = kopie(abendBriefe(id));
	const stand: GeloeschterAbend = {
		abend: kopie(a),
		zusagen: kopie(demo.elternabendZusagen[id] ?? {}),
		entwuerfe
	};
	demo.elternabende = demo.elternabende.filter((x) => x.id !== id);
	demo.elternbriefe = demo.elternbriefe.filter((b) => !entwuerfe.some((e) => e.id === b.id));
	delete demo.elternabendZusagen[id];
	elternabendKalenderAbgleichen(alleBriefe());
	return stand;
}

export function abendZurueckholen(stand: GeloeschterAbend): boolean {
	if (abendPerId(stand.abend.id) || !abendDarfSchreiben(stand.abend)) return false;
	demo.elternabende.unshift(kopie(stand.abend));
	if (Object.keys(stand.zusagen).length)
		demo.elternabendZusagen[stand.abend.id] = kopie(stand.zusagen);
	demo.elternbriefe.unshift(...kopie(stand.entwuerfe));
	elternabendKalenderAbgleichen(alleBriefe());
	return true;
}

/* ---------- Einladung und Protokoll ---------- */

/** Die Einladung: verschickt, sonst der neueste Entwurf. */
export function abendEinladung(abendId: string): Elternbrief | undefined {
	const briefe = abendBriefe(abendId).filter((b) => b.vorlage === 'elternabend');
	return (
		verschickteEinladung(briefe, abendId) ??
		briefe.filter((b) => !b.verschickt).sort((a, b) => b.erstellt.localeCompare(a.erstellt))[0]
	);
}

/** Sind die Familien eingeladen (Einladung verschickt)? */
export const abendEingeladen = (abendId: string) => !!verschickteEinladung(alleBriefe(), abendId);

/** Einladung als Brief: besteht schon eine, wird sie geöffnet (ihre ID zurück). */
export function einladungAnlegen(abendId: string): string | null {
	const a = abendPerId(abendId);
	if (!a || !postBekannt()) return null;
	const da = abendEinladung(abendId);
	if (da) return da.id;
	return briefAnlegen('elternabend', { art: 'elternabend', id: abendId }, a.gruppen);
}

/**
 * Protokoll als Brief aus den Notizen. Gibt es den Brief schon, wird er
 * geöffnet; ist er gelöscht oder zurückgezogen, entsteht ein neuer.
 */
export function protokollAnlegen(abendId: string): string | null {
	const a = abendPerId(abendId);
	const p = ich();
	if (!a || !p || !abendDarfSchreiben(a) || !a.notizen.some((n) => n.text.trim())) return null;
	if (a.protokollBriefId && briefPerId(a.protokollBriefId)) return a.protokollBriefId;
	const id = neueKennung('b');
	demo.elternbriefe.unshift(
		briefAusVorlage(
			'protokoll',
			{ art: 'elternabend', id: abendId },
			{
				id,
				heute: heute(),
				zeit: jetzt(),
				von: p.name,
				vonId: p.id,
				gruppen: a.gruppen,
				titel: `Protokoll: ${a.titel}`.slice(0, 80),
				bausteine: protokollBausteine(a),
				schluessel: neuerSchluessel
			}
		)
	);
	a.protokollBriefId = id;
	return id;
}

/* ---------- Zusagen ---------- */

/** Eingeladene Familien (Elternkonten mit Kind in einer der Gruppen). */
export const abendFamilien = (a: Pick<Elternabend, 'gruppen'>): Konto[] => briefFamilien(a);

export const zusagenVon = (abendId: string): Record<string, Zusage> =>
	demo.elternabendZusagen[abendId] ?? {};

/** Antwort der angemeldeten Familie. */
export function meineZusage(abendId: string): Zusage | undefined {
	const konto = familienKonto();
	return konto ? demo.elternabendZusagen[abendId]?.[konto] : undefined;
}

/** Darf die angemeldete Familie (noch) antworten? */
export function zusageMoeglich(abendId: string): boolean {
	const a = abendPerId(abendId);
	const konto = familienKonto();
	return (
		!!a &&
		!!konto &&
		abendEingeladen(abendId) &&
		!abendVorbei(a, heute()) &&
		abendFamilien(a).some((k) => k.id === konto)
	);
}

function zusageSchreiben(abendId: string, konto: string, z: Zusage | undefined) {
	if (!z) {
		if (demo.elternabendZusagen[abendId]) delete demo.elternabendZusagen[abendId][konto];
		return;
	}
	if (!demo.elternabendZusagen[abendId]) demo.elternabendZusagen[abendId] = {};
	demo.elternabendZusagen[abendId][konto] = z;
}

/**
 * Die Familie antwortet in der App (`null` nimmt die Antwort zurück). Gibt
 * den Stand davor fürs Rückgängig zurück, `false`, wenn es nicht geht.
 */
export function zusageSetzen(
	abendId: string,
	antwort: ZusageAntwort | null
): { vorher: Zusage | undefined } | false {
	const konto = familienKonto();
	if (!konto || !zusageMoeglich(abendId)) return false;
	const vorher = kopieVon(demo.elternabendZusagen[abendId]?.[konto]);
	zusageSchreiben(abendId, konto, antwort ? { antwort, am: jetzt(), herkunft: 'app' } : undefined);
	return { vorher };
}

/** Rückgängig für `zusageSetzen`. */
export function zusageZuruecksetzen(abendId: string, vorher: Zusage | undefined): boolean {
	const konto = familienKonto();
	if (!konto || !zusageMoeglich(abendId)) return false;
	zusageSchreiben(abendId, konto, vorher);
	return true;
}

/**
 * Die Leitung trägt eine Antwort vom Papier ein (`null` = wieder offen).
 * Nur für eingeladene Familien und mit Recht am Abend.
 */
export function zusagePapier(
	abendId: string,
	konto: string,
	antwort: ZusageAntwort | null
): { vorher: Zusage | undefined } | false {
	const a = abendPerId(abendId);
	if (!a || !abendDarfSchreiben(a) || !abendFamilien(a).some((k) => k.id === konto)) return false;
	const vorher = kopieVon(demo.elternabendZusagen[abendId]?.[konto]);
	zusageSchreiben(
		abendId,
		konto,
		antwort ? { antwort, am: jetzt(), herkunft: 'papier' } : undefined
	);
	return { vorher };
}

/** Rückgängig für `zusagePapier`. */
export function zusagePapierZuruecksetzen(
	abendId: string,
	konto: string,
	vorher: Zusage | undefined
): boolean {
	const a = abendPerId(abendId);
	if (!a || !abendDarfSchreiben(a)) return false;
	zusageSchreiben(abendId, konto, vorher);
	return true;
}

/** Neuer Schlüssel für Punkte und Notizen (Seite des Elternabends). */
export const abendSchluessel = neuerSchluessel;
