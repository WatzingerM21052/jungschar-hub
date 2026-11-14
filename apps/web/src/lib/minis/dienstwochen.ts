/**
 * Minis nach Dienstwochen (Rework P9, Brief §12, Entscheidung E5): reine Logik
 * ohne Zustand und ohne Oberfläche. Der Plan teilt nur ein, wer in welcher
 * Dienstwoche (Sonntag bis Samstag) dran ist, nie liturgische Aufgaben.
 *
 * Entscheidungen des Projektinitiators vom 13./14.11.2026
 * (docs/superpowers/specs/2026-11-14-rework-p9-minis-entscheidungen.md):
 * - Zur Woche gehören ihre Gottesdienste aus dem Kalender (E-P9-1).
 * - „Ich kann nicht“ und Vertretung gelten je Gottesdienst, mit Bestätigung
 *   durch die Minis-Verantwortlichen; die können auch selbst jemanden
 *   eintragen (E-P9-2, Restfrage 2). Melden geht bis zum Beginn (Restfrage 1).
 * - Obermini ist ein Merkmal, Geschwister teilen eine Familie (E-P9-3).
 * - Mindestens 5 je Woche inklusive Oberminis, der Rest der Reihe nach als
 *   Sechste; Regelverstöße sind Hinweise, nie stilles Trennen (E-P9-4,
 *   Restfrage 3). Für die Verteilung zählen nur Dienstwochen (Restfrage 4).
 * - Zeiträume „kann nicht“ gelten jederzeit; trifft einer einen
 *   veröffentlichten Dienst, entsteht automatisch eine Ersatz-Meldung (E-P9-5).
 *
 * Personen stehen überall mit ihrer ID, nie mit dem Vornamen (Restrisiko aus
 * P0, audit.md §3.1).
 */

export type Mini = {
	id: string;
	name: string;
	/** Von den Minis-Verantwortlichen gesetzt und wieder entfernt. */
	obermini: boolean;
	/** Gemeinsames Familienkonto bzw. von Hand verbunden: Geschwister dienen zusammen. */
	familie?: string;
};

/** Wann ein Mini nicht kann: ganze Tage, beide Grenzen eingeschlossen (ISO-Tage). */
export type Zeitraum = { miniId: string; von: string; bis: string };

export type Dienstwoche = {
	id: string;
	/** Der Sonntag, mit dem die Woche beginnt (ISO-Tag). */
	beginn: string;
	minis: string[];
	veroeffentlicht: boolean;
	/**
	 * Woche, in der alle Minis gebeten sind zu kommen (z. B. Weihnachten, so im
	 * bisherigen Papierplan): niemand wird eigens eingeteilt, `minis` bleibt leer.
	 */
	alle?: boolean;
};

/** Ein Gottesdienst aus dem Kalender. */
export type Gottesdienst = { id: string; start: string; titel: string };

export type Vertretung = {
	id: string;
	dienstwocheId: string;
	gottesdienstId: string;
	/** Wer nicht kann. */
	von: string;
	/** Wer einspringen möchte bzw. von den Verantwortlichen eingetragen wurde. */
	uebernimmt?: string;
	/** Erst mit der Bestätigung der Minis-Verantwortlichen ändert sich der Plan. */
	bestaetigt: boolean;
	/** Aus einem Zeitraum „kann nicht“ entstanden, nicht von Hand gemeldet. */
	automatisch?: boolean;
};

export type WochenHinweis = 'zu-wenige' | 'kein-obermini' | 'groesser-als-geplant';

export const MINDESTENS_JE_WOCHE = 5;
export const WOCHEN_VORAUS = 13;

const tagVon = (iso: string) => iso.slice(0, 10);

function datum(tag: string): Date {
	return new Date(tag + 'T12:00');
}
function alsTag(d: Date): string {
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const t = String(d.getDate()).padStart(2, '0');
	return `${d.getFullYear()}-${m}-${t}`;
}
export function tagPlus(tag: string, tage: number): string {
	const d = datum(tag);
	d.setDate(d.getDate() + tage);
	return alsTag(d);
}

/** Der Sonntag, mit dem die Dienstwoche dieses Tags beginnt. */
export function wochenBeginn(tag: string): string {
	return tagPlus(tagVon(tag), -datum(tagVon(tag)).getDay());
}

