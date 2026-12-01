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
 * - Feste Teams je Plan, die sich abwechseln und mit jedem neuen Plan neu
 *   gebildet werden, wie im bisherigen Papierplan (E-P9-10).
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
	/**
	 * Noch kein fixer Mini, läuft aber schon mit (Entscheidung 14.11.2026): zählt
	 * nicht zu den 5 einer Woche, kommt ins Team der Geschwister, sonst reihum
	 * in ein Team.
	 */
	inVorbereitung?: boolean;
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
	/**
	 * P9f2c (Plan nachträglich ändern): eingefrorene Team-Nummer. Wird gesetzt,
	 * sobald eine Ausgabe nachträglich geändert wird, damit vergangene und
	 * künftige Wochen dieselben Nummern behalten (`teamNummern`).
	 */
	team?: number;
};

/**
 * Eine Ausgabe des Plans (Rework P9c, Spez. §4): alles, was mit einem
 * „Veröffentlichen“ dazukam. Eine Woche gehört zu der Ausgabe, in deren
 * Zeitraum ihr `beginn` liegt; Ausgaben überlappen nie.
 */
export type Ausgabe = {
	id: string;
	/** Der erste Sonntag (ISO-Tag). */
	beginn: string;
	/** Der letzte Samstag (ISO-Tag). */
	ende: string;
	/** Nur gesetzt, wenn die Leitung den automatischen Titel geändert hat. */
	titel?: string;
	/** Kurzer Gruß der Leitung auf dem Titelblatt, höchstens 140 Zeichen. */
	gruss?: string;
};

/** Ein Gottesdienst aus dem Kalender (P9a: Feiertage stehen wie am Papierplan rot in der Woche). */
export type Gottesdienst = { id: string; start: string; titel: string; feiertag?: boolean };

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

/**
 * P9f2b (Review Block 3 W1/W2, Task 15): eine Vertretung, die nicht mehr gilt
 * (z. B. durch einen Abschied), bleibt als Geschichte im Archiv. `betrifft`
 * sagt, wessen Teil zurückgenommen wurde: die Abmeldung (`von`) oder die
 * Übernahme (`uebernimmt`). `zurueckgenommen` ist lokale Zeit.
 */
export type ZurueckgenommeneVertretung = Vertretung & {
	zurueckgenommen: string;
	betrifft: 'von' | 'uebernimmt';
};

export type WochenHinweis =
	'zu-wenige' | 'kein-obermini' | 'groesser-als-geplant' | 'mehr-als-geplant';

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

/**
 * Die Gottesdienste einer Dienstwoche, zeitlich geordnet. Generisch, damit
 * zusätzliche Felder (Ort, Hinweis) für die Ansicht erhalten bleiben (P9a).
 */
export function gottesdiensteDerWoche<G extends Gottesdienst>(
	gottesdienste: readonly G[],
	beginn: string
): G[] {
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
	// Minis in Vorbereitung zählen bei der Größe nicht mit.
	const fix = minis.filter((m) => !m.inVorbereitung);
	const eingeteilt = woche.minis.filter((id) => fix.some((m) => m.id === id));
	const mindestens = Math.min(MINDESTENS_JE_WOCHE, fix.length);
	if (eingeteilt.length < mindestens) hinweise.push('zu-wenige');
	const oberminis = minis.filter((m) => m.obermini);
	if (oberminis.length > 0 && !woche.minis.some((id) => oberminis.some((o) => o.id === id)))
		hinweise.push('kein-obermini');
	if (eingeteilt.length > Math.max(ziel, MINDESTENS_JE_WOCHE)) {
		// Geschwister als Grund nur nennen, wenn wirklich mehrere aus einer Familie dabei sind.
		const familien = eingeteilt
			.map((id) => fix.find((m) => m.id === id)?.familie)
			.filter((f): f is string => !!f);
		const geschwister = familien.some((f, i) => familien.indexOf(f) !== i);
		hinweise.push(geschwister ? 'groesser-als-geplant' : 'mehr-als-geplant');
	}
	return hinweise;
}

export const hinweisText: Record<WochenHinweis, string> = {
	'zu-wenige': 'Weniger als 5 Minis',
	'kein-obermini': 'Kein Obermini dabei',
	'groesser-als-geplant': 'Größer als geplant, weil Geschwister zusammenbleiben',
	'mehr-als-geplant': 'Mehr Minis als geplant'
};

