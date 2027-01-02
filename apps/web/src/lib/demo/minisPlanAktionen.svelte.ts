/**
 * Plan führen in der Testversion (Rework P9b, Spez.
 * docs/archiv/specs/2026-11-15-rework-p9b-minis-design.md §2/§3):
 * Entwurf erstellen und umstellen, veröffentlichen, Merkmale der Minis und
 * von Hand verbundene Geschwister. Jede Aktion prüft selbst, ob das
 * angemeldete Konto den Plan führen darf (`darfPlanFuehren`: Leitungsansicht
 * und Minis-Verantwortliche bzw. Verwaltung).
 *
 * Veröffentlichte Wochen ändert hier nichts: Veröffentlichen hängt nur hinten
 * an (Brief §12.2). Bei Erfolg kommt eine `Umkehr` zurück, sonst `null`.
 */
import { neueKennung } from '../kennung';
import {
	ersatzMeldungen,
	ferienHinweise,
	ferienLast,
	tagPlus,
	wochenEnde,
	vorschlag,
	wochenBeginn,
	teamZielGroesse,
	WOCHEN_VORAUS,
	wochenHinweise,
	type Ausgabe,
	type Dienstwoche,
	type FerienHinweis,
	type WochenHinweis
} from '../minis/dienstwochen';
import { ferienBisher, ferienWochen, istFerienwoche } from '../minis/ferien';
import { archivGrenze, GRUSS_MAX, TITEL_MAX, wochenDerAusgabe } from '../minis/katalog';
import { ausgabeTitel } from '../minis/kirchenjahr';
import type { MerkmalAenderung } from '../minis/verlauf';
import { entwurfsWochen, tagLang, type MiniMerkmale, type MinisEntwurf } from './minis';
import {
	alleGottesdienste,
	alleMinis,
	darfPlanFuehren,
	jetztLokal,
	planZeitraeume
} from './minisAktionen.svelte';
import { dienstZaehlungJetzt } from './minisAnwesenheit.svelte';
import {
	demo,
	familienKennungenDerGruppe,
	melden as glockeMelden,
	type Umkehr
} from './zustand.svelte';

/** Wie viele Wochen ein Plan haben darf (Spez. §2). */
export const WOCHEN_MIN = 4;
export const WOCHEN_MAX = WOCHEN_VORAUS;

const istTag = (tag: string) => /^\d{4}-\d{2}-\d{2}$/.test(tag) && !isNaN(Date.parse(tag));

const veroeffentlichte = () => demo.dienstwochen.filter((w) => w.veroeffentlicht);

/**
 * Der früheste erste Sonntag eines neuen Plans: die Woche nach der letzten
 * veröffentlichten, aber nie eine schon laufende Woche.
 */
export function fruehesterStart(): string {
	const letzte = veroeffentlichte()
		.map((w) => w.beginn)
		.sort()
		.at(-1);
	const naechste = tagPlus(wochenBeginn(jetztLokal().slice(0, 10)), 7);
	const nachPlan = letzte ? tagPlus(letzte, 7) : naechste;
	return nachPlan > naechste ? nachPlan : naechste;
}

/** P9f2b: Ferienwochen je Mini in veröffentlichten Wochen der letzten 12 Monate. */
export function ferienBisherJetzt(): Map<string, number> {
	const heute = jetztLokal().slice(0, 10);
	return ferienBisher(veroeffentlichte(), demo.minisFerien, archivGrenze(heute), heute);
}

/** P9f2b: Ist die Woche ab `beginn` eine Ferienwoche (mindestens 4 Ferientage)? */
export const istFerienwocheJetzt = (beginn: string): boolean =>
	istFerienwoche(demo.minisFerien, beginn);

/** Team-Hinweise im Entwurf (§2.3): wer mehr als den fairen Anteil an Ferienwochen hat. */
export function entwurfFerienHinweise(): FerienHinweis[] {
	const e = demo.minisEntwurf;
	if (!e) return [];
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- frischer Wert, kein Zustand
	const ferien = new Set(
		e.wochen.filter((w) => istFerienwocheJetzt(w.beginn)).map((w) => w.beginn)
	);
	return ferienHinweise(ferienLast(e.teamJeWoche, e.wochen, ferien, e.teams.length));
}

