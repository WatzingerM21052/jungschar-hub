/**
 * Extra-Dienste (Dienst-Börse) und Proben der Minis (Rework P9f2a, Spez. §1).
 * Reine Funktionen: „jetzt“ ist lokale Zeit „JJJJ-MM-TTTHH:MM“.
 */
import { kannMelden, tagPlus, verhindertAm, type Zeitraum } from './dienstwochen';

export type ExtraArt = 'hochzeit' | 'taufe' | 'begraebnis' | 'andacht' | 'sonstiges';
export const EXTRA_ARTEN: readonly { id: ExtraArt; wort: string }[] = [
	{ id: 'hochzeit', wort: 'Hochzeit' },
	{ id: 'taufe', wort: 'Taufe' },
	{ id: 'begraebnis', wort: 'Begräbnis' },
	{ id: 'andacht', wort: 'Andacht' },
	{ id: 'sonstiges', wort: 'Sonstiges' }
];
export const EXTRA_LOESCH_TAGE = 3;
export const EXTRA_GESUCHT_MAX = 8;
export const EXTRA_NOTIZ_MAX = 300;

export type ExtraAnhang = { name: string; typ: string; groesse: number };
/**
 * Eine Meldung zu einem Extra-Dienst. Nachtrag 20.11. (Spez. §8):
 * `abgelehnt` – die Leitung braucht das Kind diesmal nicht; die Meldung
 * bleibt, damit die Familie es sieht und sich nicht noch einmal meldet.
 * `eingeteilt` – von der Leitung mit „Gleich bestätigen“ eingeteilt, die
 * Familie hat noch nicht mit „Passt“ oder „Geht nicht“ geantwortet.
 */
export type ExtraMeldung = {
	miniId: string;
	bestaetigt: boolean;
	abgelehnt?: true;
	eingeteilt?: true;
};
export type ExtraDienst = {
	terminId: string;
	art: ExtraArt;
	gesucht: number;
	notiz?: string;
	anhang?: ExtraAnhang;
	meldungen: ExtraMeldung[];
	/** Nachtrag F2/F7: bestätigte Minis, die doch nicht können (für „Bitte erledigen“). */
	abgesprungen?: string[];
};
export type ExtraTermin = { id: string; start: string; titel: string; ort: string };

export const extraTitel = (art: ExtraArt, titel?: string): string =>
	art === 'sonstiges'
		? titel?.trim() || 'Extra-Dienst'
		: EXTRA_ARTEN.find((a) => a.id === art)!.wort;

export const bestaetigte = (x: ExtraDienst) =>
	x.meldungen.filter((m) => m.bestaetigt).map((m) => m.miniId);
/** Unbestätigte, nicht abgelehnte Meldungen (die Leitung entscheidet noch). */
export const meldungOffen = (m: ExtraMeldung) => !m.bestaetigt && !m.abgelehnt;
export const gemeldete = (x: ExtraDienst) => x.meldungen.filter(meldungOffen).map((m) => m.miniId);
export const besetzt = (x: ExtraDienst) => bestaetigte(x).length >= x.gesucht;

/** Spez. §1.1, E-P9f2-3: ab Beginn + 3 Tage ohne Notiz und Anhang. */
export function extraBereinigt(
	x: ExtraDienst,
	t: Pick<ExtraTermin, 'start'>,
	jetzt: string
): ExtraDienst {
	const grenze = `${tagPlus(t.start.slice(0, 10), EXTRA_LOESCH_TAGE)}T${t.start.slice(11, 16)}`;
	if (jetzt < grenze) return x;
	const rest = { ...x };
	delete rest.notiz;
	delete rest.anhang;
	return rest;
}

export function darfExtraMelden(e: {
	extra: ExtraDienst;
	termin: Pick<ExtraTermin, 'start'>;
	miniId: string;
	zeitraeume: readonly Zeitraum[];
	jetzt: string;
}): boolean {
	return (
		kannMelden(e.termin, e.jetzt) &&
		!besetzt(e.extra) &&
		!e.extra.meldungen.some((m) => m.miniId === e.miniId) &&
		!verhindertAm(e.zeitraeume, e.miniId, e.termin.start.slice(0, 10))
	);
}

