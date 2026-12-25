/**
 * Abschied eines Minis in der Testversion (Rework P9f2b, Spez. §3). Die
 * Regeln stehen in `lib/minis/abschied.ts`; hier nur Zustand, Rechte und
 * Rückgängig. Rechte je Aktion:
 *
 * - Melden und Zurückziehen: nur die Familie, für ein eigenes **aktives**
 *   Kind (`istMeinMini`).
 * - Ansehen (`meinAbschied`, Dankesblatt): eigenes Kind, auch ehemalig
 *   (`istMeinKind`), bzw. die Leitung. Den Grund sieht nur die Leitung.
 * - Entscheiden (Bestätigen, Nachfragen, „Doch nicht“, Verabschieden,
 *   „Kommt zurück“): nur die Leitung mit Recht am Minis-Plan.
 *
 * Abschiede werden nie gelöscht, außer eine Meldung der Familie wird vor der
 * Bestätigung zurückgezogen (keine Geschichte). Glocken-Texte nennen keinen
 * Namen (E-P9e-6). Jede Aktion gibt bei Erfolg eine `Umkehr` zurück.
 */
import { neueKennung } from '../kennung';
import {
	abschiedFehler,
	abschiedFolgen,
	dankZeitraum,
	istAusgeschieden,
	tagMonat,
	type Abschied,
	type AbschiedFolgen,
	type Ausgeschieden
} from '../minis/abschied';
import type { Mini, Vertretung } from '../minis/dienstwochen';
import type { MiniMerkmale } from './minis';
import { einsaetzeAlle } from './minisAnwesenheit.svelte';
import {
	alleGottesdienste,
	alleMinis,
	alleMinisMitEhemaligen,
	darfPlanFuehren,
	istMeinKind,
	istMeinMini,
	jetztLokal
} from './minisAktionen.svelte';
import { extrasNachAbschied } from './minisExtras.svelte';
import { merkmaleSchreiben } from './minisPlanAktionen.svelte';
import { teamsEinfrieren } from './minisPlanAendern.svelte';
import {
	demo,
	kennungenFuerKind,
	meineKennungen,
	melden as glockeMelden,
	meldungenEntfernen,
	type Umkehr
} from './zustand.svelte';

/** Was die Familie von einem Abschied sieht: alles außer dem Grund. */
export type AbschiedSicht = Omit<Abschied, 'grund'>;

const heute = () => jetztLokal().slice(0, 10);
const offen = (a: Abschied) => a.stand === 'offen' || a.stand === 'nachfragen';
const ohneGrund = (a: Abschied): AbschiedSicht => {
	const rest: Abschied = { ...a };
	delete rest.grund;
	return rest;
};
const abschied = (id: string) => demo.minisAbschiede.find((a) => a.id === id);
const offenVon = (kindId: string) =>
	demo.minisAbschiede.find((a) => a.miniId === kindId && offen(a));
type GlockenArt = 'gemeldet' | 'bestaetigt' | 'dochnicht' | 'zurueck';
const glockeId = (id: string, art: GlockenArt) => `minis-abschied:${id}:${art}`;
const GLOCKEN_TEXT: Record<GlockenArt, string> = {
	gemeldet: 'Bei den Minis wurde ein Abschied gemeldet. Die Minis-Verantwortlichen bestätigen ihn.',
	bestaetigt: 'Der Abschied ist bestätigt. Danke fürs Ministrieren!',
	dochnicht:
		'Der gemeldete Abschied bei den Minis gilt nicht. Die Minis-Verantwortlichen melden sich bei euch.',
	zurueck: 'Willkommen zurück bei den Minis!'
};

/**
 * Glocke an die Familie (Eltern + eigenes Konto), ohne Namen. Beim Melden
 * nicht an das meldende Konto selbst (Review Block 3: Meldet ein Kind mit
 * eigenem Konto, erfahren es die Eltern sofort).
 */
function glocke(a: Pick<Abschied, 'id' | 'miniId'>, art: GlockenArt) {
	const ich = art === 'gemeldet' ? meineKennungen() : [];
	glockeMelden({
		id: glockeId(a.id, art),
		art: 'minis',
		text: GLOCKEN_TEXT[art],
		pfad: '/minis',
		an: kennungenFuerKind(a.miniId).filter((k) => !ich.includes(k))
	});
}

