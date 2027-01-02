/**
 * „Wer war da?“ und Gerechtigkeit in der Testversion (Rework P9f1, Spez. §1,
 * §2 und §5). Die Regeln stehen in `lib/minis/gerechtigkeit.ts`, hier kommen
 * die Rechte des angemeldeten Kontos dazu (E-P9f-2):
 * - Leitung: wer den Plan führen darf (`darfPlanFuehren`), im ganzen
 *   Archivzeitraum, auch zum Korrigieren. Nur sie sieht Zahlen und frühere
 *   Erfassungen.
 * - Obermini: ein Konto, das für einen Mini mit Obermini-Merkmal handeln darf
 *   (Eltern bzw. das eigene Konto ab 14, `meineMiniIds`), wenn dieser beim
 *   Gottesdienst dient, binnen 7 Tagen und noch ohne Erfassung. Er sieht nur
 *   die Minis dieses einen Gottesdienstes und wählt nur unter ihnen.
 * - Andere Familien sehen von der Anwesenheit nichts.
 *
 * Bei Erfolg kommt eine `Umkehr` zurück, sonst `null`.
 */
import { teamNummern, wochenBeginn, wochenEnde, type Dienstwoche } from '../minis/dienstwochen';
import { extraZaehlliste } from '../minis/extras';
import {
	darfAbhaken,
	dienstZaehlung,
	einsaetze,
	eingeteiltBei,
	erfassungVon,
	vertretungsVorschlaege,
	zuErfassen,
	type Abhaker,
	type Einsatz,
	type MinisAnwesenheit,
	type Vorschlag,
	type ZuErfassen
} from '../minis/gerechtigkeit';
import { wochenDerAusgabe } from '../minis/katalog';
import { miniSeit } from '../minis/verlauf';
import { zuletztDran, type Dran } from '../minis/zuletzt';
import { meineMiniIds } from './familie.svelte';
import type { PlanGottesdienst } from './minis';
import {
	alleGottesdienste,
	alleMinis,
	alleMinisMitEhemaligen,
	darfPlanFuehren,
	istMeinKind,
	jetztLokal,
	planZeitraeume
} from './minisAktionen.svelte';
import { demo, demoJetzt, type Umkehr } from './zustand.svelte';

/** Die Oberminis, für die das angemeldete Konto handeln darf. Nie in der Leitungsansicht. */
export function meineOberminis(): string[] {
	if (demo.rolle === 'leitung') return [];
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nur gelesen, kein Zustand
	const ober = new Set(
		alleMinis()
			.filter((m) => m.obermini)
			.map((m) => m.id)
	);
	return meineMiniIds().filter((id) => ober.has(id));
}

/** Wer gerade abhaken würde: die Leitung, ein Obermini-Konto oder niemand. */
export function abhaker(): Abhaker | null {
	if (darfPlanFuehren()) return { art: 'leitung' };
	const oberminis = meineOberminis();
	return oberminis.length ? { art: 'obermini', oberminis } : null;
}

const wocheVon = (g: PlanGottesdienst): Dienstwoche | undefined => {
	const beginn = wochenBeginn(g.start.slice(0, 10));
	return demo.dienstwochen.find((w) => w.veroeffentlicht && w.beginn === beginn);
};

/** Was der Dialog „Wer war da?“ für einen Gottesdienst braucht. */
export type Abhaken = {
	woche: Dienstwoche;
	gottesdienst: PlanGottesdienst;
	/** Die Kacheln: wer laut Plan dient; in Wochen für alle alle Minis. */
	eingeteilt: string[];
	/** Nur Leitung: die übrigen Minis für „Jemand anderer war auch da“. */
	weitere: string[];
	/** Nur Leitung: die bestehende Erfassung zum Korrigieren. */
	bestehend?: string[];
};

/** `null`: Das angemeldete Konto darf diesen Gottesdienst nicht abhaken. */
export function abhakenFuer(gottesdienstId: string): Abhaken | null {
	const wer = abhaker();
	const g = alleGottesdienste().find((x) => x.id === gottesdienstId);
	const woche = g && wocheVon(g);
	if (!wer || !g || !woche) return null;
	const erlaubt = darfAbhaken({
		wer,
		woche,
		gottesdienst: g,
		vertretungen: demo.vertretungen,
		anwesenheiten: demo.minisAnwesenheit,
		jetzt: jetztLokal()
	});
	if (!erlaubt) return null;
	const eingeteilt = eingeteiltBei(woche, g.id, demo.vertretungen);
	// Der Obermini sieht nur die Minis dieses Gottesdienstes, keine früheren Erfassungen.
	if (wer.art === 'obermini') return { woche, gottesdienst: g, eingeteilt, weitere: [] };
	/*
	 * Review K1: Für einen Gottesdienst vor dem Abschied werden Ehemalige mit
	 * angeboten, sonst fehlt ein nachträglich abgehakter Dienst (auch auf
	 * dem Dankesblatt).
	 */
	const tag = g.start.slice(0, 10);
	const alle = alleMinisMitEhemaligen()
		.filter((m) => {
			const am = demo.minisMerkmale[m.id]?.ausgeschieden?.am;
			return !am || tag < am;
		})
		.map((m) => m.id)
		.filter((id) => woche.alle || !eingeteilt.includes(id));
	const bestehend = erfassungVon(demo.minisAnwesenheit, g.id)?.da;
	return {
		woche,
		gottesdienst: g,
		eingeteilt: woche.alle ? alle : eingeteilt,
		weitere: woche.alle ? [] : alle,
		...(bestehend ? { bestehend: [...bestehend] } : {})
	};
}