/** „1 Mini“ bzw. „5 Minis“ (nie „1 Minis“). */
export const minisZahl = (n: number): string => (n === 1 ? '1 Mini' : `${n} Minis`);

/**
 * Wie viele fixe Minis Team `t` haben soll, wenn `fixe` Minis auf `teams`
 * Teams aufgeteilt werden (wie in `teamsBilden`): gleich viele, der Rest der
 * Reihe nach ab dem ersten Team einer mehr.
 */
export function teamZielGroesse(fixe: number, teams: number, t: number): number {
	if (teams <= 0) return fixe;
	return Math.floor(fixe / teams) + (t < fixe % teams ? 1 : 0);
}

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

export type Vorschlag = {
	wochen: Dienstwoche[];
	hinweise: Record<string, WochenHinweis[]>;
	/** Die Teams dieses Plans, in der Reihenfolge, in der sie dran sind. */
	teams: string[][];
};

/**
 * Feste Teams für einen Plan (Entscheidung 14.11.2026, wie im bisherigen
 * Papierplan): Für die zwei bis drei Monate eines Plans bleiben die Teams
 * gleich und wechseln sich Woche für Woche ab; mit jedem neuen Plan werden
 * sie neu gebildet. So viele Teams, dass jedes mindestens 5 Minis hat; wer
 * beim Teilen übrig bleibt, kommt der Reihe nach als Sechste dazu.
 *
 * Gerecht über die Pläne hinweg: Wer bisher am seltensten dran war (bei
 * Gleichstand am längsten nicht), kommt in die Teams, die zuerst dran sind.
 * Gezählt werden nur Dienstwochen, keine Vertretungen. Oberminis werden
 * zuerst reihum verteilt, Geschwister bleiben in einem Team.
 *
 * P9f1 (Spez. §2): Mit `zaehlung` (Dienste je Mini aus `einsaetze`, also wer
 * wirklich da war) ersetzt diese die Zählung der Wochen; „zuletzt dran“
 * kommt weiter aus `bisher`. Ohne `zaehlung` bleibt alles wie bisher.
 */
export function teamsBilden(
	alleMinis: readonly Mini[],
	bisher: readonly Dienstwoche[] = [],
	zaehlung?: ReadonlyMap<string, number>
): string[][] {
	// Die Teams entstehen aus den fixen Minis; wer in Vorbereitung ist, kommt danach dazu.
	const minis = alleMinis.filter((m) => !m.inVorbereitung);
	const neue = alleMinis.filter((m) => m.inVorbereitung);
	if (minis.length === 0) return neue.length ? [neue.map((m) => m.id)] : [];
	const geordnet = [...bisher].sort((a, b) => a.beginn.localeCompare(b.beginn));
	const einsaetze = new Map<string, number>(minis.map((m) => [m.id, 0]));
	const zuletzt = new Map<string, number>(minis.map((m) => [m.id, -1]));
	geordnet.forEach((w, n) => {
		for (const id of w.minis) {
			if (!einsaetze.has(id)) continue;
			einsaetze.set(id, (einsaetze.get(id) ?? 0) + 1);
			zuletzt.set(id, n);
		}
	});
	if (zaehlung) for (const m of minis) einsaetze.set(m.id, zaehlung.get(m.id) ?? 0);
	const reihenfolge = new Map(minis.map((m, n) => [m.id, n]));
	const wert = (e: Einheit, f: (id: string) => number) =>
		e.minis.reduce((summe, m) => summe + f(m.id), 0) / e.minis.length;
	const nachBedarf = (a: Einheit, b: Einheit) =>
		wert(a, (id) => einsaetze.get(id) ?? 0) - wert(b, (id) => einsaetze.get(id) ?? 0) ||
		wert(a, (id) => zuletzt.get(id) ?? -1) - wert(b, (id) => zuletzt.get(id) ?? -1) ||
		(reihenfolge.get(a.minis[0].id) ?? 0) - (reihenfolge.get(b.minis[0].id) ?? 0);

	const anzahl = Math.max(1, Math.floor(minis.length / MINDESTENS_JE_WOCHE));
	const teams: Einheit[][] = Array.from({ length: anzahl }, () => []);
	const groesse = (t: Einheit[]) => t.reduce((summe, e) => summe + e.minis.length, 0);
	const ziel = (t: number) => teamZielGroesse(minis.length, anzahl, t);

	const alle = einheiten(minis).sort(nachBedarf);
	// Oberminis zuerst reihum, damit möglichst jedes Team einen hat.
	const mitObermini = alle.filter((e) => e.minis.some((m) => m.obermini));
	mitObermini.forEach((e, n) => teams[n % anzahl].push(e));
	// Dann Team für Team auffüllen: die mit dem größten Bedarf kommen zuerst dran.
	const uebrig = alle.filter((e) => !mitObermini.includes(e));
	for (let t = 0; t < anzahl; t++) {
		for (const e of [...uebrig]) {
			if (groesse(teams[t]) >= ziel(t)) break;
			if (groesse(teams[t]) + e.minis.length <= ziel(t)) {
				teams[t].push(e);
				uebrig.splice(uebrig.indexOf(e), 1);
			}
		}
	}
	// Was nirgends genau passt (Geschwister), kommt ins kleinste Team, nie getrennt.
	for (const e of uebrig)
		teams.reduce((klein, t) => (groesse(t) < groesse(klein) ? t : klein)).push(e);

	const fertig = teams.map((t) =>
		t
			.flatMap((e) => e.minis.map((m) => m.id))
			.sort((a, b) => (reihenfolge.get(a) ?? 0) - (reihenfolge.get(b) ?? 0))
	);
	// In Vorbereitung: ins Team der Geschwister, sonst reihum, hinten angestellt.
	let reihum = 0;
	for (const m of neue) {
		const beiGeschwistern = m.familie
			? fertig.find((t) =>
					t.some((id) => alleMinis.find((x) => x.id === id)?.familie === m.familie)
				)
			: undefined;
		(beiGeschwistern ?? fertig[reihum++ % fertig.length]).push(m.id);
	}
	return fertig;
}

