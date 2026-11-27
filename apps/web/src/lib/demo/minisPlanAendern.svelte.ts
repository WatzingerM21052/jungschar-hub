/**
 * Veröffentlichten Minis-Plan nachträglich ändern (P9f2c, Issue #145,
 * freigegeben 27.11.2026; Entwurf `.superpowers/sdd/…/plan-aendern.md`).
 *
 * - Änderbar sind nur Wochen, die noch nicht begonnen haben. Laufende und
 *   vergangene bleiben für Verlauf und Zählung.
 * - Nur wer den Plan führt (`darfPlanFuehren`).
 * - Jede Änderung meldet sich in der Glocke der betroffenen Familien (ohne
 *   Namen) und setzt die Marke „geändert“ (`demo.minisGeaendert`).
 * - Vertretungen werden nie gelöscht: Was nicht mehr gilt, kommt wie beim
 *   Abschied nach `minisVertretungenZurueck`.
 * - Bevor eine Ausgabe geändert wird, frieren ihre Team-Nummern ein
 *   (`Dienstwoche.team`), sonst bekämen künftige Wochen neue Nummern.
 * - Die Umkehr greift nur, solange der Plan seither unverändert ist, und
 *   sagt sonst, warum es nicht mehr geht.
 */
import { tagMonat } from '../minis/abschied';
import {
	ersatzMeldungen,
	teamNummern,
	wochenEnde,
	type Ausgabe,
	type Dienstwoche,
	type Vertretung,
	type ZurueckgenommeneVertretung
} from '../minis/dienstwochen';
import { wochenDerAusgabe } from '../minis/katalog';
import { tagLang } from './minis';
import { alleGottesdienste, alleMinis, darfPlanFuehren, jetztLokal } from './minisAktionen.svelte';
import { geschwisterVon } from './minisPlanAktionen.svelte';
import {
	demo,
	familienKennungenDerGruppe,
	kennungenFuerKind,
	melden as glockeMelden,
	meldungenEntfernen,
	neueId,
	type Umkehr
} from './zustand.svelte';

const heute = () => jetztLokal().slice(0, 10);

/** Hat die Woche noch nicht begonnen (und ist veröffentlicht)? Nur dann ist sie änderbar. */
export const wocheAenderbar = (w: Pick<Dienstwoche, 'beginn' | 'veroeffentlicht'>): boolean =>
	w.veroeffentlicht && w.beginn > heute();

const veroeffentlichte = () => demo.dienstwochen.filter((w) => w.veroeffentlicht);
const ausgabeVon = (w: Pick<Dienstwoche, 'beginn'>): Ausgabe | undefined =>
	demo.ausgaben.find((a) => w.beginn >= a.beginn && w.beginn <= a.ende);

/** Die letzte Ausgabe (nur sie lässt sich zurückziehen, sonst bliebe eine Lücke im Plan). */
export function letzteAusgabe(): Ausgabe | undefined {
	return [...demo.ausgaben].sort((a, b) => a.beginn.localeCompare(b.beginn)).at(-1);
}

/** Die änderbaren Wochen einer Ausgabe, nach Beginn. */
export function aenderbareWochen(ausgabeId: string): Dienstwoche[] {
	const a = demo.ausgaben.find((x) => x.id === ausgabeId);
	return a ? wochenDerAusgabe(a, veroeffentlichte()).filter(wocheAenderbar) : [];
}

/**
 * Team-Nummern einer Ausgabe einfrieren (idempotent). Auch für den Abschied:
 * Fällt ein Mini aus künftigen Wochen, behalten sie ihre Nummer. Gibt die
 * Wochen zurück, die jetzt eine Nummer bekommen haben (für eine Umkehr).
 */
export function teamsEinfrieren(a: Ausgabe): string[] {
	const wochen = wochenDerAusgabe(a, veroeffentlichte());
	const nummern = teamNummern(wochen);
	const gesetzt: string[] = [];
	for (const w of wochen) {
		const nr = nummern.get(w.id);
		if (!w.alle && nr !== undefined && w.team === undefined) {
			w.team = nr;
			gesetzt.push(w.id);
		}
	}
	return gesetzt;
}

