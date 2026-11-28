/**
 * Reiter „Heute“ im Minis-Plan der Leitung (Rework D4, Spez. §1 und §2):
 * reine Ableitungen aus den vorhandenen Daten. Keine neue Regel: Was offen
 * ist, sagen `wartendeVertretungen` und `offeneVertretungen`
 * (`lib/leitung.ts`); hier wird nur gezählt, sortiert und benannt. `heute`
 * kommt immer von außen (ISO-Tag). P9f2b: dazu Gewand-Meldungen („Gewand wird
 * zu klein“) und gemeldete Abschiede in „Bitte erledigen“.
 */
import type { PlanGottesdienst } from '../demo/minis';
import { tagLang } from '../demo/minis';
import {
	dientBei,
	gottesdiensteDerWoche,
	wochenBeginn,
	wochenEnde,
	type Dienstwoche,
	type Vertretung
} from './dienstwochen';
import type { ExtraArt } from './extras';

const ZAHLWOERTER = [
	'null',
	'eine',
	'zwei',
	'drei',
	'vier',
	'fünf',
	'sechs',
	'sieben',
	'acht',
	'neun',
	'zehn',
	'elf',
	'zwölf'
];

/** „eine“, „zwei“ … „zwölf“, darüber Ziffern (Spez. §1). */
export function zahlWort(n: number): string {
	return ZAHLWOERTER[n] ?? String(n);
}

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Das Ende des veröffentlichten Plans (Samstag der letzten Woche), solange
 * es nicht schon vorbei ist; sonst `undefined`.
 */
export function planEnde(wochen: readonly Dienstwoche[], heute: string): string | undefined {
	const letzte = wochen
		.filter((w) => w.veroeffentlicht)
		.map((w) => w.beginn)
		.sort()
		.at(-1);
	if (!letzte) return undefined;
	const ende = wochenEnde(letzte);
	return ende >= heute ? ende : undefined;
}

/**
 * Der Satz unter dem Titel: „Zwei Dinge warten auf euch.“, „Eine Sache
 * wartet auf euch.“ bzw. „Alles erledigt.“, dahinter „Der Plan reicht bis
 * 9. Jänner.“, wenn ein Plan veröffentlicht ist.
 */
export function lageSatz(offen: number, ende?: string): string {
	const lage =
		offen <= 0
			? 'Alles erledigt.'
			: offen === 1
				? 'Eine Sache wartet auf euch.'
				: `${gross(zahlWort(offen))} Dinge warten auf euch.`;
	return ende ? `${lage} Der Plan reicht bis ${tagLang(ende)}.` : lage;
}

/** P9f2a (Spez. §3.1): eine unbestätigte Meldung zu einem Extra-Dienst. */
export type ExtraZuErledigen = {
	terminId: string;
	miniId: string;
	extraArt: ExtraArt;
	/** Der Extra-Termin selbst (kein Gottesdienst im Plan). */
	gottesdienst: PlanGottesdienst;
};

/** P9f2b (Spez. §1.1): eine offene Meldung „Gewand wird zu klein“. */
export type GewandZuErledigen = { meldungId: string; miniId: string; am: string; groesse?: string };

/**
 * P9f2b (Spez. §3.2): ein gemeldeter Abschied, den die Leitung noch
 * entscheidet. `am` ist die Meldung bzw. das Nachfragen, `ab` der erste Tag
 * ohne Dienst, `grund` sieht nur die Leitung.
 */
export type AbschiedZuErledigen = {
	abschiedId: string;
	miniId: string;
	am: string;
	ab: string;
	grund?: string;
	nachfragen: boolean;
};

/**
 * Eine Sache in „Bitte erledigen“: wartet auf Bestätigung, noch ohne
 * Vertretung oder (P9f1, Spez. §1) „Wer war da?“ für einen vergangenen
 * Gottesdienst. P9f2a: dazu Meldungen zu Extra-Diensten und (Nachtrag
 * F2/F7) bestätigte Minis, die doch nicht können (`extraAbsprung`).
 */
export type Erledigen =
	| { art: 'wartet' | 'ohne'; vertretung: Vertretung; gottesdienst: PlanGottesdienst }
	| { art: 'werWarDa'; woche: Dienstwoche; gottesdienst: PlanGottesdienst }
	| ({ art: 'extra' } & ExtraZuErledigen)
	| ({ art: 'extraAbsprung' } & ExtraZuErledigen)
	| ({ art: 'gewand' } & GewandZuErledigen)
	| ({ art: 'abschied' } & AbschiedZuErledigen);

const RANG: Record<Erledigen['art'], number> = {
	werWarDa: 0,
	wartet: 1,
	extra: 1,
	extraAbsprung: 2,
	ohne: 2,
	abschied: 2,
	gewand: 3
};

/** Wonach „Bitte erledigen“ sortiert: Beginn des Gottesdienstes bzw. Zeitpunkt der Meldung. */
export const erledigenStart = (e: Erledigen): string =>
	'gottesdienst' in e ? e.gottesdienst.start : e.am;