/** Der Samstag, mit dem die Dienstwoche endet. */
export const wochenEnde = (beginn: string): string => tagPlus(beginn, 6);

/** Die Gottesdienste einer Dienstwoche, zeitlich geordnet. */
export function gottesdiensteDerWoche(
	gottesdienste: readonly Gottesdienst[],
	beginn: string
): Gottesdienst[] {
	const ende = wochenEnde(beginn);
	return gottesdienste
		.filter((g) => tagVon(g.start) >= beginn && tagVon(g.start) <= ende)
		.sort((a, b) => a.start.localeCompare(b.start));
}

/** Kann der Mini an diesem Tag nicht? */
export function verhindertAm(
	zeitraeume: readonly Zeitraum[],
	miniId: string,
	tag: string
): boolean {
	return zeitraeume.some((z) => z.miniId === miniId && z.von <= tag && tag <= z.bis);
}

/** Überschneidet sich ein Zeitraum des Minis mit der Dienstwoche? */
export function verhindertInWoche(
	zeitraeume: readonly Zeitraum[],
	miniId: string,
	beginn: string
): boolean {
	const ende = wochenEnde(beginn);
	return zeitraeume.some((z) => z.miniId === miniId && z.von <= ende && beginn <= z.bis);
}

/**
 * Wie viele Minis eine Woche bekommen soll: 5, und wer beim Teilen durch 5
 * übrig bleibt, kommt der Reihe nach als sechste Person dazu. Mit weniger als
 * 5 Minis sind immer alle dran.
 */
export function zielGroesse(anzahlMinis: number, wochenNummer: number): number {
	if (anzahlMinis <= MINDESTENS_JE_WOCHE) return anzahlMinis;
	const zyklus = Math.floor(anzahlMinis / MINDESTENS_JE_WOCHE);
	const rest = anzahlMinis % MINDESTENS_JE_WOCHE;
	return MINDESTENS_JE_WOCHE + (wochenNummer % zyklus < rest ? 1 : 0);
}

/** Was an einer Woche nicht zu den Regeln passt. Hinweise, keine Sperre. */
export function wochenHinweise(
	woche: Pick<Dienstwoche, 'minis'>,
	minis: readonly Mini[],
	ziel: number = MINDESTENS_JE_WOCHE
): WochenHinweis[] {
	const hinweise: WochenHinweis[] = [];
	const mindestens = Math.min(MINDESTENS_JE_WOCHE, minis.length);
	if (woche.minis.length < mindestens) hinweise.push('zu-wenige');
	const oberminis = minis.filter((m) => m.obermini);
	if (oberminis.length > 0 && !woche.minis.some((id) => oberminis.some((o) => o.id === id)))
		hinweise.push('kein-obermini');
	if (woche.minis.length > Math.max(ziel, MINDESTENS_JE_WOCHE))
		hinweise.push('groesser-als-geplant');
	return hinweise;
}

export const hinweisText: Record<WochenHinweis, string> = {
	'zu-wenige': 'Weniger als 5 Minis',
	'kein-obermini': 'Kein Obermini dabei',
	'groesser-als-geplant': 'Größer als geplant, weil Geschwister zusammenbleiben'
};

type Einheit = { minis: Mini[] };

/** Geschwister bilden eine Einheit, alle anderen stehen allein. Reihenfolge wie `minis`. */
function einheiten(minis: readonly Mini[]): Einheit[] {
	const liste: Einheit[] = [];
	const jeFamilie = new Map<string, Einheit>();
	for (const m of minis) {
		if (!m.familie) {
			liste.push({ minis: [m] });
			continue;
		}
		const vorhanden = jeFamilie.get(m.familie);
		if (vorhanden) vorhanden.minis.push(m);
		else {
			const neu = { minis: [m] };
			jeFamilie.set(m.familie, neu);
			liste.push(neu);
		}
	}
	return liste;
}

export type Vorschlag = { wochen: Dienstwoche[]; hinweise: Record<string, WochenHinweis[]> };

/**
 * Vorschlag für die nächsten Wochen. Er ändert nie bestehende Wochen
 * (`bisher`), sondern schließt hinten an: Die erste neue Woche folgt auf die
 * letzte bestehende bzw. beginnt in der Woche von `ab`.
 *
 * Gerecht heißt hier: Wer bisher am seltensten dran war, kommt zuerst, bei
 * Gleichstand wer am längsten nicht dran war. Gezählt werden nur
 * Dienstwochen, keine Vertretungen. Geschwister kommen gemeinsam; wer in
 * einer Woche verhindert ist, wird für sie nicht eingeteilt.
 */