/** Familie: der letzte gültige Abschied des eigenen Kindes (ohne „doch nicht“ und „kommt zurück“). */
export function meinAbschied(kindId: string): AbschiedSicht | undefined {
	if (!istMeinKind(kindId)) return undefined;
	const a = demo.minisAbschiede.findLast(
		(x) => x.miniId === kindId && x.stand !== 'doch-nicht' && !x.zurueckAm
	);
	return a ? ohneGrund(a) : undefined;
}

/** Ein eigenes aktives Kind, für das es noch keinen gültigen Abschied gibt. */
export const darfAbschiedMelden = (kindId: string): boolean =>
	istMeinMini(kindId) && !meinAbschied(kindId);

/** Familie meldet „hört auf ab …“; der Grund ist freiwillig und nur für die Leitung. */
export function abschiedMelden(kindId: string, e: { ab: string; grund?: string }): Umkehr | null {
	if (!darfAbschiedMelden(kindId) || abschiedFehler(e, heute())) return null;
	const grund = e.grund?.trim() || undefined;
	const id = neueKennung('abschied');
	demo.minisAbschiede.push({
		id,
		miniId: kindId,
		ab: e.ab,
		...(grund ? { grund } : {}),
		von: 'familie',
		gemeldetAm: jetztLokal(),
		stand: 'offen'
	});
	glocke({ id, miniId: kindId }, 'gemeldet');
	// Nur zurück, solange die Leitung noch nicht entschieden hat.
	return () => {
		const a = abschied(id);
		if (a && a.stand === 'offen') {
			demo.minisAbschiede = demo.minisAbschiede.filter((x) => x.id !== id);
			meldungenEntfernen(glockeId(id, 'gemeldet'));
		}
	};
}

/** Familie: eine noch offene eigene Meldung (auch beim Nachfragen) zurückziehen. */
export const darfAbschiedZurueckziehen = (kindId: string): boolean =>
	istMeinKind(kindId) && offenVon(kindId)?.von === 'familie';

export function abschiedZurueckziehen(kindId: string): Umkehr | null {
	if (!darfAbschiedZurueckziehen(kindId)) return null;
	const index = demo.minisAbschiede.findIndex((a) => a.miniId === kindId && offen(a));
	const [weg] = demo.minisAbschiede.splice(index, 1);
	const kopie = $state.snapshot(weg) as Abschied;
	const meldung = demo.meldungen.find((m) => m.id === glockeId(kopie.id, 'gemeldet'));
	const meldungKopie = meldung ? $state.snapshot(meldung) : undefined;
	meldungenEntfernen(glockeId(kopie.id, 'gemeldet'));
	return () => {
		if (offenVon(kindId) || abschied(kopie.id)) return;
		demo.minisAbschiede.splice(Math.min(index, demo.minisAbschiede.length), 0, kopie);
		if (meldungKopie) demo.meldungen = [...demo.meldungen, meldungKopie];
	};
}

/** Leitung: offene Abschiede (auch beim Nachfragen), älteste Meldung zuerst. Mit Grund. */
export function offeneAbschiede(): Abschied[] {
	if (!darfPlanFuehren()) return [];
	return demo.minisAbschiede.filter(offen).sort((a, b) => a.gemeldetAm.localeCompare(b.gemeldetAm));
}

/** Leitung: was ein Abschied ab `ab` im Plan ändert (für den Dialog und das Anwenden). */
export function abschiedFolgenJetzt(kindId: string, ab: string): AbschiedFolgen | null {
	if (!darfPlanFuehren()) return null;
	return abschiedFolgen({
		miniId: kindId,
		ab,
		wochen: demo.dienstwochen,
		gottesdienste: alleGottesdienste(),
		vertretungen: demo.vertretungen,
		extras: demo.minisExtras,
		extraTermine: demo.termine.filter((t) => t.extra)
	});
}

/**
 * Der Tag, ab dem die Folgen gelten: der gemeldete Tag, aber nie vor heute
 * (sonst würde eine vergangene Woche verändert).
 */
const abTag = (ab: string) => (ab < heute() ? heute() : ab);

/** Tag eines Gottesdienstes als „13. Dezember“ (für Glocken ohne Namen). */
export function gottesdienstTag(gottesdienstId: string): string {
	const g = alleGottesdienste().find((x) => x.id === gottesdienstId);
	return g ? tagMonat(g.start.slice(0, 10)) : '';
}