type Stand = {
	dienstwochen: Dienstwoche[];
	ausgaben: Ausgabe[];
	vertretungen: Vertretung[];
	zurueck: ZurueckgenommeneVertretung[];
	geaendert: string[];
};
const schnappschuss = (): Stand =>
	$state.snapshot({
		dienstwochen: demo.dienstwochen,
		ausgaben: demo.ausgaben,
		vertretungen: demo.vertretungen,
		zurueck: demo.minisVertretungenZurueck,
		geaendert: demo.minisGeaendert
	}) as Stand;
function zuruecksetzen(s: Stand) {
	demo.dienstwochen = s.dienstwochen;
	demo.ausgaben = s.ausgaben;
	demo.vertretungen = s.vertretungen;
	demo.minisVertretungenZurueck = s.zurueck;
	demo.minisGeaendert = s.geaendert;
}

/** Arbeitskontext einer Änderung: Glocken sammeln, Vertretungen festhalten. */
type Lauf = { glocken: string[]; jetzt: string };

/**
 * Führt `aendern` aus (es prüft zuerst und ändert nur, wenn es `true`
 * zurückgibt) und liefert die Umkehr. Schlägt `aendern` nach einer Änderung
 * fehl, wird der Stand davor wiederhergestellt.
 */
function mitUmkehr(aendern: (lauf: Lauf) => boolean): Umkehr | null {
	if (!darfPlanFuehren()) return null;
	const vorher = schnappschuss();
	const lauf: Lauf = { glocken: [], jetzt: jetztLokal() };
	if (!aendern(lauf)) {
		zuruecksetzen(vorher);
		for (const id of lauf.glocken) meldungenEntfernen(id);
		return null;
	}
	// Mit dem Entwurf vergleichen (nicht zurücksetzen): Wer nach dem Zurückziehen
	// schon einen neuen Plan begonnen hat, bekäme sonst doppelte Wochen.
	const vergleich = () =>
		JSON.stringify([schnappschuss(), $state.snapshot(demo.minisEntwurf) ?? null]);
	const nachher = vergleich();
	return () => {
		if (vergleich() !== nachher)
			return 'Geht nicht mehr: Der Plan wurde inzwischen weiter geändert.';
		zuruecksetzen(vorher);
		for (const id of lauf.glocken) meldungenEntfernen(id);
	};
}

function glocke(lauf: Lauf, text: string, an: string[]) {
	if (an.length === 0) return;
	const id = `minisplan-geaendert:${neueId('glocke')}`;
	glockeMelden({ id, art: 'minis', text, pfad: '/minis', an });
	lauf.glocken.push(id);
}
const familienVon = (kinder: Iterable<string>) => [...new Set(kinder)].flatMap(kennungenFuerKind);

function gottesdienstTag(gottesdienstId: string): string {
	const g = alleGottesdienste().find((x) => x.id === gottesdienstId);
	return g ? tagMonat(g.start.slice(0, 10)) : '';
}

/**
 * Folgen für die Vertretungen einer Woche, deren Minis sich von `alt` auf
 * `neu` ändern (`null`: Woche fällt weg oder ist jetzt „für alle“).
 * - Wer aus der Woche fällt: seine Abmeldungen gelten nicht mehr; wer
 *   übernehmen wollte, bekommt eine Glocke.
 * - Wer neu dazukommt und dort schon für jemanden übernommen hat: die
 *   Übernahme gilt nicht mehr, der Dienst ist wieder gesucht.
 * - Wer neu dazukommt und laut Abwesenheit nicht kann: „braucht Ersatz“.
 */