export function vorschlag(eingabe: {
	minis: readonly Mini[];
	zeitraeume?: readonly Zeitraum[];
	bisher?: readonly Dienstwoche[];
	ab: string;
	wochen?: number;
	/** Tage in Wochen, in denen alle gebeten sind (z. B. '2026-12-24'). */
	alleWochen?: readonly string[];
}): Vorschlag {
	const { minis, zeitraeume = [], bisher = [], ab, wochen = WOCHEN_VORAUS } = eingabe;
	const fuerAlle = new Set((eingabe.alleWochen ?? []).map(wochenBeginn));
	const geordnet = [...bisher].sort((a, b) => a.beginn.localeCompare(b.beginn));
	const letzte = geordnet.at(-1);
	const erste = letzte ? tagPlus(letzte.beginn, 7) : wochenBeginn(ab);
	const start = erste < wochenBeginn(ab) ? wochenBeginn(ab) : erste;

	// Stand je Mini: wie oft dran, und in welcher Woche zuletzt (fortlaufend gezählt).
	const einsaetze = new Map<string, number>(minis.map((m) => [m.id, 0]));
	const zuletzt = new Map<string, number>(minis.map((m) => [m.id, -1]));
	geordnet.forEach((w, i) => {
		for (const id of w.minis) {
			if (!einsaetze.has(id)) continue;
			einsaetze.set(id, (einsaetze.get(id) ?? 0) + 1);
			zuletzt.set(id, i);
		}
	});

	const ergebnis: Dienstwoche[] = [];
	const hinweise: Record<string, WochenHinweis[]> = {};
	const reihenfolge = new Map(minis.map((m, i) => [m.id, i]));

	for (let n = 0; n < wochen; n++) {
		const beginn = tagPlus(start, 7 * n);
		const nummer = geordnet.length + n;
		const ziel = zielGroesse(minis.length, nummer);
		// Woche für alle: keine Einteilung, sie zählt für niemanden als Einsatz.
		if (fuerAlle.has(beginn)) {
			ergebnis.push({ id: `dw-${beginn}`, beginn, minis: [], veroeffentlicht: false, alle: true });
			continue;
		}

		// Wer kann: Verhinderte fallen für diese Woche aus ihrer Einheit.
		const frei = einheiten(minis)
			.map((e) => ({
				minis: e.minis.filter((m) => !verhindertInWoche(zeitraeume, m.id, beginn))
			}))
			.filter((e) => e.minis.length > 0);
		const wert = (e: Einheit, f: (id: string) => number) =>
			e.minis.reduce((summe, m) => summe + f(m.id), 0) / e.minis.length;
		frei.sort(
			(a, b) =>
				wert(a, (id) => einsaetze.get(id) ?? 0) - wert(b, (id) => einsaetze.get(id) ?? 0) ||
				wert(a, (id) => zuletzt.get(id) ?? -1) - wert(b, (id) => zuletzt.get(id) ?? -1) ||
				(reihenfolge.get(a.minis[0].id) ?? 0) - (reihenfolge.get(b.minis[0].id) ?? 0)
		);

		const gewaehlt: Einheit[] = [];
		const groesse = () => gewaehlt.reduce((summe, e) => summe + e.minis.length, 0);
		const nehmen = (e: Einheit) => {
			gewaehlt.push(e);
			frei.splice(frei.indexOf(e), 1);
		};
		// Zuerst ein Obermini, damit keine Woche ohne bleibt.
		const mitObermini = frei.find((e) => e.minis.some((m) => m.obermini));
		if (mitObermini) nehmen(mitObermini);
		// Dann auffüllen, ohne das Ziel zu überschreiten …
		for (const e of [...frei]) {
			if (groesse() >= ziel) break;
			if (groesse() + e.minis.length <= ziel) nehmen(e);
		}
		// … und wenn es sonst nicht reicht, lieber eine Woche größer als Geschwister trennen.
		while (groesse() < ziel && frei.length > 0) nehmen(frei[0]);

		const ids = gewaehlt
			.flatMap((e) => e.minis.map((m) => m.id))
			.sort((a, b) => (reihenfolge.get(a) ?? 0) - (reihenfolge.get(b) ?? 0));
		for (const id of ids) {
			einsaetze.set(id, (einsaetze.get(id) ?? 0) + 1);
			zuletzt.set(id, nummer);
		}
		const woche: Dienstwoche = { id: `dw-${beginn}`, beginn, minis: ids, veroeffentlicht: false };
		ergebnis.push(woche);
		const gefunden = wochenHinweise(woche, minis, ziel);
		if (gefunden.length) hinweise[woche.id] = gefunden;
	}
	return { wochen: ergebnis, hinweise };
}

