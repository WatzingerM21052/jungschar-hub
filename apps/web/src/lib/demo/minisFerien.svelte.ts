/**
 * Ferien im Minis-Plan in der Testversion (Rework P9f2b, Spez.
 * docs/superpowers/specs/2026-11-20-rework-p9f2b-minis-design.md §2):
 * Ferien pflegen und die Ferien-Abfrage an die Familien.
 *
 * Rechte:
 * - Ferien pflegen, Abfrage starten, beenden, erinnern und den Stand sehen:
 *   nur wer den Plan führt (`darfPlanFuehren`).
 * - Antworten: nur die Familie für ihre aktiven Minis (`istMeinMini`),
 *   solange die Abfrage offen ist.
 *
 * Antworten werden zu normalen Zeiträumen „kann nicht“ (ganze Woche So–Sa)
 * mit der Markierung `ausAbfrage`; beim Ändern ersetzt die Antwort nur diese.
 * Bei Erfolg kommt eine `Umkehr` zurück, sonst `null`.
 */
import { tagPlus, wochenBeginn, wochenEnde } from '../minis/dienstwochen';
import {
	abfrageOffen,
	abfrageStand,
	darfErinnern,
	ferienFehler,
	ferienWochen,
	fristFehler,
	OOE_FERIEN,
	tagPunkt,
	type Ferien,
	type FerienAbfrage,
	type FerienAntwort,
	type FerienWoche
} from '../minis/ferien';
import { meineMiniIds } from './familie.svelte';
import type { MiniZeitraum } from './minis';
import { alleMinis, darfPlanFuehren, istMeinMini, jetztLokal } from './minisAktionen.svelte';
import { zeitraumMitExtras } from './minisExtras.svelte';
import { fruehesterStart, WOCHEN_MAX } from './minisPlanAktionen.svelte';
import {
	demo,
	kennungenFuerKind,
	melden as glockeMelden,
	meldungenEntfernen,
	neueId,
	type Umkehr
} from './zustand.svelte';

const heute = () => jetztLokal().slice(0, 10);
const kopie = <T>(x: T): T => $state.snapshot(x) as T;
const gleich = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Familie wie in `minisAus`: Eltern-Konto bzw. Hand-Verbindung, sonst das Kind selbst. */
const familieVon = (id: string) => {
	const m = alleMinis().find((x) => x.id === id);
	return m ? (m.familie ?? m.id) : undefined;
};
const meineAktiven = () => meineMiniIds().filter((id) => istMeinMini(id));
const meineFamilien = () =>
	[...new Set(meineAktiven().map(familieVon))].filter((f): f is string => !!f);

/** P9f2b S8: Reiter „Meine Wochen“, Fokus auf die Zeile in „Bitte antworten“. */
export const FERIEN_PFAD = '/minis?bereich=meine#antwort-ferien';

const glockeText = (frist: string) =>
	`Bitte bis ${tagPunkt(frist)} sagen, in welchen Ferienwochen ihr weg seid.`;

// ── Ferien pflegen ──────────────────────────────────────────────

/** Die Ferien der Pfarre, nach Beginn sortiert (Kopie). */
export function ferienJetzt(): Ferien[] {
	return kopie(demo.minisFerien).sort((a, b) => a.von.localeCompare(b.von));
}

export type FerienEingabe = { name: string; von: string; bis: string };

const sauber = (e: FerienEingabe): FerienEingabe => ({
	name: e.name.trim(),
	von: e.von,
	bis: e.bis
});

export function ferienErgaenzen(e: FerienEingabe): { id: string; umkehr: Umkehr } | null {
	if (!darfPlanFuehren() || ferienFehler(e)) return null;
	const id = neueId('ferien');
	demo.minisFerien.push({ id, ...sauber(e) });
	return {
		id,
		umkehr: () => {
			demo.minisFerien = demo.minisFerien.filter((f) => f.id !== id);
		}
	};
}