/** Tage mit Feiertags-Gottesdiensten am 24./25.12.: Diese Wochen sind „für alle“. */
function weihnachtsTage(): string[] {
	return alleGottesdienste()
		.filter((g) => g.feiertag && ['12-24', '12-25'].includes(g.start.slice(5, 10)))
		.map((g) => g.start.slice(0, 10));
}

const kopie = (e: MinisEntwurf | null) => (e ? ($state.snapshot(e) as MinisEntwurf) : null);

/** Obermini/in Vorbereitung aller Minis, wie sie gerade sind. */
function merkmaleJetzt(): Record<string, MiniMerkmale> {
	const stand: Record<string, MiniMerkmale> = {};
	for (const m of alleMinis()) {
		const mm: MiniMerkmale = {};
		if (m.obermini) mm.obermini = true;
		if (m.inVorbereitung) mm.inVorbereitung = true;
		stand[m.id] = mm;
	}
	return stand;
}

export type EntwurfAbweichungen = {
	/** Fixe Minis, die in keinem Team stehen (z. B. neu eingetragen): sperrt das Veröffentlichen. */
	ohneTeam: string[];
	/** IDs in den Teams, die keine Minis mehr sind: sperrt das Veröffentlichen. */
	keinMini: string[];
	/** Geschwister, die inzwischen in verschiedenen Teams stehen. */
	getrennt: string[][];
	/** Minis, bei denen sich Obermini bzw. „in Vorbereitung“ geändert hat. */
	merkmale: string[];
};

/**
 * Was sich bei den Minis seit dem Vorschlag geändert hat (die Teams sind im
 * Entwurf eingefroren). Ohne Entwurf ist alles leer.
 */
export function entwurfAbweichungen(): EntwurfAbweichungen {
	const leer: EntwurfAbweichungen = { ohneTeam: [], keinMini: [], getrennt: [], merkmale: [] };
	const e = demo.minisEntwurf;
	if (!e) return leer;
	const minis = alleMinis();
	const imTeam = e.teams.flat();
	const ohneTeam = minis
		.filter((m) => !m.inVorbereitung && !imTeam.includes(m.id))
		.map((m) => m.id);
	const keinMini = [...imTeam, ...e.wochen.flatMap((w) => w.minis)]
		.filter((id) => !minis.some((m) => m.id === id))
		.filter((id, i, a) => a.indexOf(id) === i);
	const einmal = <T>(x: T, i: number, a: readonly T[]) => a.indexOf(x) === i;
	const familien = minis
		.map((m) => m.familie)
		.filter((f): f is string => !!f)
		.filter(einmal);
	const getrennt = familien
		.map((f) => minis.filter((m) => m.familie === f && imTeam.includes(m.id)).map((m) => m.id))
		.filter(
			(ids) => ids.map((id) => e.teams.findIndex((t) => t.includes(id))).filter(einmal).length > 1
		);
	const vorher = e.merkmale;
	const merkmale = vorher
		? minis
				.filter((m) => m.id in vorher)
				.filter(
					(m) =>
						!!vorher[m.id].obermini !== !!m.obermini ||
						!!vorher[m.id].inVorbereitung !== !!m.inVorbereitung
				)
				.map((m) => m.id)
		: [];
	return { ohneTeam, keinMini, getrennt, merkmale };
}

/** Wochen-Hinweise im Entwurf: Ziel ist die Größe des Teams, das in der Woche dran ist. */
export function entwurfsHinweise(w: Pick<Dienstwoche, 'id' | 'minis' | 'alle'>): WochenHinweis[] {
	const e = demo.minisEntwurf;
	if (!e || w.alle) return [];
	const minis = alleMinis();
	const fixe = minis.filter((m) => !m.inVorbereitung).length;
	// Eigene Auswahl ohne Team (z. B. aus einer Woche für alle): das größte Team als Maß.
	const t = e.teamJeWoche[w.id] ?? 0;
	return wochenHinweise(w, minis, teamZielGroesse(fixe, e.teams.length, t));
}

/**
 * Vorschlag erstellen (bzw. neu vorschlagen): Teams aus `teamsBilden`
 * (gerecht nach den Diensten der letzten 12 Monate, P9f1), Wochen aus `vorschlag`, ab dem
 * Sonntag der Woche von `ab`. Ein bestehender Entwurf wird ersetzt; die
 * Umkehr stellt ihn wieder her.
 */