/** Melden geht bis zum Beginn des Gottesdienstes (`jetzt` als ISO-Zeit). */
export const kannMelden = (g: Pick<Gottesdienst, 'start'>, jetzt: string): boolean =>
	jetzt < g.start;

/** Weniger als 24 Stunden vorher: zusätzlich direkt die Verantwortlichen verständigen. */
export function kurzfristig(g: Pick<Gottesdienst, 'start'>, jetzt: string): boolean {
	const stunden = (new Date(g.start).getTime() - new Date(jetzt).getTime()) / 3_600_000;
	return stunden >= 0 && stunden < 24;
}

/** Wer bei einem Gottesdienst tatsächlich dient: die Woche, mit bestätigten Vertretungen. */
export function dientBei(
	woche: Dienstwoche,
	gottesdienstId: string,
	vertretungen: readonly Vertretung[]
): string[] {
	const bestaetigt = vertretungen.filter(
		(v) =>
			v.dienstwocheId === woche.id &&
			v.gottesdienstId === gottesdienstId &&
			v.bestaetigt &&
			v.uebernimmt
	);
	const raus = new Set(bestaetigt.map((v) => v.von));
	return [
		...woche.minis.filter((id) => !raus.has(id)),
		...bestaetigt.map((v) => v.uebernimmt as string)
	];
}

/**
 * Darf dieser Mini die Vertretung übernehmen? Nicht, wer selbst nicht kann,
 * wer bei dem Gottesdienst schon dient oder an dem Tag verhindert ist, und
 * nicht, wenn schon jemand eingetragen ist.
 */
export function darfUebernehmen(eingabe: {
	vertretung: Vertretung;
	miniId: string;
	woche: Dienstwoche;
	gottesdienst: Gottesdienst;
	vertretungen: readonly Vertretung[];
	zeitraeume?: readonly Zeitraum[];
}): boolean {
	const { vertretung, miniId, woche, gottesdienst, vertretungen, zeitraeume = [] } = eingabe;
	if (vertretung.uebernimmt || vertretung.bestaetigt) return false;
	if (vertretung.von === miniId) return false;
	if (dientBei(woche, gottesdienst.id, vertretungen).includes(miniId)) return false;
	return !verhindertAm(zeitraeume, miniId, tagVon(gottesdienst.start));
}

/**
 * Ein Zeitraum „kann nicht“ trifft veröffentlichte Dienste: Für jeden
 * betroffenen, noch nicht vergangenen Gottesdienst entsteht eine Meldung
 * „braucht Ersatz“, außer es gibt für ihn schon eine.
 */
export function ersatzMeldungen(eingabe: {
	zeitraum: Zeitraum;
	wochen: readonly Dienstwoche[];
	gottesdienste: readonly Gottesdienst[];
	vertretungen: readonly Vertretung[];
	jetzt: string;
}): Vertretung[] {
	const { zeitraum, wochen, gottesdienste, vertretungen, jetzt } = eingabe;
	return wochen
		.filter((w) => w.veroeffentlicht && w.minis.includes(zeitraum.miniId))
		.flatMap((w) =>
			gottesdiensteDerWoche(gottesdienste, w.beginn)
				.filter(
					(g) =>
						kannMelden(g, jetzt) &&
						verhindertAm([zeitraum], zeitraum.miniId, tagVon(g.start)) &&
						!vertretungen.some(
							(v) =>
								v.dienstwocheId === w.id && v.gottesdienstId === g.id && v.von === zeitraum.miniId
						)
				)
				.map((g) => ({
					id: `v-${w.id}-${g.id}-${zeitraum.miniId}`,
					dienstwocheId: w.id,
					gottesdienstId: g.id,
					von: zeitraum.miniId,
					bestaetigt: false,
					automatisch: true
				}))
		);
}