/** Eindeutiger Schlüssel einer Sache (für `#each`). */
export const erledigenSchluessel = (e: Erledigen): string =>
	e.art === 'werWarDa'
		? `werwarda-${e.gottesdienst.id}`
		: e.art === 'extra'
			? `extra-${e.terminId}-${e.miniId}`
			: e.art === 'extraAbsprung'
				? `absprung-${e.terminId}-${e.miniId}`
				: e.art === 'gewand'
					? `gewand-${e.meldungId}`
					: e.art === 'abschied'
						? `abschied-${e.abschiedId}`
						: e.vertretung.id;

/**
 * „Bitte erledigen“ (Spez. §2.2): die bisherigen zwei Listen in einer, nach
 * Beginn des Gottesdienstes; bei gleichem Beginn zuerst, was wartet.
 * Vertretungen ohne Gottesdienst im Kalender fallen weg. P9f1: dazu „Wer war
 * da?“ (`zuErfassen`), P9f2a: Meldungen zu Extra-Diensten und Absprünge
 * (`absprung`, Nachtrag F2/F7), ebenfalls nach Datum.
 */
export function bitteErledigen(
	wartend: readonly Vertretung[],
	ohne: readonly Vertretung[],
	gottesdienste: readonly PlanGottesdienst[],
	werWarDa: readonly { woche: Dienstwoche; gottesdienst: PlanGottesdienst }[] = [],
	extras: readonly ExtraZuErledigen[] = [],
	absprung: readonly ExtraZuErledigen[] = [],
	gewand: readonly GewandZuErledigen[] = [],
	abschied: readonly AbschiedZuErledigen[] = []
): Erledigen[] {
	const mit = (art: 'wartet' | 'ohne') => (v: Vertretung) => {
		const g = gottesdienste.find((x) => x.id === v.gottesdienstId);
		return g ? [{ art, vertretung: v, gottesdienst: g }] : [];
	};
	const erfassen: Erledigen[] = werWarDa.map((e) => ({ art: 'werWarDa', ...e }));
	const melden: Erledigen[] = extras.map((e) => ({ art: 'extra', ...e }));
	const abgesprungen: Erledigen[] = absprung.map((e) => ({ art: 'extraAbsprung', ...e }));
	return [
		...erfassen,
		...wartend.flatMap(mit('wartet')),
		...melden,
		...abgesprungen,
		...ohne.flatMap(mit('ohne')),
		...gewand.map((e): Erledigen => ({ art: 'gewand', ...e })),
		...abschied.map((e): Erledigen => ({ art: 'abschied', ...e }))
	].sort((a, b) => erledigenStart(a).localeCompare(erledigenStart(b)) || RANG[a.art] - RANG[b.art]);
}

/**
 * Stand des Minis-Plans auf Bereichskarte und Organisation (Entscheidung
 * 28.11.): „4 zu erledigen · 1 Vertretung gesucht“, ohne gesuchte nur
 * „4 zu erledigen“, ohne alles „Alles erledigt“. Dieselbe Zahl wie
 * „Bitte erledigen“ auf /leitung/minis.
 */
export function minisStand(erledigen: readonly Erledigen[]): string {
	if (erledigen.length === 0) return 'Alles erledigt';
	const gesucht = erledigen.filter((e) => e.art === 'ohne').length;
	const zahl = `${erledigen.length} zu erledigen`;
	return gesucht === 0
		? zahl
		: `${zahl} · ${gesucht} ${gesucht === 1 ? 'Vertretung' : 'Vertretungen'} gesucht`;
}

const MONATE = [
	'Jän.',
	'Feb.',
	'März',
	'Apr.',
	'Mai',
	'Juni',
	'Juli',
	'Aug.',
	'Sept.',
	'Okt.',
	'Nov.',
	'Dez.'
];

/**
 * „13. Dez.“: Tag und Monat kurz, fest wie in der Datumsmarke (Chromium
 * lässt beim Monat allein den Punkt weg).
 */
export function tagKurz(iso: string): string {
	return `${Number(iso.slice(8, 10))}. ${MONATE[Number(iso.slice(5, 7)) - 1]}`;
}