export function entwurfErstellen(ab: string, anzahl: number = WOCHEN_MAX): Umkehr | null {
	if (!darfPlanFuehren()) return null;
	if (!Number.isInteger(anzahl) || anzahl < WOCHEN_MIN || anzahl > WOCHEN_MAX) return null;
	if (!istTag(ab)) return null;
	const start = wochenBeginn(ab);
	if (start < fruehesterStart()) return null;

	const v = vorschlag({
		minis: alleMinis(),
		zeitraeume: planZeitraeume(),
		bisher: veroeffentlichte(),
		ab: start,
		wochen: anzahl,
		alleWochen: weihnachtsTage(),
		// P9f1 (Spez. §2): gerecht nach dem, wer wirklich da war (letzte 12 Monate).
		zaehlung: dienstZaehlungJetzt(),
		// P9f2b §2.3: Startteam so, dass Ferienwochen gerecht verteilt sind.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- frischer Wert, kein Zustand
		ferienWochen: new Set(
			ferienWochen(demo.minisFerien, start, tagPlus(start, 7 * anzahl - 1)).map((w) => w.beginn)
		),
		ferienBisher: ferienBisherJetzt()
	});
	// Welches Team in welcher Woche dran ist, wie in `vorschlag`: Wochen für alle zählen nicht.
	const teamJeWoche: Record<string, number> = {};
	let dran = 0;
	for (const w of v.wochen)
		if (!w.alle && v.teams.length) teamJeWoche[w.id] = dran++ % v.teams.length;

	const vorher = kopie(demo.minisEntwurf);
	const id = neueKennung('entwurf');
	demo.minisEntwurf = {
		id,
		ab: v.wochen[0]?.beginn ?? start,
		anzahl,
		teams: v.teams,
		wochen: v.wochen,
		teamJeWoche,
		angepasst: [],
		merkmale: merkmaleJetzt()
	};
	return () => {
		if (demo.minisEntwurf?.id === id) demo.minisEntwurf = vorher;
	};
}

/**
 * Den Entwurf verwerfen, samt Titel und Gruß aus der Vorschau. Die Umkehr
 * holt beides zurück, solange kein neuer Entwurf entstanden ist.
 */
export function entwurfVerwerfen(): Umkehr | null {
	if (!darfPlanFuehren() || !demo.minisEntwurf) return null;
	const weg = kopie(demo.minisEntwurf);
	const wegText = { ...demo.minisEntwurfText };
	demo.minisEntwurf = null;
	demo.minisEntwurfText = {};
	return () => {
		if (demo.minisEntwurf) return;
		demo.minisEntwurf = weg;
		demo.minisEntwurfText = wegText;
	};
}

const stand = (e: MinisEntwurf | null) => JSON.stringify(kopie(e));

/**
 * Änderung am Entwurf mit Umkehr: stellt Teams, Wochen und Anpassungen
 * wieder her, aber nur, solange der Entwurf seither unverändert ist. Sonst
 * würde ein altes „Rückgängig“ spätere Änderungen still mit zurücknehmen.
 */
function amEntwurf(aendern: (e: MinisEntwurf) => boolean): Umkehr | null {
	const e = demo.minisEntwurf;
	if (!darfPlanFuehren() || !e) return null;
	const vorher = kopie(e)!;
	if (!aendern(e)) return null;
	const nachher = stand(e);
	return () => {
		if (demo.minisEntwurf && stand(demo.minisEntwurf) === nachher) demo.minisEntwurf = vorher;
	};
}

/** Die Geschwister eines Minis (gleiche Familie), ihn selbst eingeschlossen. */
export function geschwisterVon(kindId: string): string[] {
	const minis = alleMinis();
	const ich = minis.find((m) => m.id === kindId);
	if (!ich) return [];
	return ich.familie ? minis.filter((m) => m.familie === ich.familie).map((m) => m.id) : [kindId];
}

/**
 * Einen Mini in ein anderes Team verschieben; Geschwister wandern mit
 * (Spez. §2). Danach werden die Wochen des Entwurfs aus den Teams neu
 * berechnet, von Hand angepasste bleiben.
 */