/** `liste` mit `id` an der Stelle `index` (nur wenn es noch fehlt). */
function einfuegen(liste: readonly string[], id: string, index: number): string[] {
	if (liste.includes(id)) return [...liste];
	const neu = [...liste];
	neu.splice(Math.min(index, neu.length), 0, id);
	return neu;
}

/**
 * Folgen anwenden (Bestätigen und Verabschieden):
 * - Merkmal `ausgeschieden`, Kind aus den Wochen ab `ab` und aus den Teams
 *   eines offenen Entwurfs (Review K2).
 * - Vertretungen werden nie gelöscht (Review W1/W2): Was nicht mehr gilt,
 *   kommt mit `zurueckgenommen` nach `minisVertretungenZurueck`.
 *   - Unbestätigte Abmeldung des Kindes: zurückgenommen; wer übernehmen
 *     wollte, bekommt eine Glocke ohne Namen.
 *   - Unbestätigtes Angebot des Kindes: als zurückgenommen festgehalten,
 *     die Abmeldung ist wieder offen.
 *   - Bestätigte Übernahme des Kindes: zurückgenommen; für den Dienst
 *     entsteht eine neue offene Vertretung, die Familie der Abgemeldeten
 *     bekommt eine Glocke ohne Namen.
 * - Extra-Dienste: offen weg, bestätigt „abgesprungen“.
 * Die Umkehr setzt nur zurück, was der Abschied geändert hat (Review K3). Hat
 * inzwischen jemand eine der neuen Vertretungen übernommen, geht sie nicht
 * mehr und sagt das (Gesamt-Review W2).
 */