export function ferienAendern(id: string, e: FerienEingabe): Umkehr | null {
	const f = demo.minisFerien.find((x) => x.id === id);
	if (!darfPlanFuehren() || !f || ferienFehler(e)) return null;
	const vorher = kopie(f);
	Object.assign(f, sauber(e));
	const nachher = kopie(f);
	return () => {
		const jetzt = demo.minisFerien.find((x) => x.id === id);
		// Nur, solange die Ferien seither unverändert sind.
		if (jetzt && gleich(jetzt, nachher)) Object.assign(jetzt, vorher);
	};
}

export function ferienEntfernen(id: string): Umkehr | null {
	const index = demo.minisFerien.findIndex((x) => x.id === id);
	if (!darfPlanFuehren() || index < 0) return null;
	const weg = kopie(demo.minisFerien[index]);
	demo.minisFerien.splice(index, 1);
	return () => {
		if (!demo.minisFerien.some((x) => x.id === id)) demo.minisFerien.splice(index, 0, weg);
	};
}

/** Wieder die hinterlegten OÖ-Ferien; `null`, wenn sie schon gelten. */
export function ferienZuruecksetzen(): Umkehr | null {
	if (!darfPlanFuehren() || gleich(demo.minisFerien, OOE_FERIEN)) return null;
	const vorher = kopie(demo.minisFerien);
	demo.minisFerien = structuredClone(OOE_FERIEN) as Ferien[];
	return () => {
		demo.minisFerien = vorher;
	};
}

// ── Zeitraum des nächsten Plans ─────────────────────────────────

/**
 * Entwurf, sonst `fruehesterStart` plus `anzahl` Wochen. `ab`: die im Reiter
 * „Neuer Plan“ gewählte Startwoche ohne Entwurf (nie vor `fruehesterStart`).
 */
export function planZeitraum(
	anzahl: number = WOCHEN_MAX,
	ab?: string
): { von: string; bis: string } {
	const e = demo.minisEntwurf;
	if (e && e.wochen.length) {
		const beginne = e.wochen.map((w) => w.beginn).sort();
		return { von: beginne[0], bis: wochenEnde(beginne.at(-1)!) };
	}
	const frueh = fruehesterStart();
	const von = ab && wochenBeginn(ab) > frueh ? wochenBeginn(ab) : frueh;
	return { von, bis: tagPlus(von, 7 * anzahl - 1) };
}

export const ferienwochenImPlan = (anzahl?: number, ab?: string): FerienWoche[] => {
	const z = planZeitraum(anzahl, ab);
	return ferienWochen(demo.minisFerien, z.von, z.bis);
};

// ── Abfrage (Leitung) ───────────────────────────────────────────

export const offeneAbfrage = (): FerienAbfrage | undefined =>
	demo.minisFerienAbfragen.find((a) => abfrageOffen(a, heute()));

/** Die gefragten Wochen mit Namen; Ferien, die inzwischen fehlen, heißen „Ferien“. */
export const abfrageWochen = (a: FerienAbfrage): FerienWoche[] =>
	a.wochen.map(
		(b) =>
			ferienWochen(demo.minisFerien, b, b)[0] ?? {
				beginn: b,
				ferienId: '',
				name: 'Ferien',
				nummer: 0
			}
	);

export function abfrageStarten(frist: string, anzahl?: number, ab?: string): Umkehr | null {
	if (!darfPlanFuehren() || offeneAbfrage()) return null;
	const wochen = ferienwochenImPlan(anzahl, ab).map((w) => w.beginn);
	if (!wochen.length || fristFehler(frist, heute(), planZeitraum(anzahl, ab).von)) return null;
	const id = neueId('fa');
	demo.minisFerienAbfragen.push({
		id,
		wochen,
		frist,
		gestartet: jetztLokal(),
		antworten: [],
		nirgends: []
	});
	glockeMelden({
		id: `minis-ferien:${id}`,
		art: 'minis',
		text: glockeText(frist),
		pfad: FERIEN_PFAD,
		an: alleMinis().flatMap((m) => kennungenFuerKind(m.id))
	});
	// Zurück nur, solange noch niemand geantwortet hat.
	return () => {
		const a = demo.minisFerienAbfragen.find((x) => x.id === id);
		if (!a || a.antworten.length || a.nirgends.length) return;
		demo.minisFerienAbfragen = demo.minisFerienAbfragen.filter((x) => x.id !== id);
		meldungenEntfernen(`minis-ferien:${id}`);
	};
}