/**
 * Vorschlag für die nächsten Wochen: Die Teams aus `teamsBilden` wechseln
 * sich ab. Er ändert nie bestehende Wochen (`bisher`), sondern schließt
 * hinten an: Die erste neue Woche folgt auf die letzte bestehende bzw.
 * beginnt in der Woche von `ab`. Wer in einer Woche verhindert ist, fehlt
 * nur in dieser Woche; fällt ein Team dadurch unter 5 oder verliert seinen
 * Obermini, steht ein Hinweis bei der Woche.
 * P9f2b §2.3: Mit `ferienWochen` (Wochenbeginne) wählt `teamReihenfolge` das
 * Startteam; `teams` kommt in dieser Reihenfolge zurück, damit `teamJeWoche`
 * (`dran++ % teams.length`) ohne Änderung stimmt.
 */
export function vorschlag(eingabe: {
	minis: readonly Mini[];
	zeitraeume?: readonly Zeitraum[];
	bisher?: readonly Dienstwoche[];
	ab: string;
	wochen?: number;
	/** Tage in Wochen, in denen alle gebeten sind (z. B. '2026-12-24'). */
	alleWochen?: readonly string[];
	/** P9f1: Dienste je Mini aus `einsaetze`, an `teamsBilden` durchgereicht. */
	zaehlung?: ReadonlyMap<string, number>;
	/** P9f2b: Wochenbeginne, die Ferienwochen sind. */
	ferienWochen?: ReadonlySet<string>;
	/** P9f2b: Ferienwochen je Mini in früheren Plänen (letzte 12 Monate). */
	ferienBisher?: ReadonlyMap<string, number>;
}): Vorschlag {
	const { minis, zeitraeume = [], bisher = [], ab, wochen = WOCHEN_VORAUS } = eingabe;
	const fuerAlle = new Set((eingabe.alleWochen ?? []).map(wochenBeginn));
	const letzte = [...bisher].sort((a, b) => a.beginn.localeCompare(b.beginn)).at(-1);
	const erste = letzte ? tagPlus(letzte.beginn, 7) : wochenBeginn(ab);
	const start = erste < wochenBeginn(ab) ? wochenBeginn(ab) : erste;

	const gebildet = teamsBilden(minis, bisher, eingabe.zaehlung);
	const beginne = Array.from({ length: wochen }, (_, n) => tagPlus(start, 7 * n)).filter(
		(b) => !fuerAlle.has(b)
	);
	const reihe = teamReihenfolge({
		teams: gebildet,
		wochen: beginne,
		ferienWochen: eingabe.ferienWochen ?? new Set(),
		ferienBisher: eingabe.ferienBisher
	});
	const teams = reihe.map((i) => gebildet[i]);
	const groesstes = Math.max(MINDESTENS_JE_WOCHE, ...teams.map((t) => t.length));
	const ergebnis: Dienstwoche[] = [];
	const hinweise: Record<string, WochenHinweis[]> = {};
	let dran = 0;

	for (let n = 0; n < wochen; n++) {
		const beginn = tagPlus(start, 7 * n);
		// Woche für alle: keine Einteilung, die Reihe der Teams läuft danach weiter.
		if (fuerAlle.has(beginn)) {
			ergebnis.push({ id: `dw-${beginn}`, beginn, minis: [], veroeffentlicht: false, alle: true });
			continue;
		}
		const team = teams.length ? teams[dran++ % teams.length] : [];
		const woche: Dienstwoche = {
			id: `dw-${beginn}`,
			beginn,
			minis: team.filter((id) => !verhindertInWoche(zeitraeume, id, beginn)),
			veroeffentlicht: false
		};
		ergebnis.push(woche);
		const gefunden = wochenHinweise(woche, minis, groesstes);
		if (gefunden.length) hinweise[woche.id] = gefunden;
	}
	return { wochen: ergebnis, hinweise, teams };
}

