/**
 * Wer war da, Gerechtigkeit und Vertretungsvorschläge (Rework P9f1, Spez.
 * docs/superpowers/specs/2026-11-17-rework-p9f1-minis-leitung-design.md):
 * reine Logik ohne Zustand und ohne Oberfläche. `jetzt` kommt immer von außen
 * als lokale Zeit „JJJJ-MM-TTTHH:MM“ (wie die Startzeiten im Kalender).
 *
 * - Abgehakt wird je Gottesdienst einer veröffentlichten Woche, ab seinem
 *   Beginn (Spez. §1). Die Leitung kann das im ganzen Archivzeitraum, der
 *   eingeteilte Obermini bis 7 Tage danach und nur, solange es noch keine
 *   Erfassung gibt (E-P9f-2).
 * - Gezählt werden die vergangenen Gottesdienste der letzten 12 Monate
 *   (Spez. §2). Wo abgehakt ist, zählt, wer da war; sonst, wer laut
 *   `dientBei` eingeteilt war. Wochen für alle zählen nur mit Erfassung.
 *
 * Personen stehen überall mit ihrer ID, nie mit dem Vornamen.
 */
import {
	dientBei,
	gottesdiensteDerWoche,
	kannMelden,
	tagPlus,
	uebernahmeMoeglich,
	type Dienstwoche,
	type Gottesdienst,
	type Mini,
	type Vertretung,
	type Zeitraum
} from './dienstwochen';
import { archivGrenze } from './katalog';

/** Wer bei einem Gottesdienst da war (Spez. §1). Höchstens einer je Gottesdienst. */
export type MinisAnwesenheit = {
	gottesdienstId: string;
	dienstwocheId: string;
	/** Wer da war, auch wer nicht eingeteilt war, aber trotzdem gedient hat. */
	da: string[];
	erfasstVon: 'leitung' | 'obermini';
	/** ISO-Zeit. */
	erfasstAm: string;
};

/** Der Obermini kann bis so viele Tage nach dem Beginn abhaken (Spez. §1). */
export const ABHAKEN_TAGE = 7;

const tagVon = (iso: string) => iso.slice(0, 10);

/**
 * Liegt der Gottesdienst im Fenster zum Abhaken? Ab seinem Beginn bis zum
 * Ende des 7. Tags danach (ganze Tage, einschließlich). So gibt es an jedem
 * Tag eine Woche zurück, auch wenn zwischen zwei Gottesdiensten 7 Tage und
 * ein paar Stunden liegen.
 */
export function imAbhakFenster(g: Pick<Gottesdienst, 'start'>, jetzt: string): boolean {
	return !kannMelden(g, jetzt) && tagVon(jetzt) <= tagPlus(tagVon(g.start), ABHAKEN_TAGE);
}

/** Die Erfassung eines Gottesdienstes, falls es eine gibt. */
export function erfassungVon(
	anwesenheiten: readonly MinisAnwesenheit[],
	gottesdienstId: string
): MinisAnwesenheit | undefined {
	return anwesenheiten.find((a) => a.gottesdienstId === gottesdienstId);
}

/** Wer laut Plan dient: in Wochen für alle niemand eigens (dann stehen alle zur Wahl). */
export const eingeteiltBei = (
	woche: Dienstwoche,
	gottesdienstId: string,
	vertretungen: readonly Vertretung[]
): string[] => (woche.alle ? [] : dientBei(woche, gottesdienstId, vertretungen));

/** Wer abhaken möchte: die Leitung oder ein Konto, das für diese Oberminis handeln darf. */
export type Abhaker = { art: 'leitung' } | { art: 'obermini'; oberminis: readonly string[] };

/**
 * Darf abgehakt werden (Spez. §1, E-P9f-2)? Nur bei einem Gottesdienst
 * einer veröffentlichten Woche, in der er liegt, und erst ab seinem Beginn.
 * - Leitung: solange der Gottesdienst im Archivzeitraum (12 Monate) liegt.
 * - Obermini: Einer der Oberminis dient laut `dientBei` bei diesem
 *   Gottesdienst, es ist im Fenster von 7 Tagen und noch nicht erfasst. In
 *   Wochen für alle ist niemand eigens eingeteilt, also nie.
 */