/** Die Familien können dann nicht mehr antworten; ihre Zeiträume bleiben. */
export function abfrageBeenden(): Umkehr | null {
	const a = offeneAbfrage();
	if (!darfPlanFuehren() || !a) return null;
	const id = a.id;
	a.beendet = jetztLokal();
	meldungenEntfernen(`minis-ferien:${id}`);
	return () => {
		const x = demo.minisFerienAbfragen.find((y) => y.id === id);
		if (x) delete x.beendet;
	};
}

/** Minis gruppiert nach Familie (Reihenfolge wie `alleMinis`). */
function familienDerMinis(): Map<string, { id: string; name: string }[]> {
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- frischer Wert, kein Zustand
	const gruppen = new Map<string, { id: string; name: string }[]>();
	for (const m of alleMinis()) {
		const f = m.familie ?? m.id;
		gruppen.set(f, [...(gruppen.get(f) ?? []), { id: m.id, name: m.name }]);
	}
	return gruppen;
}

function offeneFamilien(a: FerienAbfrage): string[] {
	return abfrageStand(a, [...familienDerMinis().keys()]).offen;
}

export function darfAbfrageErinnern(): boolean {
	const a = offeneAbfrage();
	return darfPlanFuehren() && !!a && darfErinnern(a, heute()) && offeneFamilien(a).length > 0;
}

/** Erneute Glocke an die Familien, die noch nicht geantwortet haben; einmal am Tag. */
export function abfrageErinnern(): boolean {
	if (!darfAbfrageErinnern()) return false;
	const a = offeneAbfrage()!;
	const gruppen = familienDerMinis();
	const an = offeneFamilien(a).flatMap((f) =>
		(gruppen.get(f) ?? []).flatMap((m) => kennungenFuerKind(m.id))
	);
	a.erinnert = heute();
	glockeMelden({
		id: `minis-ferien:${a.id}:erinnerung:${heute()}`,
		art: 'minis',
		text: glockeText(a.frist),
		pfad: FERIEN_PFAD,
		an
	});
	return true;
}

export type AbfrageStand = {
	geantwortet: number;
	gesamt: number;
	offen: { familie: string; namen: string[] }[];
};

export function abfrageStandJetzt(): AbfrageStand | undefined {
	const a = offeneAbfrage();
	if (!darfPlanFuehren() || !a) return undefined;
	const gruppen = familienDerMinis();
	const stand = abfrageStand(a, [...gruppen.keys()]);
	return {
		geantwortet: stand.geantwortet.length,
		gesamt: gruppen.size,
		offen: stand.offen.map((f) => ({
			familie: f,
			namen: (gruppen.get(f) ?? []).map((m) => m.name)
		}))
	};
}

// ── Antworten (Familie) ─────────────────────────────────────────

export type MeineFerienAbfrage = {
	abfrage: FerienAbfrage;
	wochen: FerienWoche[];
	kinder: { miniId: string; wochen: string[] }[];
	/** Alle eigenen Familien haben „nirgends weg“ gesagt. */
	nirgends: boolean;
};

export function meineFerienAbfrage(): MeineFerienAbfrage | undefined {
	if (demo.rolle === 'leitung') return undefined;
	const a = offeneAbfrage();
	const kinder = meineAktiven();
	if (!a || !kinder.length) return undefined;
	const familien = meineFamilien();
	return {
		abfrage: kopie(a),
		wochen: abfrageWochen(a),
		kinder: kinder.map((miniId) => ({
			miniId,
			wochen: [...(a.antworten.find((x) => x.miniId === miniId)?.wochen ?? [])]
		})),
		nirgends: familien.length > 0 && familien.every((f) => a.nirgends.includes(f))
	};
}