/**
 * Welches Team in welcher Reihenfolge dran ist (P9f2b §2.3): `r[k]` ist der
 * Index (in `teams`) des Teams auf Platz k; danach geht es im Wechsel weiter.
 * `wochen` sind die Wochenbeginne des Plans ohne Wochen für alle. Der strikte
 * Wechsel bleibt (User 20.11.): Gesucht wird nur unter den Drehungen, also
 * welches Team anfängt:
 * (1) kleinste Spanne der Ferienwochen je Team, (2) bei Gleichstand weniger
 * Ferienwochen für Teams mit mehr `ferienBisher` (Durchschnitt der
 * Mitglieder), (3) sonst die bisherige Reihenfolge (nur echte Verbesserung
 * ersetzt sie). Hinweis: Weil die Teams strikt im Wechsel dran sind, ist
 * die Spanne (1) für alle Drehungen gleich; sie steht hier, damit die
 * Regel vollständig bleibt, falls sich der Wechsel einmal ändert.
 */
export function teamReihenfolge(e: {
	teams: readonly (readonly string[])[];
	wochen: readonly string[];
	ferienWochen: ReadonlySet<string>;
	ferienBisher?: ReadonlyMap<string, number>;
}): number[] {
	const n = e.teams.length;
	const gleich = Array.from({ length: n }, (_, i) => i);
	const ferien = e.wochen.map((b) => e.ferienWochen.has(b));
	if (n < 2 || !ferien.some(Boolean)) return gleich;
	const schnitt = e.teams.map((t) =>
		t.length ? t.reduce((s, id) => s + (e.ferienBisher?.get(id) ?? 0), 0) / t.length : 0
	);
	const bewerten = (p: readonly number[]) => {
		const last: number[] = new Array(n).fill(0);
		ferien.forEach((ja, i) => {
			if (ja) last[p[i % n]]++;
		});
		return {
			spanne: Math.max(...last) - Math.min(...last),
			gewicht: last.reduce((s, l, t) => s + l * schnitt[t], 0)
		};
	};
	let beste = gleich;
	let wert = bewerten(gleich);
	for (let d = 1; d < n; d++) {
		const p = gleich.map((i) => (i + d) % n);
		const w = bewerten(p);
		if (w.spanne < wert.spanne || (w.spanne === wert.spanne && w.gewicht < wert.gewicht - 1e-9)) {
			beste = p;
			wert = w;
		}
	}
	return beste;
}

/** Ferienwochen je Team im Entwurf (Index = Team); Wochen für alle zählen nicht. */
export function ferienLast(
	teamJeWoche: Readonly<Record<string, number>>,
	wochen: readonly Pick<Dienstwoche, 'id' | 'beginn' | 'alle'>[],
	ferienWochen: ReadonlySet<string>,
	teams: number
): number[] {
	const last: number[] = new Array(Math.max(0, teams)).fill(0);
	for (const w of wochen) {
		const t = teamJeWoche[w.id];
		if (w.alle || t === undefined || !ferienWochen.has(w.beginn) || t >= last.length) continue;
		last[t]++;
	}
	return last;
}