export function darfAbhaken(e: {
	wer: Abhaker;
	woche: Dienstwoche;
	gottesdienst: Gottesdienst;
	vertretungen: readonly Vertretung[];
	anwesenheiten: readonly MinisAnwesenheit[];
	jetzt: string;
}): boolean {
	const { wer, woche, gottesdienst: g, vertretungen, anwesenheiten, jetzt } = e;
	if (!woche.veroeffentlicht) return false;
	if (!gottesdiensteDerWoche([g], woche.beginn).length) return false;
	if (kannMelden(g, jetzt)) return false;
	if (wer.art === 'leitung') return tagVon(g.start) >= archivGrenze(tagVon(jetzt));
	if (!imAbhakFenster(g, jetzt) || erfassungVon(anwesenheiten, g.id)) return false;
	const dienen = eingeteiltBei(woche, g.id, vertretungen);
	return wer.oberminis.some((id) => dienen.includes(id));
}

/** Ein Gottesdienst, der noch auf „Wer war da?“ wartet. */
export type ZuErfassen<G extends Gottesdienst = Gottesdienst> = {
	woche: Dienstwoche;
	gottesdienst: G;
};

/**
 * „Wer war da?“ für „Bitte erledigen“ (Spez. §1): jeder Gottesdienst einer
 * veröffentlichten Woche im Fenster von 7 Tagen, der noch nicht erfasst ist,
 * nach Beginn. Ältere stauen sich dort nicht an.
 */
export function zuErfassen<G extends Gottesdienst>(e: {
	wochen: readonly Dienstwoche[];
	gottesdienste: readonly G[];
	anwesenheiten: readonly MinisAnwesenheit[];
	jetzt: string;
}): ZuErfassen<G>[] {
	return e.wochen
		.filter((w) => w.veroeffentlicht)
		.flatMap((woche) =>
			gottesdiensteDerWoche(e.gottesdienste, woche.beginn)
				.filter((g) => imAbhakFenster(g, e.jetzt) && !erfassungVon(e.anwesenheiten, g.id))
				.map((gottesdienst) => ({ woche, gottesdienst }))
		)
		.sort((a, b) => a.gottesdienst.start.localeCompare(b.gottesdienst.start));
}

/** Zählung je Mini (Spez. §2). */
export type Einsatz = {
	/** Dienste: erfasst und da, oder nicht erfasst und eingeteilt. */
	da: number;
	/** Erfasst, eingeteilt, aber nicht da. */
	nichtDa: number;
	/** Wie viele der gezählten Gottesdienste erfasst sind. */
	erfasst: number;
};

/**
 * Einsätze der letzten 12 Monate je Mini (Spez. §2): alle vergangenen
 * Gottesdienste veröffentlichter Wochen ab der Archivgrenze (bzw. ab `seit`). Minis ohne
 * Einsatz fehlen in der Karte (Wert 0). Dazu zählen bestätigte Extra-Dienste
 * (P9f2a), sofern ihr Beginn vorbei ist.
 */
export function einsaetze(e: {
	wochen: readonly Dienstwoche[];
	gottesdienste: readonly Gottesdienst[];
	vertretungen: readonly Vertretung[];
	anwesenheiten: readonly MinisAnwesenheit[];
	jetzt: string;
	extraDienste?: readonly { start: string; minis: readonly string[] }[];
	/** P9f2b: ab diesem Tag (ISO) statt der Archivgrenze; '0000-01-01' zählt alles. */
	seit?: string;
}): Map<string, Einsatz> {
	const grenze = e.seit ?? archivGrenze(tagVon(e.jetzt));
	const zaehlung = new Map<string, Einsatz>();
	const von = (id: string): Einsatz => {
		let z = zaehlung.get(id);
		if (!z) zaehlung.set(id, (z = { da: 0, nichtDa: 0, erfasst: 0 }));
		return z;
	};
	for (const woche of e.wochen) {
		if (!woche.veroeffentlicht) continue;
		for (const g of gottesdiensteDerWoche(e.gottesdienste, woche.beginn)) {
			if (kannMelden(g, e.jetzt) || tagVon(g.start) < grenze) continue;
			const eingeteilt = eingeteiltBei(woche, g.id, e.vertretungen);
			const erfassung = erfassungVon(e.anwesenheiten, g.id);
			if (!erfassung) {
				for (const id of eingeteilt) von(id).da++;
				continue;
			}
			const da = new Set(erfassung.da);
			for (const id of da) {
				von(id).da++;
				von(id).erfasst++;
			}
			for (const id of eingeteilt)
				if (!da.has(id)) {
					von(id).nichtDa++;
					von(id).erfasst++;
				}
		}
	}
	// P9f2a (Spez. §3.4): bestätigte Extra-Dienste, deren Beginn vorbei ist.
	for (const x of e.extraDienste ?? []) {
		if (kannMelden(x, e.jetzt) || tagVon(x.start) < grenze) continue;
		for (const id of x.minis) von(id).da++;
	}
	return zaehlung;
}