/** „Sept. 2023“: Monat kurz und Jahr (P9f2b „Meine Minis“, „seit …“). */
export function monatJahrKurz(iso: string): string {
	return `${MONATE[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
}

/** Die veröffentlichte Woche, die `heute` enthält. */
export function dieseWoche(wochen: readonly Dienstwoche[], heute: string): Dienstwoche | undefined {
	const beginn = wochenBeginn(heute);
	return wochen.find((w) => w.veroeffentlicht && w.beginn === beginn);
}

/** Die nächsten `anzahl` veröffentlichten Wochen ab der kommenden Woche (Spez. §2.3). */
export function naechsteWochen(
	wochen: readonly Dienstwoche[],
	heute: string,
	anzahl = 3
): Dienstwoche[] {
	const beginn = wochenBeginn(heute);
	return wochen
		.filter((w) => w.veroeffentlicht && w.beginn > beginn)
		.sort((a, b) => a.beginn.localeCompare(b.beginn))
		.slice(0, anzahl);
}

/**
 * Wer in der Woche dient, wie der Plan es hat, mit bestätigten Vertretungen
 * (`dientBei` je Gottesdienst, zusammengeführt). Ohne Gottesdienste im
 * Kalender die Minis der Woche.
 */
export function minisDerWoche(
	w: Dienstwoche,
	gottesdienste: readonly PlanGottesdienst[],
	vertretungen: readonly Vertretung[]
): string[] {
	const derWoche = gottesdiensteDerWoche(gottesdienste, w.beginn);
	if (derWoche.length === 0) return [...w.minis];
	const ids = new Set<string>();
	for (const g of derWoche) for (const id of dientBei(w, g.id, vertretungen)) ids.add(id);
	return [...ids];
}

/** Status einer Woche in „Die nächsten Wochen“ (Spez. §2.3). */
export type WochenStatus =
	{ art: 'alle' } | { art: 'vollstaendig' } | { art: 'fehlt'; anzahl: number };

/**
 * „vollständig“, wenn es in der Woche keine Abmeldung ohne Vertretung gibt,
 * sonst wie viele Minis fehlen (verschiedene Minis, nicht Gottesdienste).
 * `offene` sind die Abmeldungen ohne Vertretung (`offeneVertretungen`).
 */
export function wochenStatus(w: Dienstwoche, offene: readonly Vertretung[]): WochenStatus {
	if (w.alle) return { art: 'alle' };
	const fehlen = new Set(offene.filter((v) => v.dienstwocheId === w.id).map((v) => v.von));
	return fehlen.size ? { art: 'fehlt', anzahl: fehlen.size } : { art: 'vollstaendig' };
}

export function wochenStatusText(s: WochenStatus): string {
	switch (s.art) {
		case 'alle':
			return 'Woche für alle';
		case 'vollstaendig':
			return 'vollständig';
		case 'fehlt':
			return s.anzahl === 1 ? '1 Mini fehlt' : `${s.anzahl} Minis fehlen`;
	}
}

/**
 * Wie viele Teams ein Plan hat. Veröffentlichte Wochen merken sich ihr Team
 * nicht; Teams überschneiden sich aber nie. Darum gehören Wochen, die einen
 * Mini teilen, zum selben Team (auch wenn in einer Woche jemand wegen eines
 * Zeitraums fehlt). Gezählt werden diese Gruppen; Wochen für alle und leere
 * Wochen zählen nicht.
 */
export function teamsImPlan(wochen: readonly Dienstwoche[]): number {
	const gruppen: Set<string>[] = [];
	for (const w of wochen) {
		if (w.alle || w.minis.length === 0) continue;
		const treffer = gruppen.filter((g) => w.minis.some((id) => g.has(id)));
		const neu = new Set(w.minis);
		for (const g of treffer) for (const id of g) neu.add(id);
		for (const g of treffer) gruppen.splice(gruppen.indexOf(g), 1);
		gruppen.push(neu);
	}
	return gruppen.length;
}

/** Veröffentlichte Wochen, die heute noch laufen oder kommen. */
export function wochenGeplant(wochen: readonly Dienstwoche[], heute: string): number {
	return wochen.filter((w) => w.veroeffentlicht && wochenEnde(w.beginn) >= heute).length;
}

/** Eine Woche aus der Suche „Wann ist … dran?“ (P9f1, Spez. §4). */
export type DranWoche = { woche: Dienstwoche; alle: boolean };

/**
 * „Wann ist … dran?“ (P9f1, Spez. §4): die veröffentlichten Wochen, die
 * heute noch laufen oder kommen und in denen der Mini dient: eingeteilt,
 * Woche für alle oder per bestätigter Vertretung. Nach Beginn sortiert.
 */
export function wannDran(
	miniId: string,
	wochen: readonly Dienstwoche[],
	vertretungen: readonly Vertretung[],
	heute: string
): DranWoche[] {
	return wochen
		.filter((w) => w.veroeffentlicht && wochenEnde(w.beginn) >= heute)
		.filter(
			(w) =>
				w.alle ||
				w.minis.includes(miniId) ||
				vertretungen.some(
					(v) => v.dienstwocheId === w.id && v.bestaetigt && v.uebernimmt === miniId
				)
		)
		.sort((a, b) => a.beginn.localeCompare(b.beginn))
		.map((woche) => ({ woche, alle: !!woche.alle }));
}

/** „22.–28. Nov.“ bzw. „29. Nov. – 5. Dez.“: Zeitraum einer Woche kurz. */
export function wochenKurz(beginn: string): string {
	const ende = wochenEnde(beginn);
	return beginn.slice(5, 7) === ende.slice(5, 7)
		? `${Number(beginn.slice(8, 10))}.–${tagKurz(ende)}`
		: `${tagKurz(beginn)} – ${tagKurz(ende)}`;
}

/** „Elias ist 4× dran“ bzw. „Elias ist im Plan nicht mehr dran.“ */
export function dranSatz(name: string, anzahl: number): string {
	return anzahl ? `${name} ist ${anzahl}× dran` : `${name} ist im Plan nicht mehr dran.`;
}