function vertretungsFolgen(
	lauf: Lauf,
	w: Dienstwoche,
	alt: readonly string[],
	neu: readonly string[] | null
) {
	const raus = neu === null ? null : alt.filter((id) => !neu.includes(id));
	const rein = neu === null ? [] : neu.filter((id) => !alt.includes(id));
	const festhalten = (v: Vertretung, betrifft: 'von' | 'uebernimmt') =>
		demo.minisVertretungenZurueck.push({
			...($state.snapshot(v) as Vertretung),
			zurueckgenommen: lauf.jetzt,
			betrifft
		});
	const weg: string[] = [];
	for (const v of demo.vertretungen.filter((x) => x.dienstwocheId === w.id)) {
		if (raus === null || raus.includes(v.von)) {
			festhalten(v, 'von');
			weg.push(v.id);
			if (v.uebernimmt)
				glocke(
					lauf,
					`Die angebotene Vertretung am ${gottesdienstTag(v.gottesdienstId)} wird nicht mehr gebraucht.`,
					kennungenFuerKind(v.uebernimmt)
				);
		} else if (v.uebernimmt && rein.includes(v.uebernimmt)) {
			festhalten(v, 'uebernimmt');
			delete v.uebernimmt;
			v.bestaetigt = false;
			glocke(
				lauf,
				`Die Vertretung am ${gottesdienstTag(v.gottesdienstId)} fällt weg. Der Dienst ist wieder gesucht.`,
				kennungenFuerKind(v.von)
			);
		}
	}
	if (weg.length) demo.vertretungen = demo.vertretungen.filter((v) => !weg.includes(v.id));
	if (rein.length === 0) return;
	const gottesdienste = alleGottesdienste();
	for (const zeitraum of demo.zeitraeume.filter((z) => rein.includes(z.miniId)))
		for (const m of ersatzMeldungen({
			zeitraum,
			wochen: [w],
			gottesdienste,
			vertretungen: demo.vertretungen,
			jetzt: lauf.jetzt
		}))
			if (!demo.vertretungen.some((v) => v.id === m.id)) demo.vertretungen.push(m);
}

function alsGeaendert(id: string) {
	if (!demo.minisGeaendert.includes(id)) demo.minisGeaendert = [...demo.minisGeaendert, id];
}

/** Minis einer Woche setzen, mit Folgen; `false`, wenn sich nichts ändert. */
function wocheSetzen(lauf: Lauf, w: Dienstwoche, minis: string[], alle: boolean): boolean {
	const gleich =
		!!w.alle === alle &&
		(alle || (minis.length === w.minis.length && minis.every((id) => w.minis.includes(id))));
	if (gleich) return false;
	const alt = [...w.minis];
	vertretungsFolgen(lauf, w, alt, alle ? null : minis);
	w.minis = alle ? [] : minis;
	if (alle) {
		w.alle = true;
		delete w.team;
	} else delete w.alle;
	alsGeaendert(w.id);
	return true;
}

/**
 * Eine veröffentlichte, noch nicht begonnene Woche ändern: eigene Auswahl
 * oder „Woche für alle“. Glocke an die Familien der Minis, die dazukommen
 * oder wegfallen (bei „für alle“: alle Minis-Familien).
 */
export function veroeffentlichteWocheAendern(
	wocheId: string,
	minis: readonly string[],
	alle: boolean
): Umkehr | null {
	const w = demo.dienstwochen.find((x) => x.id === wocheId);
	if (!w || !wocheAenderbar(w)) return null;
	const a = ausgabeVon(w);
	const bekannt = alleMinis().map((m) => m.id);
	const auswahl = alle
		? []
		: minis.filter((id, i) => bekannt.includes(id) && minis.indexOf(id) === i);
	return mitUmkehr((lauf) => {
		if (a) teamsEinfrieren(a);
		const alt = [...w.minis];
		const warAlle = !!w.alle;
		if (!wocheSetzen(lauf, w, auswahl, alle)) return false;
		const text = `Minis-Plan geändert: Woche ab ${tagLang(w.beginn)}`;
		if (alle || warAlle) glocke(lauf, text, familienKennungenDerGruppe('minis'));
		else
			glocke(
				lauf,
				text,
				familienVon([
					...alt.filter((id) => !auswahl.includes(id)),
					...auswahl.filter((id) => !alt.includes(id))
				])
			);
		return true;
	});
}