/** Nur die Dienste je Mini, z. B. für `teamsBilden` (Spez. §2). */
export function dienstZaehlung(z: ReadonlyMap<string, Einsatz>): Map<string, number> {
	return new Map([...z].map(([id, x]) => [id, x.da]));
}

/** Durchschnitt der Dienste über die fixen Minis (ohne „in Vorbereitung“). */
export function durchschnitt(
	zaehlung: ReadonlyMap<string, number>,
	minis: readonly Mini[]
): number {
	const fix = minis.filter((m) => !m.inVorbereitung);
	if (!fix.length) return 0;
	return fix.reduce((summe, m) => summe + (zaehlung.get(m.id) ?? 0), 0) / fix.length;
}

/** Wie oft jemand im Vergleich dran war (Spez. §2): unter 75 % bzw. über 125 % des Schnitts. */
export type Vergleich = 'seltener' | 'schnitt' | 'oefter';

export function vergleich(dienste: number, schnitt: number): Vergleich {
	if (schnitt <= 0) return 'schnitt';
	if (dienste < schnitt * 0.75) return 'seltener';
	if (dienste > schnitt * 1.25) return 'oefter';
	return 'schnitt';
}

export const vergleichWort: Record<Vergleich, string> = {
	seltener: 'seltener dran',
	schnitt: 'im Schnitt',
	oefter: 'öfter dran'
};

/** „1 Dienst“ bzw. „6 Dienste“. */
export const diensteText = (n: number): string => (n === 1 ? '1 Dienst' : `${n} Dienste`);

/** „12 Dienste in 12 Monaten“ (Reiter „Minis“). */
export const diensteJahrText = (n: number): string => `${diensteText(n)} in 12 Monaten`;

/** „2× nicht da“ (hier in TS, weil `.svelte`-Dateien das Zeichen × nicht tragen). */
export const nichtDaText = (n: number): string => `${n}× nicht da`;

/** „seltener dran · 6 Dienste“: Begründung eines Vorschlags (Spez. §3). */
export const vorschlagGrund = (v: { vergleich: Vergleich; dienste: number }): string =>
	`${vergleichWort[v.vergleich]} · ${diensteText(v.dienste)}`;

export type Vorschlag = { miniId: string; dienste: number; vergleich: Vergleich };

/**
 * Bis zu drei Vorschläge für eine Vertretung (Spez. §3), in dieser Reihenfolge:
 * 1. nur, wer laut `uebernahmeMoeglich` einspringen kann (und fix ist, nicht
 *    in Vorbereitung),
 * 2. die wenigsten Dienste,
 * 3. wer in der Woche davor und danach nicht eingeteilt ist,
 * 4. der Name.
 */
export function vertretungsVorschlaege(e: {
	vertretung: Vertretung;
	minis: readonly Mini[];
	woche: Dienstwoche;
	gottesdienst: Gottesdienst;
	vertretungen: readonly Vertretung[];
	zeitraeume?: readonly Zeitraum[];
	/** Die veröffentlichten Wochen, für „davor und danach“. */
	wochen: readonly Dienstwoche[];
	zaehlung: ReadonlyMap<string, number>;
	anzahl?: number;
}): Vorschlag[] {
	const { minis, woche, zaehlung, anzahl = 3 } = e;
	const nachbarn = e.wochen.filter(
		(w) =>
			w.veroeffentlicht &&
			(w.beginn === tagPlus(woche.beginn, -7) || w.beginn === tagPlus(woche.beginn, 7))
	);
	const nebenan = (id: string) => (nachbarn.some((w) => w.minis.includes(id)) ? 1 : 0);
	const schnitt = durchschnitt(zaehlung, minis);
	return minis
		.filter(
			(m) =>
				!m.inVorbereitung &&
				uebernahmeMoeglich({
					vertretung: e.vertretung,
					miniId: m.id,
					woche,
					gottesdienst: e.gottesdienst,
					vertretungen: e.vertretungen,
					zeitraeume: e.zeitraeume
				})
		)
		.sort(
			(a, b) =>
				(zaehlung.get(a.id) ?? 0) - (zaehlung.get(b.id) ?? 0) ||
				nebenan(a.id) - nebenan(b.id) ||
				a.name.localeCompare(b.name, 'de')
		)
		.slice(0, anzahl)
		.map((m) => {
			const dienste = zaehlung.get(m.id) ?? 0;
			return { miniId: m.id, dienste, vergleich: vergleich(dienste, schnitt) };
		});
}