function folgenAnwenden(
	abschiedId: string,
	miniId: string,
	ab: string,
	von: Ausgeschieden['gemeldetVon']
): Umkehr {
	const f = abschiedFolgenJetzt(miniId, ab)!;
	merkmaleSchreiben(miniId, {
		...(demo.minisMerkmale[miniId] ?? {}),
		ausgeschieden: { am: ab, gemeldetVon: von }
	});
	// P9f2c: Team-Nummern einfrieren, sonst bekämen die künftigen Wochen neue.
	const eingefroren: string[] = [];
	for (const a of demo.ausgaben)
		if (
			f.wochen.some((id) => {
				const w = demo.dienstwochen.find((x) => x.id === id);
				return w && w.beginn >= a.beginn && w.beginn <= a.ende;
			})
		)
			eingefroren.push(...teamsEinfrieren(a));
	const wochen = f.wochen.map((id) => {
		const w = demo.dienstwochen.find((x) => x.id === id)!;
		const index = w.minis.indexOf(miniId);
		w.minis = w.minis.filter((m) => m !== miniId);
		return { id, index };
	});
	const entwurf = demo.minisEntwurf;
	const team = entwurf ? entwurf.teams.findIndex((t) => t.includes(miniId)) : -1;
	const imTeam = team >= 0 ? entwurf!.teams[team].indexOf(miniId) : -1;
	if (entwurf && team >= 0) entwurf.teams = entwurf.teams.map((t) => t.filter((m) => m !== miniId));

	const jetzt = jetztLokal();
	const glockenIds: string[] = [];
	const zurueckIds: string[] = [];
	const neueIds: string[] = [];
	const angebote: { id: string; uebernimmt: string }[] = [];
	const festhalten = (v: Vertretung, betrifft: 'von' | 'uebernimmt') => {
		demo.minisVertretungenZurueck.push({
			...($state.snapshot(v) as Vertretung),
			zurueckgenommen: jetzt,
			betrifft
		});
		zurueckIds.push(v.id);
	};
	const glockeAn = (art: 'vertretung' | 'angebot', v: Vertretung, kindId: string, text: string) => {
		const id = `minis-abschied:${abschiedId}:${art}:${v.id}`;
		glockeMelden({ id, art: 'minis', text, pfad: '/minis', an: kennungenFuerKind(kindId) });
		glockenIds.push(id);
	};

	for (const v of demo.vertretungen.filter((x) => f.abmeldungen.includes(x.id))) {
		festhalten(v, 'von');
		if (v.uebernimmt)
			glockeAn(
				'angebot',
				v,
				v.uebernimmt,
				`Die angebotene Vertretung am ${gottesdienstTag(v.gottesdienstId)} wird nicht mehr gebraucht.`
			);
	}
	const neue: Vertretung[] = [];
	for (const v of demo.vertretungen.filter((x) => f.uebernahmen.includes(x.id))) {
		festhalten(v, 'uebernimmt');
		if (!v.bestaetigt) {
			angebote.push({ id: v.id, uebernimmt: v.uebernimmt! });
			delete v.uebernimmt;
			continue;
		}
		const neu: Vertretung = {
			id: neueKennung('vertretung'),
			dienstwocheId: v.dienstwocheId,
			gottesdienstId: v.gottesdienstId,
			von: v.von,
			bestaetigt: false
		};
		neue.push(neu);
		neueIds.push(neu.id);
		glockeAn(
			'vertretung',
			v,
			v.von,
			`Die Vertretung am ${gottesdienstTag(v.gottesdienstId)} fällt weg. Der Dienst ist wieder gesucht.`
		);
	}
	// Weg aus der aktiven Liste: Abmeldungen des Kindes und bestätigte Übernahmen.
	const weg = new Set([
		...f.abmeldungen,
		...f.uebernahmen.filter((id) => !angebote.some((a) => a.id === id))
	]);
	const entfernt = demo.vertretungen.flatMap((v, index) =>
		weg.has(v.id) ? [{ index, v: $state.snapshot(v) as Vertretung }] : []
	);
	demo.vertretungen = [...demo.vertretungen.filter((v) => !weg.has(v.id)), ...neue];
	const extras = extrasNachAbschied(miniId, ab);

	return () => {
		// Gesamt-Review W2: Hat inzwischen jemand eine der neuen Vertretungen
		// übernommen, wäre der Dienst nach der Umkehr doppelt besetzt.
		if (demo.vertretungen.some((v) => neueIds.includes(v.id) && v.uebernimmt))
			return 'Geht nicht mehr: Für einen Dienst hat sich schon jemand gemeldet.';
		extras();
		for (const id of glockenIds) meldungenEntfernen(id);
		demo.vertretungen = demo.vertretungen.filter((v) => !neueIds.includes(v.id));
		for (const a of angebote) {
			const v = demo.vertretungen.find((x) => x.id === a.id);
			if (v && !v.uebernimmt) v.uebernimmt = a.uebernimmt;
		}
		for (const e of entfernt)
			if (!demo.vertretungen.some((v) => v.id === e.v.id))
				demo.vertretungen.splice(Math.min(e.index, demo.vertretungen.length), 0, e.v);
		demo.minisVertretungenZurueck = demo.minisVertretungenZurueck.filter(
			(v) => !(zurueckIds.includes(v.id) && v.zurueckgenommen === jetzt)
		);
		for (const w of wochen) {
			const x = demo.dienstwochen.find((y) => y.id === w.id);
			if (x) x.minis = einfuegen(x.minis, miniId, w.index);
		}
		for (const id of eingefroren) delete demo.dienstwochen.find((y) => y.id === id)?.team;
		const e = demo.minisEntwurf;
		if (e && e === entwurf && team < e.teams.length && !e.teams.some((t) => t.includes(miniId)))
			e.teams = e.teams.map((t, i) => (i === team ? einfuegen(t, miniId, imTeam) : t));
		const merkmal = demo.minisMerkmale[miniId];
		if (merkmal?.ausgeschieden) {
			const ohne: MiniMerkmale = { ...merkmal };
			delete ohne.ausgeschieden;
			merkmaleSchreiben(miniId, ohne);
		}
	};
}

/** Leitung: einen offenen Abschied bestätigen; Folgen ab dem Tag (nie vor heute), Glocke an die Familie. */
export function abschiedBestaetigen(abschiedId: string): Umkehr | null {
	const a = abschied(abschiedId);
	if (!darfPlanFuehren() || !a || !offen(a) || demo.minisMerkmale[a.miniId]?.ausgeschieden)
		return null;
	const vorher = { stand: a.stand, entschiedenAm: a.entschiedenAm, grund: a.grund };
	a.stand = 'bestaetigt';
	a.entschiedenAm = jetztLokal();
	// Review W3: Der Grund hat nach der Entscheidung keinen Zweck mehr.
	delete a.grund;
	const folgen = folgenAnwenden(a.id, a.miniId, abTag(a.ab), a.von);
	glocke(a, 'bestaetigt');
	return () => {
		const jetzt = abschied(abschiedId);
		if (!jetzt || jetzt.stand !== 'bestaetigt' || jetzt.zurueckAm) return;
		const grund = folgen();
		if (typeof grund === 'string') return grund;
		meldungenEntfernen(glockeId(abschiedId, 'bestaetigt'));
		jetzt.stand = vorher.stand;
		if (vorher.grund) jetzt.grund = vorher.grund;
		if (vorher.entschiedenAm) jetzt.entschiedenAm = vorher.entschiedenAm;
		else delete jetzt.entschiedenAm;
	};
}