export const gesuchtText = (x: ExtraDienst): string =>
	besetzt(x) ? 'besetzt' : `noch ${x.gesucht - bestaetigte(x).length} von ${x.gesucht} gesucht`;

/** Stand für die Leitung (Spez. §3.2): „1 von 2 bestätigt“. */
export const bestaetigtText = (x: ExtraDienst): string =>
	`${bestaetigte(x).length} von ${x.gesucht} bestätigt`;

/** „Elias kann bei der Hochzeit“ in „Bitte erledigen“ (Spez. §3.1). */
export const EXTRA_BEI: Record<ExtraArt, string> = {
	hochzeit: 'bei der Hochzeit',
	taufe: 'bei der Taufe',
	begraebnis: 'beim Begräbnis',
	andacht: 'bei der Andacht',
	sonstiges: 'beim Extra-Dienst'
};

/**
 * „bei der Hochzeit“ je Art; Sonstiges trägt den eigenen Titel (Gesamt-Review
 * M3): „Elias kann bei: Firmung“ (`kann`), „Elias ist bei „Firmung“ dabei“ (`dabei`).
 */
export function extraBei(art: ExtraArt, titel: string, form: 'kann' | 'dabei' = 'kann'): string {
	if (art !== 'sonstiges') return EXTRA_BEI[art];
	return form === 'kann' ? `bei: ${titel}` : `bei „${titel}“`;
}

export const anhangKnopf = (art: ExtraArt): string =>
	art === 'begraebnis' ? 'Parte ansehen' : 'Anhang ansehen';

export type ProbeArt = 'probe' | 'ministunde';
export const PROBE_WORT: Record<ProbeArt, string> = { probe: 'Probe', ministunde: 'Mini-Stunde' };
/** Review M10/S4: Das Art-Wort nur zeigen, wenn der Titel es nicht schon enthält. */
export const artWortNoetig = (titel: string, art: ProbeArt): boolean =>
	!titel.includes(PROBE_WORT[art]);
/**
 * Eine Einteilung der Leitung, auf die die Familie noch antworten muss
 * („Passt“/„Geht nicht“, P9f2b „Bitte antworten“). Sie zählt für Kalender
 * und Plan schon als dabei, steht aber noch nicht in „Danach“ (Review W3).
 */
export const wartetAufAntwort = (m: { bestaetigt: boolean; eingeteilt?: boolean }): boolean =>
	m.bestaetigt && !!m.eingeteilt;
export type ProbenAntwort = { terminId: string; miniId: string; kommt: boolean };
/** Wer zu einer Probe kommt, nicht kommt oder noch nicht geantwortet hat (P9f2b: aus ExtrasLeitung). */
export type ProbenStand = { kommen: string[]; nicht: string[]; offen: string[] };

export function probenStand(
	terminId: string,
	miniIds: readonly string[],
	antworten: readonly ProbenAntwort[]
) {
	const von = (id: string) => antworten.find((a) => a.terminId === terminId && a.miniId === id);
	return {
		kommen: miniIds.filter((id) => von(id)?.kommt === true),
		nicht: miniIds.filter((id) => von(id)?.kommt === false),
		offen: miniIds.filter((id) => !von(id))
	};
}
export const probenStandText = (s: {
	kommen: string[];
	nicht: string[];
	offen: string[];
}): string =>
	`${s.kommen.length} ${s.kommen.length === 1 ? 'kommt' : 'kommen'} · ${s.nicht.length} nicht · ${s.offen.length} offen`;

/** Für `einsaetze`: je nicht abgesagtem Extra-Dienst Beginn und bestätigte Minis. */
export function extraZaehlliste(
	extras: readonly ExtraDienst[],
	termine: readonly ExtraTermin[],
	abgesagt: readonly string[]
) {
	return extras.flatMap((x) => {
		const t = termine.find((y) => y.id === x.terminId);
		return t && !abgesagt.includes(t.id) ? [{ start: t.start, minis: bestaetigte(x) }] : [];
	});
}