const kopie = (a: MinisAnwesenheit | undefined) =>
	a ? ($state.snapshot(a) as MinisAnwesenheit) : undefined;

/**
 * „Wer war da?“ speichern: ersetzt eine bestehende Erfassung (höchstens eine
 * je Gottesdienst). Der Obermini wählt nur unter den Eingeteilten, die
 * Leitung unter allen Minis. Leere Auswahl heißt „niemand da“. Die Umkehr
 * stellt den vorigen Stand her, solange seither niemand weiter geändert hat.
 */
export function anwesenheitSpeichern(gottesdienstId: string, da: readonly string[]): Umkehr | null {
	const wer = abhaker();
	const a = abhakenFuer(gottesdienstId);
	if (!wer || !a) return null;
	// P9f2b §3.3: Die Leitung darf auch Ehemalige abhaken (der Gottesdienst kann vor dem Abschied liegen).
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nur gelesen, kein Zustand
	const erlaubt = new Set(
		wer.art === 'obermini' ? a.eingeteilt : alleMinisMitEhemaligen().map((m) => m.id)
	);
	if (da.some((id) => !erlaubt.has(id))) return null;
	const neu: MinisAnwesenheit = {
		gottesdienstId,
		dienstwocheId: a.woche.id,
		da: da.filter((id, i) => da.indexOf(id) === i),
		erfasstVon: wer.art,
		erfasstAm: demoJetzt().toISOString()
	};
	const vorher = kopie(erfassungVon(demo.minisAnwesenheit, gottesdienstId));
	const ersetzen = (x: MinisAnwesenheit | undefined) => {
		const ohne = demo.minisAnwesenheit.filter((y) => y.gottesdienstId !== gottesdienstId);
		demo.minisAnwesenheit = x ? [...ohne, x] : ohne;
	};
	ersetzen(neu);
	const nachher = JSON.stringify(neu);
	return () => {
		const jetzt = kopie(erfassungVon(demo.minisAnwesenheit, gottesdienstId));
		if (JSON.stringify(jetzt) === nachher) ersetzen(vorher);
	};
}

/** Nur Leitung: die Gottesdienste für „Wer war da?“ in „Bitte erledigen“. */
export function offeneErfassungen(): ZuErfassen<PlanGottesdienst>[] {
	if (!darfPlanFuehren()) return [];
	return zuErfassen({
		wochen: demo.dienstwochen,
		gottesdienste: alleGottesdienste(),
		anwesenheiten: demo.minisAnwesenheit,
		jetzt: jetztLokal()
	});
}

/** Nur Leitung: die Erfassung eines Gottesdienstes (für „4 von 5 da“ im Plan). */
export function erfassungFuerLeitung(gottesdienstId: string): MinisAnwesenheit | undefined {
	return darfPlanFuehren() ? erfassungVon(demo.minisAnwesenheit, gottesdienstId) : undefined;
}

/** Was Zählung und „Zuletzt dran“ gleichermaßen brauchen (damit beide nie auseinanderlaufen). */
const zaehlDaten = () => ({
	wochen: demo.dienstwochen,
	gottesdienste: alleGottesdienste(),
	vertretungen: demo.vertretungen,
	anwesenheiten: demo.minisAnwesenheit,
	jetzt: jetztLokal(),
	extraDienste: extraZaehlliste(
		demo.minisExtras,
		demo.termine.filter((t) => t.extra),
		demo.abgesagt
	)
});

/** Nur Leitung: Einsätze der letzten 12 Monate je Mini; sonst leer. */
export function einsaetzeJetzt(): Map<string, Einsatz> {
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- frischer Wert, kein Zustand
	if (!darfPlanFuehren()) return new Map();
	return einsaetze(zaehlDaten());
}

/** Nur Leitung: letzter und nächster Dienst je Mini (Karten im Reiter „Minis“); sonst leer. */
export function dranJetzt(): Map<string, Dran> {
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- frischer Wert, kein Zustand
	if (!darfPlanFuehren()) return new Map();
	return zuletztDran(zaehlDaten());
}