export function miniInTeamVerschieben(kindId: string, team: number): Umkehr | null {
	return amEntwurf((e) => {
		if (!Number.isInteger(team) || team < 0 || team >= e.teams.length) return false;
		const wandern = geschwisterVon(kindId);
		if (wandern.length === 0) return false;
		if (wandern.every((id) => e.teams[team].includes(id))) return false;
		const teams = e.teams.map((t) => t.filter((id) => !wandern.includes(id)));
		teams[team].push(...wandern);
		e.teams = teams;
		e.wochen = entwurfsWochen(e, planZeitraeume());
		return true;
	});
}

/**
 * Eine Woche des Entwurfs von Hand anpassen (Spez. §2): eigene Auswahl oder
 * „Woche für alle“. Die Woche trägt danach die Marke „angepasst“ und bleibt
 * beim Verschieben in den Teams, wie sie ist.
 */
export function wocheAnpassen(
	wocheId: string,
	minis: readonly string[],
	alle: boolean
): Umkehr | null {
	return amEntwurf((e) => {
		const index = e.wochen.findIndex((w) => w.id === wocheId);
		if (index < 0) return false;
		const bekannt = alleMinis().map((m) => m.id);
		const auswahl = alle
			? []
			: minis.filter((id, i) => bekannt.includes(id) && minis.indexOf(id) === i);
		const alt = e.wochen[index];
		const neu: Dienstwoche = {
			id: alt.id,
			beginn: alt.beginn,
			minis: auswahl,
			veroeffentlicht: false
		};
		if (alle) neu.alle = true;
		e.wochen[index] = neu;
		if (!e.angepasst.includes(wocheId)) e.angepasst.push(wocheId);
		return true;
	});
}

/** Titel und Gruß einer Ausgabe, wie sie gespeichert werden (P9c, Spez. §4). */
export type Beschriftung = { titel?: string; gruss?: string };

/**
 * Titel und Gruß prüfen und aufbereiten: getrimmt; ein Titel gleich dem
 * automatischen bleibt leer (dann folgt er dem Kirchenjahr); ein leerer Gruß
 * entfällt. Ein zu langer Titel oder Gruß gilt nicht (`null`).
 */
function beschriftungAus(b: Beschriftung, beginnTage: string[]): Beschriftung | null {
	const titel = (b.titel ?? '').trim();
	const gruss = (b.gruss ?? '').trim();
	if (titel.length > TITEL_MAX || gruss.length > GRUSS_MAX) return null;
	const ergebnis: Beschriftung = {};
	if (titel && titel !== ausgabeTitel(beginnTage)) ergebnis.titel = titel;
	if (gruss) ergebnis.gruss = gruss;
	return ergebnis;
}

/**
 * Den Entwurf veröffentlichen (Spez. §2): Die Wochen kommen mit
 * `veroeffentlicht: true` hinten an den Plan, die Minis-Familien bekommen
 * eine Meldung in der Glocke, der Entwurf ist danach leer. Ohne Umkehr:
 * Was Familien schon sehen, verschwindet nicht still wieder.
 *
 * P9c: Dazu entsteht die Ausgabe mit Titel und Gruß aus der Vorschau.
 */