/** Leitung: erst mit der Familie reden; die Sache bleibt (gedämpft) in „Bitte erledigen“. */
export function abschiedNachfragen(abschiedId: string): Umkehr | null {
	const a = abschied(abschiedId);
	if (!darfPlanFuehren() || !a || a.stand !== 'offen') return null;
	a.stand = 'nachfragen';
	a.nachgefragtAm = jetztLokal();
	return () => {
		const jetzt = abschied(abschiedId);
		if (!jetzt || jetzt.stand !== 'nachfragen') return;
		jetzt.stand = 'offen';
		delete jetzt.nachgefragtAm;
	};
}

/** Leitung: der gemeldete Abschied gilt nicht; er bleibt als Geschichte, die Familie bekommt eine Glocke. */
export function abschiedDochNicht(abschiedId: string): Umkehr | null {
	const a = abschied(abschiedId);
	if (!darfPlanFuehren() || !a || !offen(a)) return null;
	const vorher = a.stand;
	const grund = a.grund;
	a.stand = 'doch-nicht';
	a.entschiedenAm = jetztLokal();
	// Review W3: Der Grund hat nach der Entscheidung keinen Zweck mehr.
	delete a.grund;
	glocke(a, 'dochnicht');
	return () => {
		const jetzt = abschied(abschiedId);
		// Inzwischen neu gemeldet? Dann bleibt es bei „doch nicht“ (ein offener Abschied je Kind).
		if (!jetzt || jetzt.stand !== 'doch-nicht' || offenVon(jetzt.miniId)) return;
		jetzt.stand = vorher;
		if (grund) jetzt.grund = grund;
		delete jetzt.entschiedenAm;
		meldungenEntfernen(glockeId(abschiedId, 'dochnicht'));
	};
}

/** Darf die Leitung dieses Kind selbst verabschieden? Aktiv, ohne offenen oder bestätigten Abschied. */
export const darfVerabschieden = (kindId: string): boolean =>
	darfPlanFuehren() &&
	alleMinis().some((m) => m.id === kindId) &&
	!offenVon(kindId) &&
	!demo.minisMerkmale[kindId]?.ausgeschieden;

/** Leitung verabschiedet ein Kind selbst (gleich bestätigt), Glocke an die Familie. */
export function verabschieden(kindId: string, ab: string): Umkehr | null {
	if (!darfVerabschieden(kindId) || abschiedFehler({ ab }, heute())) return null;
	const id = neueKennung('abschied');
	const jetzt = jetztLokal();
	demo.minisAbschiede.push({
		id,
		miniId: kindId,
		ab,
		von: 'leitung',
		gemeldetAm: jetzt,
		stand: 'bestaetigt',
		entschiedenAm: jetzt
	});
	const folgen = folgenAnwenden(id, kindId, ab, 'leitung');
	glocke({ id, miniId: kindId }, 'bestaetigt');
	return () => {
		const a = abschied(id);
		if (!a || a.zurueckAm) return;
		const grund = folgen();
		if (typeof grund === 'string') return grund;
		meldungenEntfernen(glockeId(id, 'bestaetigt'));
		demo.minisAbschiede = demo.minisAbschiede.filter((x) => x.id !== id);
	};
}

/**
 * Leitung: „Kommt zurück“, auch wenn der Tag des Abschieds noch kommt. Das
 * Merkmal fällt weg, der Abschied bleibt mit `zurueckAm` als Geschichte.
 * Die Wochen im Plan kommen nicht automatisch zurück (Spez. §3.3).
 */