/** Wochen entfernen und die Ausgaben anpassen (leere Ausgabe fällt weg). */
function wochenWeg(lauf: Lauf, wochen: Dienstwoche[]) {
	const ids = new Set(wochen.map((w) => w.id));
	for (const w of wochen) vertretungsFolgen(lauf, w, w.minis, null);
	demo.dienstwochen = demo.dienstwochen.filter((w) => !ids.has(w.id));
	demo.minisGeaendert = demo.minisGeaendert.filter((id) => !ids.has(id));
	demo.ausgaben = demo.ausgaben.flatMap((a) => {
		const rest = wochenDerAusgabe(a, veroeffentlichte());
		if (rest.length === 0) return [];
		return [{ ...a, beginn: rest[0].beginn, ende: wochenEnde(rest.at(-1)!.beginn) }];
	});
}

/**
 * Eine veröffentlichte, noch nicht begonnene Woche entfernen. Liegt sie
 * mitten im Plan, bleibt dieser Sonntag leer (ein neuer Plan schließt erst
 * nach der letzten Woche an). Glocke an die Familien der Minis der Woche.
 */
export function veroeffentlichteWocheEntfernen(wocheId: string): Umkehr | null {
	const w = demo.dienstwochen.find((x) => x.id === wocheId);
	if (!w || !wocheAenderbar(w)) return null;
	const a = ausgabeVon(w);
	return mitUmkehr((lauf) => {
		if (a) teamsEinfrieren(a);
		const an = w.alle ? familienKennungenDerGruppe('minis') : familienVon(w.minis);
		wochenWeg(lauf, [w]);
		glocke(lauf, `Minis-Plan geändert: Die Woche ab ${tagLang(w.beginn)} entfällt.`, an);
		return true;
	});
}

/**
 * Die letzte Ausgabe zurückziehen: alle Wochen, die noch nicht begonnen
 * haben, fallen weg; laufende und vergangene bleiben. Glocke an alle
 * Minis-Familien. Ein neuer Plan schließt danach direkt an.
 */
export function ausgabeZurueckziehen(ausgabeId: string): Umkehr | null {
	if (letzteAusgabe()?.id !== ausgabeId) return null;
	const wochen = aenderbareWochen(ausgabeId);
	if (wochen.length === 0) return null;
	return mitUmkehr((lauf) => {
		wochenWeg(lauf, wochen);
		glocke(
			lauf,
			`Minis-Plan ab ${tagLang(wochen[0].beginn)} zurückgezogen. Ein neuer Plan folgt.`,
			familienKennungenDerGruppe('minis')
		);
		return true;
	});
}

/**
 * Einen Mini (mit Geschwistern) in den noch nicht begonnenen Wochen einer
 * Ausgabe in ein anderes Team verschieben: raus aus seinen Wochen, rein in
 * die Wochen mit der Team-Nummer `zielTeam`. Wochen für alle bleiben.
 * Glocke an die Familien der Verschobenen.
 */
export function miniInVeroeffentlichtesTeam(
	kindId: string,
	ausgabeId: string,
	zielTeam: number
): Umkehr | null {
	const a = demo.ausgaben.find((x) => x.id === ausgabeId);
	if (!a) return null;
	const wandern = geschwisterVon(kindId);
	if (wandern.length === 0) return null;
	return mitUmkehr((lauf) => {
		teamsEinfrieren(a);
		const wochen = aenderbareWochen(ausgabeId).filter((w) => !w.alle);
		if (!wochen.some((w) => w.team === zielTeam)) return false;
		let erste: string | undefined;
		for (const w of wochen) {
			const neu =
				w.team === zielTeam
					? [...w.minis, ...wandern.filter((id) => !w.minis.includes(id))]
					: w.minis.filter((id) => !wandern.includes(id));
			if (wocheSetzen(lauf, w, neu, false)) erste ??= w.beginn;
		}
		if (!erste) return false;
		glocke(lauf, `Minis-Plan geändert: neues Team ab ${tagLang(erste)}`, familienVon(wandern));
		return true;
	});
}