export function planVeroeffentlichen(beschriftung: Beschriftung = {}): boolean {
	const e = demo.minisEntwurf;
	if (!darfPlanFuehren() || !e || e.wochen.length === 0) return false;
	const text = beschriftungAus(
		beschriftung,
		e.wochen.map((w) => w.beginn)
	);
	if (!text) return false;
	const letzte = veroeffentlichte()
		.map((w) => w.beginn)
		.sort()
		.at(-1);
	if (letzte && e.wochen.some((w) => w.beginn <= letzte)) return false;
	if (e.wochen.some((w) => demo.dienstwochen.some((x) => x.id === w.id))) return false;
	// Teams passen nicht mehr zu den Minis: erst neu vorschlagen (Fix-Runde, offener Punkt b).
	const abweichung = entwurfAbweichungen();
	if (abweichung.ohneTeam.length || abweichung.keinMini.length) return false;
	// Zeiträume, die seit dem Vorschlag dazugekommen sind, gelten auch hier (E-P9-5).
	const neu: Dienstwoche[] = entwurfsWochen(e, planZeitraeume()).map((w) => ({
		id: w.id,
		beginn: w.beginn,
		minis: [...w.minis],
		veroeffentlicht: true,
		...(w.alle ? { alle: true } : {})
	}));
	demo.dienstwochen.push(...neu);
	const beginnTage = neu.map((w) => w.beginn).sort();
	demo.ausgaben.push({
		id: neueKennung('ausgabe'),
		beginn: beginnTage[0],
		ende: wochenEnde(beginnTage[beginnTage.length - 1]),
		...text
	});
	// Von Hand angepasste Wochen können Minis enthalten, die laut Zeitraum nicht
	// können: Für sie entsteht wie beim Eintragen eines Zeitraums „braucht Ersatz“.
	const gottesdienste = alleGottesdienste();
	const jetzt = jetztLokal();
	for (const zeitraum of demo.zeitraeume) {
		const meldungen = ersatzMeldungen({
			zeitraum,
			wochen: neu,
			gottesdienste,
			vertretungen: demo.vertretungen,
			jetzt
		});
		for (const m of meldungen)
			if (!demo.vertretungen.some((v) => v.id === m.id)) demo.vertretungen.push(m);
	}
	demo.minisEntwurf = null;
	demo.minisEntwurfText = {};
	glockeMelden({
		id: `minisplan:${neu[0].beginn}`,
		art: 'minis',
		text: `Neuer Minis-Plan ab ${tagLang(neu[0].beginn)}`,
		pfad: '/minis',
		an: familienKennungenDerGruppe('minis')
	});
	return true;
}

/**
 * Titel und Gruß für den Entwurf merken (P9c, Vorschau im Reiter „Neu“),
 * bis zum Veröffentlichen. Ohne Umkehr: Es ist nur Text in einem Feld.
 */
export function entwurfTextSetzen(b: Beschriftung): boolean {
	if (!darfPlanFuehren() || !demo.minisEntwurf) return false;
	if ((b.titel ?? '').trim().length > TITEL_MAX) return false;
	if ((b.gruss ?? '').trim().length > GRUSS_MAX) return false;
	demo.minisEntwurfText = { titel: b.titel ?? '', gruss: b.gruss ?? '' };
	return true;
}

/**
 * Titel und Gruß einer veröffentlichten Ausgabe ändern (P9c, Spez. §4): nur
 * wer den Plan führt. Leerer Titel heißt automatischer Titel. Die Umkehr
 * greift nur, solange die Ausgabe seither unverändert ist.
 */
export function ausgabeBeschriften(id: string, b: Beschriftung): Umkehr | null {
	if (!darfPlanFuehren()) return null;
	const a = demo.ausgaben.find((x) => x.id === id);
	if (!a) return null;
	const beginnTage = wochenDerAusgabe(a, demo.dienstwochen).map((w) => w.beginn);
	const text = beschriftungAus(b, beginnTage);
	if (!text) return null;
	const vorher: Ausgabe = { ...a };
	const neu: Ausgabe = { id: a.id, beginn: a.beginn, ende: a.ende, ...text };
	const standVon = (x: Ausgabe) => JSON.stringify([x.titel ?? '', x.gruss ?? '']);
	if (standVon(neu) === standVon(vorher)) return null;
	const ersetzen = (x: Ausgabe) => {
		const i = demo.ausgaben.findIndex((y) => y.id === id);
		if (i >= 0) demo.ausgaben[i] = x;
	};
	ersetzen(neu);
	const nachher = standVon(neu);
	return () => {
		const jetzt = demo.ausgaben.find((x) => x.id === id);
		if (jetzt && standVon(jetzt) === nachher) ersetzen(vorher);
	};
}

/** P9f2b: nur die beiden Schalter; Gewand (und später Abschied) haben eigene Aktionen. */
export type Merkmal = 'obermini' | 'inVorbereitung';

/**
 * Obermini bzw. „in Vorbereitung“ an- oder ausschalten (Spez. §3). Beides
 * zugleich geht nicht: Wer in Vorbereitung ist, kann kein Obermini sein.
 */