export const darfFerienAntworten = (miniId: string): boolean =>
	istMeinMini(miniId) && !!offeneAbfrage();

/** Zeiträume dieser Abfrage für ein Kind entfernen; gibt sie zum Wiederherstellen zurück. */
function abfrageZeitraeumeWeg(a: FerienAbfrage, miniId: string): MiniZeitraum[] {
	const weg = kopie(demo.zeitraeume.filter((z) => z.miniId === miniId && z.ausAbfrage === a.id));
	if (weg.length)
		demo.zeitraeume = demo.zeitraeume.filter(
			(z) => !(z.miniId === miniId && z.ausAbfrage === a.id)
		);
	return weg;
}

/**
 * Die Ferienwochen, in denen das Kind weg ist (auch keine = Antwort). Ersetzt
 * die frühere Antwort und nur die Zeiträume aus dieser Abfrage.
 */
export function ferienAntworten(miniId: string, wochen: readonly string[]): Umkehr | null {
	const a = offeneAbfrage();
	const familie = familieVon(miniId);
	if (!a || !familie || !darfFerienAntworten(miniId)) return null;
	if (wochen.some((b) => !a.wochen.includes(b))) return null;
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- frischer Wert, kein Zustand
	const auswahl = [...new Set(wochen)].sort();
	const alteAntworten = kopie(a.antworten);
	const alteNirgends = kopie(a.nirgends);
	const alteZeitraeume = abfrageZeitraeumeWeg(a, miniId);

	const zurueck: Umkehr[] = [];
	const ruecknahme = () => {
		for (const u of [...zurueck].reverse()) u();
		demo.zeitraeume.push(...alteZeitraeume);
		a.antworten = alteAntworten;
		a.nirgends = alteNirgends;
	};
	for (const b of auswahl) {
		const u = zeitraumMitExtras(miniId, b, wochenEnde(b), a.id);
		if (!u) {
			ruecknahme();
			return null;
		}
		zurueck.push(u);
	}
	const antwort: FerienAntwort = { familie, miniId, wochen: auswahl, am: jetztLokal() };
	a.antworten = [...a.antworten.filter((x) => x.miniId !== miniId), antwort];
	a.nirgends = a.nirgends.filter((f) => f !== familie);
	const id = a.id;
	return () => {
		const x = demo.minisFerienAbfragen.find((y) => y.id === id);
		if (!x) return;
		for (const u of [...zurueck].reverse()) u();
		demo.zeitraeume.push(...alteZeitraeume);
		x.antworten = alteAntworten;
		x.nirgends = alteNirgends;
	};
}

export const darfNirgendsWeg = (): boolean => meineAktiven().length > 0 && !!offeneAbfrage();

/** „Wir sind nirgends weg“: eigene Antworten und ihre Zeiträume weg, Familien in `nirgends`. */
export function nirgendsWeg(): Umkehr | null {
	const a = offeneAbfrage();
	if (!a || !darfNirgendsWeg()) return null;
	const kinder = meineAktiven();
	const familien = meineFamilien();
	const alteAntworten = kopie(a.antworten);
	const alteNirgends = kopie(a.nirgends);
	const alteZeitraeume = kinder.flatMap((k) => abfrageZeitraeumeWeg(a, k));
	a.antworten = a.antworten.filter((x) => !kinder.includes(x.miniId));
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- frischer Wert, kein Zustand
	a.nirgends = [...new Set([...a.nirgends, ...familien])];
	const id = a.id;
	return () => {
		const x = demo.minisFerienAbfragen.find((y) => y.id === id);
		if (!x) return;
		demo.zeitraeume.push(...alteZeitraeume);
		x.antworten = alteAntworten;
		x.nirgends = alteNirgends;
	};
}
