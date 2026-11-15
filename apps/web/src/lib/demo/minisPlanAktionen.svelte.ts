/**
 * Plan führen in der Testversion (Rework P9b, Spez.
 * docs/superpowers/specs/2026-11-15-rework-p9b-minis-design.md §2/§3):
 * Entwurf erstellen und umstellen, veröffentlichen, Merkmale der Minis und
 * von Hand verbundene Geschwister. Jede Aktion prüft selbst, ob das
 * angemeldete Konto den Plan führen darf (`darfPlanFuehren`: Leitungsansicht
 * und Minis-Verantwortliche bzw. Verwaltung).
 *
 * Veröffentlichte Wochen ändert hier nichts: Veröffentlichen hängt nur hinten
 * an (Brief §12.2). Bei Erfolg kommt eine `Umkehr` zurück, sonst `null`.
 */
import {
	tagPlus,
	vorschlag,
	wochenBeginn,
	WOCHEN_VORAUS,
	type Dienstwoche
} from '../minis/dienstwochen';
import { entwurfsWochen, tagLang, type MiniMerkmale, type MinisEntwurf } from './minis';
import { alleGottesdienste, alleMinis, darfPlanFuehren, jetztLokal } from './minisAktionen.svelte';
import {
	demo,
	familienKennungenDerGruppe,
	melden as glockeMelden,
	neueId,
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

/** Tage mit Feiertags-Gottesdiensten am 24./25.12.: Diese Wochen sind „für alle“. */
function weihnachtsTage(): string[] {
	return alleGottesdienste()
		.filter((g) => g.feiertag && ['12-24', '12-25'].includes(g.start.slice(5, 10)))
		.map((g) => g.start.slice(0, 10));
}

const kopie = (e: MinisEntwurf | null) => (e ? ($state.snapshot(e) as MinisEntwurf) : null);

/**
 * Vorschlag erstellen (bzw. neu vorschlagen): Teams aus `teamsBilden`
 * (gerecht nach den bisherigen Dienstwochen), Wochen aus `vorschlag`, ab dem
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
		zeitraeume: demo.zeitraeume,
		bisher: veroeffentlichte(),
		ab: start,
		wochen: anzahl,
		alleWochen: weihnachtsTage()
	});
	// Welches Team in welcher Woche dran ist, wie in `vorschlag`: Wochen für alle zählen nicht.
	const teamJeWoche: Record<string, number> = {};
	let dran = 0;
	for (const w of v.wochen)
		if (!w.alle && v.teams.length) teamJeWoche[w.id] = dran++ % v.teams.length;

	const vorher = kopie(demo.minisEntwurf);
	const id = neueId('entwurf');
	demo.minisEntwurf = {
		id,
		ab: v.wochen[0]?.beginn ?? start,
		anzahl,
		teams: v.teams,
		wochen: v.wochen,
		teamJeWoche,
		angepasst: []
	};
	return () => {
		if (demo.minisEntwurf?.id === id) demo.minisEntwurf = vorher;
	};
}

/** Den Entwurf verwerfen. Die Umkehr holt ihn zurück, solange kein neuer entstanden ist. */
export function entwurfVerwerfen(): Umkehr | null {
	if (!darfPlanFuehren() || !demo.minisEntwurf) return null;
	const weg = kopie(demo.minisEntwurf);
	demo.minisEntwurf = null;
	return () => {
		if (!demo.minisEntwurf) demo.minisEntwurf = weg;
	};
}

/** Änderung am Entwurf mit Umkehr: stellt Teams, Wochen und Anpassungen wieder her. */
function amEntwurf(aendern: (e: MinisEntwurf) => boolean): Umkehr | null {
	const e = demo.minisEntwurf;
	if (!darfPlanFuehren() || !e) return null;
	const vorher = kopie(e)!;
	if (!aendern(e)) return null;
	return () => {
		if (demo.minisEntwurf?.id === vorher.id) demo.minisEntwurf = vorher;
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
		e.wochen = entwurfsWochen(e, demo.zeitraeume);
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

/**
 * Den Entwurf veröffentlichen (Spez. §2): Die Wochen kommen mit
 * `veroeffentlicht: true` hinten an den Plan, die Minis-Familien bekommen
 * eine Meldung in der Glocke, der Entwurf ist danach leer. Ohne Umkehr:
 * Was Familien schon sehen, verschwindet nicht still wieder.
 */
export function planVeroeffentlichen(): boolean {
	const e = demo.minisEntwurf;
	if (!darfPlanFuehren() || !e || e.wochen.length === 0) return false;
	const letzte = veroeffentlichte()
		.map((w) => w.beginn)
		.sort()
		.at(-1);
	if (letzte && e.wochen.some((w) => w.beginn <= letzte)) return false;
	if (e.wochen.some((w) => demo.dienstwochen.some((x) => x.id === w.id))) return false;
	// Zeiträume, die seit dem Vorschlag dazugekommen sind, gelten auch hier (E-P9-5).
	const neu: Dienstwoche[] = entwurfsWochen(e, demo.zeitraeume).map((w) => ({
		id: w.id,
		beginn: w.beginn,
		minis: [...w.minis],
		veroeffentlicht: true,
		...(w.alle ? { alle: true } : {})
	}));
	demo.dienstwochen.push(...neu);
	demo.minisEntwurf = null;
	glockeMelden({
		id: `minisplan:${neu[0].beginn}`,
		art: 'minis',
		text: `Neuer Minis-Plan ab ${tagLang(neu[0].beginn)}`,
		pfad: '/minis',
		an: familienKennungenDerGruppe('minis')
	});
	return true;
}

export type Merkmal = keyof MiniMerkmale;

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
	merkmaleSchreiben(kindId, neu);
	return () => {
		if (!!demo.minisMerkmale[kindId]?.[merkmal] === wert) merkmaleSchreiben(kindId, alt);
	};
}

function merkmaleSchreiben(kindId: string, m: MiniMerkmale) {
	const alle = { ...demo.minisMerkmale };
	if (m.obermini || m.inVorbereitung) alle[kindId] = m;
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
	if (!ha && !hb) neu[a] = neu[b] = neueId('hf');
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