export function merkmalSetzen(kindId: string, merkmal: Merkmal, wert: boolean): Umkehr | null {
	if (!darfPlanFuehren() || !alleMinis().some((m) => m.id === kindId)) return null;
	const alt: MiniMerkmale = { ...(demo.minisMerkmale[kindId] ?? {}) };
	if (!!alt[merkmal] === wert) return null;
	const anderes: Merkmal = merkmal === 'obermini' ? 'inVorbereitung' : 'obermini';
	if (wert && alt[anderes]) return null;
	const neu: MiniMerkmale = { ...alt };
	if (wert) neu[merkmal] = true;
	else delete neu[merkmal];
	// Der Führerschein gilt nur bis zur Aufnahme (Entscheidung 0046).
	if (merkmal === 'inVorbereitung' && !wert) delete neu.kann;
	merkmaleSchreiben(kindId, neu);
	// P9f2b §4.1: mit Datum für den Verlauf.
	const eintrag: MerkmalAenderung = {
		id: neueKennung('mv'),
		miniId: kindId,
		am: jetztLokal(),
		art: merkmal,
		wert
	};
	demo.minisMerkmalVerlauf.push(eintrag);
	// Nur zurück, solange seither niemand die Merkmale weiter geändert hat (wie bei den Familien).
	const nachher = JSON.stringify(demo.minisMerkmale);
	return () => {
		if (JSON.stringify(demo.minisMerkmale) !== nachher) return;
		merkmaleSchreiben(kindId, alt);
		const i = demo.minisMerkmalVerlauf.findLastIndex((x) => x.id === eintrag.id);
		if (i >= 0) demo.minisMerkmalVerlauf.splice(i, 1);
	};
}

/** Merkmale eines Minis schreiben; ganz leere Einträge fallen weg (P9f2b: Gewand bleibt). */
export function merkmaleSchreiben(kindId: string, m: MiniMerkmale): void {
	const alle = { ...demo.minisMerkmale };
	const gesetzt = Object.values(m).some((x) => x !== undefined);
	if (gesetzt) alle[kindId] = { ...m };
	else delete alle[kindId];
	demo.minisMerkmale = alle;
}

/** Ist der Mini von Hand mit Geschwistern verbunden (und nicht nur über das Eltern-Konto)? */
export const handVerbunden = (kindId: string): boolean => !!demo.minisFamilien[kindId];

/** Umkehr für Hand-Familien: nur, solange niemand sie inzwischen weiter geändert hat. */
function familienUmkehr(vorher: Record<string, string>): Umkehr {
	const nachher = JSON.stringify(demo.minisFamilien);
	return () => {
		if (JSON.stringify(demo.minisFamilien) === nachher) demo.minisFamilien = vorher;
	};
}

/**
 * Zwei Minis ohne gemeinsames Konto als Geschwister verbinden (Spez. §3):
 * Sie dienen dann im selben Team. Ist einer schon von Hand verbunden, kommt
 * der andere in diese Familie dazu.
 */
export function geschwisterVerbinden(a: string, b: string): Umkehr | null {
	if (!darfPlanFuehren() || a === b) return null;
	const minis = alleMinis();
	const ma = minis.find((m) => m.id === a);
	const mb = minis.find((m) => m.id === b);
	if (!ma || !mb) return null;
	if (ma.familie && ma.familie === mb.familie) return null;
	const vorher = { ...demo.minisFamilien };
	const neu = { ...vorher };
	const [ha, hb] = [neu[a], neu[b]];
	if (ha && hb) for (const [k, h] of Object.entries(neu)) if (h === hb) neu[k] = ha;
	if (ha && !hb) neu[b] = ha;
	if (!ha && hb) neu[a] = hb;
	if (!ha && !hb) neu[a] = neu[b] = neueKennung('hf');
	demo.minisFamilien = neu;
	return familienUmkehr(vorher);
}

/**
 * Eine Hand-Verbindung lösen. Über das Eltern-Konto verbundene Geschwister
 * bleiben verbunden (das regelt das Konto, nicht die Leitung). Bleibt in der
 * Hand-Familie nur noch einer übrig, entfällt sie ganz.
 */
export function geschwisterLoesen(kindId: string): Umkehr | null {
	if (!darfPlanFuehren() || !handVerbunden(kindId)) return null;
	const vorher = { ...demo.minisFamilien };
	const neu = { ...vorher };
	const h = neu[kindId];
	delete neu[kindId];
	const rest = Object.keys(neu).filter((k) => neu[k] === h);
	if (rest.length < 2) for (const k of rest) delete neu[k];
	demo.minisFamilien = neu;
	return familienUmkehr(vorher);
}