/**
 * P9f2b T0g (vorgezogen aus Task 10): Einsätze aller Zeiten je Mini, ohne
 * Archivgrenze. Rechte prüft der Aufrufer.
 */
export function einsaetzeAlle(): Map<string, Einsatz> {
	return einsaetze({ ...zaehlDaten(), seit: '0000-01-01' });
}

/** Zahlen zu einem eigenen Mini in „Meine Minis“ (P9f2b §0b.3). */
export type MiniZahlen = {
	/** Team der nächsten (oder laufenden) eigenen Woche, je Ausgabe gezählt. */
	team?: number;
	/** Seit wann Mini: Aufnahme oder erste eigene veröffentlichte Woche (ISO-Tag, `miniSeit`). */
	seit?: string;
	/** Dienste aller Zeiten (`einsaetzeAlle`). */
	dienste: number;
};

/** Team einer veröffentlichten Woche, je Ausgabe gezählt (ohne Ausgabe: keins). */
export function teamDerWoche(w: Pick<Dienstwoche, 'id' | 'beginn'>): number | undefined {
	const ausgabe = demo.ausgaben.find((a) => w.beginn >= a.beginn && w.beginn <= a.ende);
	if (!ausgabe) return undefined;
	const veroeffentlicht = demo.dienstwochen.filter((x) => x.veroeffentlicht);
	return teamNummern(wochenDerAusgabe(ausgabe, veroeffentlicht)).get(w.id);
}

/** Nur für ein eigenes Mini-Kind, auch ehemalig (`istMeinKind`, P9f2b §3.3), sonst `undefined`. */
export function meineMiniZahlen(kindId: string): MiniZahlen | undefined {
	if (!istMeinKind(kindId)) return undefined;
	const heute = jetztLokal().slice(0, 10);
	const eigene = demo.dienstwochen
		.filter((w) => w.veroeffentlicht && !w.alle && w.minis.includes(kindId))
		.sort((a, b) => a.beginn.localeCompare(b.beginn));
	const naechste = eigene.find((w) => wochenEnde(w.beginn) >= heute);
	const team = naechste ? teamDerWoche(naechste) : undefined;
	// Wie der Verlauf (P9f2b §4.1): Aufnahme oder erste eigene Woche.
	const seit = miniSeit(kindId, demo.dienstwochen, demo.minisMerkmalVerlauf);
	return {
		...(team ? { team } : {}),
		...(seit ? { seit } : {}),
		dienste: einsaetzeAlle().get(kindId)?.da ?? 0
	};
}

/** Dienste eines eigenen Kindes in einem Kalenderjahr (Jahresrückblick, 0053). */
export function diensteImJahr(kindId: string, jahr: string): number {
	if (!istMeinKind(kindId)) return 0;
	const d = zaehlDaten();
	return (
		einsaetze({
			...d,
			gottesdienste: d.gottesdienste.filter((g) => g.start.startsWith(jahr)),
			extraDienste: d.extraDienste.filter((x) => x.start.startsWith(jahr)),
			seit: '0000-01-01'
		}).get(kindId)?.da ?? 0
	);
}

/** Nur Leitung: Dienste je Mini (für „Neuer Plan“ und die Vorschläge). */
export const dienstZaehlungJetzt = (): Map<string, number> => dienstZaehlung(einsaetzeJetzt());

/**
 * Nur Leitung: bis zu drei Vorschläge für „Jemanden eintragen“ (Spez. §3),
 * nach `vertretungsVorschlaege`. Ohne Recht oder unbekannte Vertretung leer.
 */
export function vorschlaegeFuer(vertretungId: string): Vorschlag[] {
	if (!darfPlanFuehren()) return [];
	const v = demo.vertretungen.find((x) => x.id === vertretungId);
	const woche = v && demo.dienstwochen.find((w) => w.id === v.dienstwocheId);
	const gottesdienst = v && alleGottesdienste().find((g) => g.id === v.gottesdienstId);
	if (!v || !woche || !gottesdienst) return [];
	return vertretungsVorschlaege({
		vertretung: v,
		minis: alleMinis(),
		woche,
		gottesdienst,
		vertretungen: demo.vertretungen,
		zeitraeume: planZeitraeume(),
		wochen: demo.dienstwochen,
		zaehlung: dienstZaehlungJetzt()
	});
}

/**
 * Obermini: die Gottesdienste, die das Konto gerade abhaken darf, nach
 * Beginn. Für die Leitung leer (sie hakt im Leitungsraum ab).
 */
export function meineAbhakbaren(): ZuErfassen<PlanGottesdienst>[] {
	if (demo.rolle === 'leitung' || !meineOberminis().length) return [];
	return zuErfassen({
		wochen: demo.dienstwochen,
		gottesdienste: alleGottesdienste(),
		anwesenheiten: demo.minisAnwesenheit,
		jetzt: jetztLokal()
	}).filter((e) => !!abhakenFuer(e.gottesdienst.id));
}