export type FerienHinweis = { team: number; ferien: number; von: number };

/** Weiches Kriterium (§2.3): mehr als ceil(Ferienwochen / Teams) → Hinweis. */
export function ferienHinweise(last: readonly number[]): FerienHinweis[] {
	const von = last.reduce((s, x) => s + x, 0);
	if (!last.length || !von) return [];
	const fair = Math.ceil(von / last.length);
	return last.flatMap((ferien, team) => (ferien > fair ? [{ team, ferien, von }] : []));
}

/** 'Team 2 hat 3 von 4 Ferienwochen' */
export const ferienHinweisText = (h: FerienHinweis): string =>
	`Team ${h.team + 1} hat ${h.ferien} von ${h.von} Ferienwochen`;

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
	if (eingabe.vertretung.uebernimmt || eingabe.vertretung.bestaetigt) return false;
	return uebernahmeMoeglich(eingabe);
}

/**
 * Kann dieser Mini bei diesem Gottesdienst einspringen, unabhängig davon, ob
 * die Vertretung schon vergeben ist (P9a-Fix W1; auch für das Bestätigen):
 * nicht, wer selbst nicht kann, wer bei dem Gottesdienst schon dient, an dem
 * Tag verhindert ist oder beim selben Gottesdienst schon eine andere
 * Vertretung übernimmt bzw. sich abgemeldet hat.
 */
export function uebernahmeMoeglich(eingabe: {
	vertretung: Vertretung;
	miniId: string;
	woche: Dienstwoche;
	gottesdienst: Gottesdienst;
	vertretungen: readonly Vertretung[];
	zeitraeume?: readonly Zeitraum[];
}): boolean {
	const { vertretung, miniId, woche, gottesdienst, vertretungen, zeitraeume = [] } = eingabe;
	if (vertretung.von === miniId) return false;
	const andere = vertretungen.filter((v) => v.id !== vertretung.id);
	if (dientBei(woche, gottesdienst.id, andere).includes(miniId)) return false;
	if (
		andere.some(
			(v) =>
				v.dienstwocheId === woche.id &&
				v.gottesdienstId === gottesdienst.id &&
				(v.uebernimmt === miniId || v.von === miniId)
		)
	)
		return false;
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

/**
 * Team-Nummer je Dienstwoche (Rework P9f2b §0b.2): Veröffentlichte Wochen
 * speichern kein Team. Innerhalb der übergebenen Wochen (der Aufrufer gibt
 * eine Ausgabe, `wochenDerAusgabe`) bekommen Wochen mit gleicher Minis-Menge
 * dieselbe Nummer, in der Reihenfolge des ersten Auftretens (nach `beginn`),
 * ab 1. Wochen für alle und leere Wochen bekommen keine Nummer. Eine von
 * Hand veränderte Woche bekommt dadurch eine eigene, höhere Nummer.
 * P9f2c: Eine eingefrorene Nummer (`team`) gilt vor der berechneten und ist
 * reserviert; leere Wochen zählen auch eingefroren nicht als Team.
 */
export function teamNummern(wochen: readonly Dienstwoche[]): Map<string, number> {
	const nummern = new Map<string, number>();
	const teams = new Map<string, number>();
	const sortiert = [...wochen]
		.filter((w) => !w.alle && w.minis.length > 0)
		.sort((a, b) => a.beginn.localeCompare(b.beginn));
	const schluessel = (w: Dienstwoche) => [...w.minis].sort().join('|');
	// Eingefrorene Nummern zuerst: Sie sind vergeben, neue Teams zählen dahinter
	// weiter (sonst bekäme eine geänderte Woche wieder „Team 1“).
	const vergeben = new Set<number>();
	for (const w of sortiert) {
		if (w.team === undefined) continue;
		nummern.set(w.id, w.team);
		vergeben.add(w.team);
		if (!teams.has(schluessel(w))) teams.set(schluessel(w), w.team);
	}
	let naechste = 1;
	for (const w of sortiert) {
		if (w.team !== undefined) continue;
		const k = schluessel(w);
		if (!teams.has(k)) {
			while (vergeben.has(naechste)) naechste++;
			teams.set(k, naechste);
			vergeben.add(naechste);
		}
		nummern.set(w.id, teams.get(k)!);
	}
	return nummern;
}