export function kommtZurueck(kindId: string): Umkehr | null {
	if (!darfPlanFuehren() || !demo.minisMerkmale[kindId]?.ausgeschieden) return null;
	const ausgeschieden = $state.snapshot(demo.minisMerkmale[kindId].ausgeschieden) as Ausgeschieden;
	const neu: MiniMerkmale = { ...demo.minisMerkmale[kindId] };
	delete neu.ausgeschieden;
	merkmaleSchreiben(kindId, neu);
	const a = demo.minisAbschiede.findLast(
		(x) => x.miniId === kindId && x.stand === 'bestaetigt' && !x.zurueckAm
	);
	if (a) a.zurueckAm = jetztLokal();
	const id = a?.id;
	// Review K6: Die Familie erfährt es (ohne Namen).
	if (id) glocke({ id, miniId: kindId }, 'zurueck');
	return () => {
		if (demo.minisMerkmale[kindId]?.ausgeschieden) return;
		// Review K3: nur das Merkmal zurück, Änderungen dazwischen bleiben.
		merkmaleSchreiben(kindId, { ...(demo.minisMerkmale[kindId] ?? {}), ausgeschieden });
		const x = id ? abschied(id) : undefined;
		if (x) delete x.zurueckAm;
		if (id) meldungenEntfernen(glockeId(id, 'zurueck'));
	};
}

/** Ausgeschieden ab heute (Tag erreicht). */
export const istEhemalig = (kindId: string): boolean =>
	istAusgeschieden(demo.minisMerkmale[kindId], heute());

/** Leitung: die Ehemaligen (Tag erreicht), für den eingeklappten Bereich in der Mini-Liste. */
export function ehemalige(): Mini[] {
	if (!darfPlanFuehren()) return [];
	return alleMinisMitEhemaligen().filter((m) => istEhemalig(m.id));
}

/** Leitung oder eigenes Kind: Tag des bestätigten Abschieds, solange er noch kommt. */
export function hoertAuf(kindId: string): string | undefined {
	if (!darfPlanFuehren() && !istMeinKind(kindId)) return undefined;
	const am = demo.minisMerkmale[kindId]?.ausgeschieden?.am;
	return am && am > heute() ? am : undefined;
}

/**
 * Erster Dienst eines Minis (Woche, Anwesenheit, bestätigter Extra-Dienst),
 * optional nur vor `bis`; ohne Dienste der Beginn des ersten Plans. Für
 * Dankesblatt und Urkunde (Entscheidung 28.11.).
 */
export function ersterDienst(kindId: string, bis?: string): string | undefined {
	const veroeffentlicht = demo.dienstwochen.filter((w) => w.veroeffentlicht);
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nur gelesen, kein Zustand
	const gottesdienstTag = new Map(alleGottesdienste().map((g) => [g.id, g.start.slice(0, 10)]));
	const tage = [
		...veroeffentlicht.filter((w) => w.minis.includes(kindId)).map((w) => w.beginn),
		...demo.minisAnwesenheit
			.filter((x) => x.da.includes(kindId))
			.map((x) => gottesdienstTag.get(x.gottesdienstId) ?? ''),
		...demo.minisExtras
			.filter((x) => x.meldungen.some((m) => m.miniId === kindId && m.bestaetigt))
			.map((x) => demo.termine.find((t) => t.id === x.terminId)?.start.slice(0, 10) ?? '')
	]
		.filter((t) => t && (bis === undefined || t < bis))
		.sort();
	return tage[0] ?? veroeffentlicht.map((w) => w.beginn).sort()[0];
}

export type DankesblattDaten = { name: string; zeitraum: string; dienste: number };

/**
 * Dankesblatt (Spez. §3.4): nur für ein eigenes Kind oder die Leitung und
 * nur mit bestätigtem Abschied (ohne „Kommt zurück“). Der Zeitraum geht vom
 * ersten Dienst (Woche, Anwesenheit, bestätigter Extra-Dienst vor dem
 * Abschied) bis zum Monat vor dem Abschied; ohne Dienste vom ersten Plan.
 */
export function dankesblattDaten(kindId: string): DankesblattDaten | null {
	if (!istMeinKind(kindId) && !darfPlanFuehren()) return null;
	const a = demo.minisAbschiede.findLast(
		(x) => x.miniId === kindId && x.stand === 'bestaetigt' && !x.zurueckAm
	);
	const mini = alleMinisMitEhemaligen().find((m) => m.id === kindId);
	if (!a || !mini) return null;
	const ab = demo.minisMerkmale[kindId]?.ausgeschieden?.am ?? a.ab;
	const erster = ersterDienst(kindId, ab);
	return {
		name: mini.name,
		zeitraum: dankZeitraum({ ...(erster ? { erster } : {}), ab }),
		dienste: einsaetzeAlle().get(kindId)?.da ?? 0
	};
}
