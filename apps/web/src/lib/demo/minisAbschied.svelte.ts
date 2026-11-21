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
import {
	abschiedFehler,
	abschiedFolgen,
	dankZeitraum,
	istAusgeschieden,
	type Abschied,
	type AbschiedFolgen,
	type Ausgeschieden
} from '../minis/abschied';
import type { Mini } from '../minis/dienstwochen';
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
import {
	demo,
	kennungenFuerKind,
	melden as glockeMelden,
	meldungenEntfernen,
	neueId,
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
const glockeId = (id: string, art: 'bestaetigt' | 'dochnicht') => `minis-abschied:${id}:${art}`;

/** Glocke an die Familie (Eltern + eigenes Konto), ohne Namen. */
function glocke(a: Pick<Abschied, 'id' | 'miniId'>, art: 'bestaetigt' | 'dochnicht') {
	glockeMelden({
		id: glockeId(a.id, art),
		art: 'minis',
		text:
			art === 'bestaetigt'
				? 'Der Abschied ist bestätigt. Danke fürs Ministrieren!'
				: 'Der gemeldete Abschied bei den Minis gilt nicht. Die Minis-Verantwortlichen melden sich bei euch.',
		pfad: '/minis',
		an: kennungenFuerKind(a.miniId)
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
	const id = neueId('abschied');
	demo.minisAbschiede.push({
		id,
		miniId: kindId,
		ab: e.ab,
		...(grund ? { grund } : {}),
		von: 'familie',
		gemeldetAm: jetztLokal(),
		stand: 'offen'
	});
	// Nur zurück, solange die Leitung noch nicht entschieden hat.
	return () => {
		const a = abschied(id);
		if (a && a.stand === 'offen')
			demo.minisAbschiede = demo.minisAbschiede.filter((x) => x.id !== id);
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
	return () => {
		if (offenVon(kindId) || abschied(kopie.id)) return;
		demo.minisAbschiede.splice(Math.min(index, demo.minisAbschiede.length), 0, kopie);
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

/**
 * Folgen anwenden (Bestätigen und Verabschieden): Merkmal `ausgeschieden`,
 * Kind aus den Wochen ab `ab`, unbestätigte Abmeldungen dort weg,
 * Übernahmen wieder offen, Extra-Dienste (offen weg, bestätigt „doch
 * nicht“). Die Umkehr stellt alles her.
 */
function folgenAnwenden(miniId: string, ab: string, von: Ausgeschieden['gemeldetVon']): Umkehr {
	const f = abschiedFolgenJetzt(miniId, ab)!;
	const merkmalVorher = $state.snapshot(demo.minisMerkmale[miniId] ?? {}) as MiniMerkmale;
	merkmaleSchreiben(miniId, { ...merkmalVorher, ausgeschieden: { am: ab, gemeldetVon: von } });
	const wochenVorher = f.wochen.map((id) => {
		const w = demo.dienstwochen.find((x) => x.id === id)!;
		const minis = [...w.minis];
		w.minis = w.minis.filter((m) => m !== miniId);
		return { id, minis };
	});
	const abmeldungen = demo.vertretungen
		.filter((v) => f.abmeldungen.includes(v.id))
		.map((v) => $state.snapshot(v));
	demo.vertretungen = demo.vertretungen.filter((v) => !f.abmeldungen.includes(v.id));
	/*
	 * Übernahmen werden wieder offen: Die Abmeldung bleibt, nur wer übernimmt,
	 * fällt weg. Bei einer schon bestätigten Übernahme geht so verloren, dass
	 * das Kind sie zugesagt hatte (Task 15 führt `zurueckgenommen` ein).
	 */
	const uebernahmen = demo.vertretungen
		.filter((v) => f.uebernahmen.includes(v.id))
		.map((v) => {
			const vorher = { id: v.id, uebernimmt: v.uebernimmt, bestaetigt: v.bestaetigt };
			delete v.uebernimmt;
			v.bestaetigt = false;
			return vorher;
		});
	const extras = extrasNachAbschied(miniId, ab);
	return () => {
		extras();
		for (const u of uebernahmen) {
			const v = demo.vertretungen.find((x) => x.id === u.id);
			if (v && !v.uebernimmt)
				Object.assign(v, { uebernimmt: u.uebernimmt, bestaetigt: u.bestaetigt });
		}
		const da = new Set(demo.vertretungen.map((v) => v.id));
		demo.vertretungen.push(...abmeldungen.filter((v) => !da.has(v.id)));
		for (const w of wochenVorher) {
			const x = demo.dienstwochen.find((y) => y.id === w.id);
			if (x) x.minis = w.minis;
		}
		merkmaleSchreiben(miniId, merkmalVorher);
	};
}

/** Leitung: einen offenen Abschied bestätigen; Folgen ab dem Tag (nie vor heute), Glocke an die Familie. */
export function abschiedBestaetigen(abschiedId: string): Umkehr | null {
	const a = abschied(abschiedId);
	if (!darfPlanFuehren() || !a || !offen(a) || demo.minisMerkmale[a.miniId]?.ausgeschieden)
		return null;
	const vorher = { stand: a.stand, entschiedenAm: a.entschiedenAm };
	a.stand = 'bestaetigt';
	a.entschiedenAm = jetztLokal();
	const folgen = folgenAnwenden(a.miniId, abTag(a.ab), a.von);
	glocke(a, 'bestaetigt');
	return () => {
		const jetzt = abschied(abschiedId);
		if (!jetzt || jetzt.stand !== 'bestaetigt' || jetzt.zurueckAm) return;
		folgen();
		meldungenEntfernen(glockeId(abschiedId, 'bestaetigt'));
		jetzt.stand = vorher.stand;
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
	a.stand = 'doch-nicht';
	a.entschiedenAm = jetztLokal();
	glocke(a, 'dochnicht');
	return () => {
		const jetzt = abschied(abschiedId);
		// Inzwischen neu gemeldet? Dann bleibt es bei „doch nicht“ (ein offener Abschied je Kind).
		if (!jetzt || jetzt.stand !== 'doch-nicht' || offenVon(jetzt.miniId)) return;
		jetzt.stand = vorher;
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
	const id = neueId('abschied');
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
	const folgen = folgenAnwenden(kindId, ab, 'leitung');
	glocke({ id, miniId: kindId }, 'bestaetigt');
	return () => {
		const a = abschied(id);
		if (!a || a.zurueckAm) return;
		folgen();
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
	const merkmalVorher = $state.snapshot(demo.minisMerkmale[kindId]) as MiniMerkmale;
	const neu: MiniMerkmale = { ...merkmalVorher };
	delete neu.ausgeschieden;
	merkmaleSchreiben(kindId, neu);
	const a = demo.minisAbschiede.findLast(
		(x) => x.miniId === kindId && x.stand === 'bestaetigt' && !x.zurueckAm
	);
	if (a) a.zurueckAm = jetztLokal();
	const id = a?.id;
	return () => {
		if (demo.minisMerkmale[kindId]?.ausgeschieden) return;
		merkmaleSchreiben(kindId, merkmalVorher);
		const x = id ? abschied(id) : undefined;
		if (x) delete x.zurueckAm;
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
		.filter((t) => t && t < ab)
		.sort();
	const erster = tage[0] ?? veroeffentlicht.map((w) => w.beginn).sort()[0];
	return {
		name: mini.name,
		zeitraum: dankZeitraum({ ...(erster ? { erster } : {}), ab }),
		dienste: einsaetzeAlle().get(kindId)?.da ?? 0
	};
}
