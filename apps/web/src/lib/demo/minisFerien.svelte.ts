/**
 * Ferien im Minis-Plan in der Testversion (Rework P9f2b, Spez.
 * docs/archiv/specs/2026-11-20-rework-p9f2b-minis-design.md §2):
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
import { neueKennung } from '../kennung';
import { tagPlus, wochenBeginn, wochenEnde } from '../minis/dienstwochen';
import {
	abfrageOffen,
	abfrageStand,
	abfrageTage,
	abfrageWochenIm,
	darfErinnern,
	ferienFehler,
	ferienLuecke,
	ferienSonntage,
	ferienWochen,
	fristFehler,
	ooeFerien,
	tagPunkt,
	type Ferien,
	type FerienAbfrage,
	type FerienAntwort,
	type FerienSonntage,
	type FerienWoche
} from '../minis/ferien';
import { meineMiniIds } from './familie.svelte';
import type { MiniZeitraum } from './minis';
import {
	alleGottesdienste,
	alleMinis,
	darfPlanFuehren,
	istMeinMini,
	jetztLokal
} from './minisAktionen.svelte';
import { zeitraumMitExtras } from './minisExtras.svelte';
import { fruehesterStart, WOCHEN_MAX } from './minisPlanAktionen.svelte';
import {
	demo,
	kennungenFuerKind,
	melden as glockeMelden,
	meldungenEntfernen,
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
/**
 * Erster Ferientag der Abfrage: Beginn der ersten gefragten Woche, oder der
 * spätere Ferienbeginn darin.
 */
function ferienBeginn(wochen: readonly string[]): string | undefined {
	const erste = [...wochen].sort()[0];
	if (!erste) return undefined;
	const w = abfrageWochenIm(demo.minisFerien, gottesdienstTage(), erste, erste)[0];
	const von = demo.minisFerien.find((f) => f.id === w?.ferienId)?.von;
	return von && von > erste ? von : erste;
}
/**
 * Gesamt-Review K5: Wer laut bestätigtem Abschied vor (oder am) ersten
 * Ferientag aufhört, wird nicht nach den Ferien gefragt.
 */
const gefragt = (miniId: string, wochen: readonly string[]): boolean => {
	const am = demo.minisMerkmale[miniId]?.ausgeschieden?.am;
	const beginn = ferienBeginn(wochen);
	return !am || !beginn || am > beginn;
};
const meineAktiven = () => meineMiniIds().filter((id) => istMeinMini(id));
/** Eigene Minis, die diese Abfrage betrifft. */
const meineGefragten = (a: FerienAbfrage) => meineAktiven().filter((id) => gefragt(id, a.wochen));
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
	const id = neueKennung('ferien');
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
		// Nur, solange die Ferien seither unverändert sind (Review K5: sonst sagen, warum).
		if (!jetzt || !gleich(jetzt, nachher))
			return 'Geht nicht mehr: Die Ferien wurden inzwischen geändert.';
		Object.assign(jetzt, vorher);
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
	const standard = ooeFerien(heute());
	if (!darfPlanFuehren() || gleich(demo.minisFerien, standard)) return null;
	const vorher = kopie(demo.minisFerien);
	demo.minisFerien = standard;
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

const gottesdienstTage = () => alleGottesdienste().map((g) => g.start.slice(0, 10));

/** Wochen, nach denen die Abfrage fragt: Ferienwochen und Teilwochen mit Gottesdienst in den Ferien. */
export const abfrageWochenImPlan = (anzahl?: number, ab?: string): FerienWoche[] => {
	const z = planZeitraum(anzahl, ab);
	return abfrageWochenIm(demo.minisFerien, gottesdienstTage(), z.von, z.bis);
};

/** Review W3: ab wann im Planzeitraum keine Ferien hinterlegt sind (sonst `undefined`). */
export const ferienLueckeImPlan = (anzahl?: number, ab?: string): string | undefined => {
	const z = planZeitraum(anzahl, ab);
	return ferienLuecke(demo.minisFerien, z.von, z.bis);
};

// ── Abfrage (Leitung) ───────────────────────────────────────────

export const offeneAbfrage = (): FerienAbfrage | undefined =>
	demo.minisFerienAbfragen.find((a) => abfrageOffen(a, heute()));

/** Die gefragten Wochen mit Namen; Ferien, die inzwischen fehlen, heißen „Ferien“. */
export const abfrageWochen = (a: FerienAbfrage): FerienWoche[] =>
	a.wochen.map(
		(b) =>
			abfrageWochenIm(demo.minisFerien, gottesdienstTage(), b, b)[0] ?? {
				beginn: b,
				ferienId: '',
				name: 'Ferien',
				nummer: 0
			}
	);

export function abfrageStarten(frist: string, anzahl?: number, ab?: string): Umkehr | null {
	if (!darfPlanFuehren() || offeneAbfrage()) return null;
	const wochen = abfrageWochenImPlan(anzahl, ab).map((w) => w.beginn);
	if (!wochen.length || fristFehler(frist, heute(), planZeitraum(anzahl, ab).von)) return null;
	const id = neueKennung('fa');
	demo.minisFerienAbfragen.push({
		id,
		wochen,
		frist,
		gestartet: jetztLokal(),
		antworten: []
	});
	glockeMelden({
		id: `minis-ferien:${id}`,
		art: 'minis',
		text: glockeText(frist),
		pfad: FERIEN_PFAD,
		an: alleMinis()
			.filter((m) => gefragt(m.id, wochen))
			.flatMap((m) => kennungenFuerKind(m.id)),
		// Review K7: nach der Frist verschwindet die Glocke.
		bis: frist
	});
	// Zurück nur, solange noch niemand geantwortet hat (Review K5: sonst sagen, warum).
	return () => {
		const a = demo.minisFerienAbfragen.find((x) => x.id === id);
		if (!a) return;
		if (a.antworten.length) return 'Geht nicht mehr: Es hat schon jemand geantwortet.';
		demo.minisFerienAbfragen = demo.minisFerienAbfragen.filter((x) => x.id !== id);
		meldungenEntfernen(`minis-ferien:${id}`);
	};
}

/** Die Familien können dann nicht mehr antworten; ihre Zeiträume bleiben. */
export function abfrageBeenden(): Umkehr | null {
	const a = offeneAbfrage();
	if (!darfPlanFuehren() || !a) return null;
	const id = a.id;
	const praefix = `minis-ferien:${id}`;
	// Review K4: Die Glocken kommen mit „Rückgängig“ zurück.
	const glocken = kopie(
		demo.meldungen.filter((m) => m.id === praefix || m.id.startsWith(`${praefix}:`))
	);
	a.beendet = jetztLokal();
	meldungenEntfernen(praefix);
	return () => {
		const x = demo.minisFerienAbfragen.find((y) => y.id === id);
		if (!x) return;
		delete x.beendet;
		const da = demo.meldungen.map((m) => m.id);
		demo.meldungen = [...demo.meldungen, ...glocken.filter((m) => !da.includes(m.id))];
	};
}

/** Gefragte Minis gruppiert nach Familie (Reihenfolge wie `alleMinis`). */
function familienDerMinis(a: FerienAbfrage): Map<string, { id: string; name: string }[]> {
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- frischer Wert, kein Zustand
	const gruppen = new Map<string, { id: string; name: string }[]>();
	for (const m of alleMinis().filter((x) => gefragt(x.id, a.wochen))) {
		const f = m.familie ?? m.id;
		gruppen.set(f, [...(gruppen.get(f) ?? []), { id: m.id, name: m.name }]);
	}
	return gruppen;
}

const nurIds = (gruppen: Map<string, { id: string }[]>): Map<string, string[]> =>
	new Map([...gruppen].map(([f, minis]) => [f, minis.map((m) => m.id)]));

function offeneFamilien(a: FerienAbfrage): string[] {
	return abfrageStand(a, nurIds(familienDerMinis(a))).offen;
}

export function darfAbfrageErinnern(): boolean {
	const a = offeneAbfrage();
	return darfPlanFuehren() && !!a && darfErinnern(a, heute()) && offeneFamilien(a).length > 0;
}

/** Erneute Glocke an die Familien, die noch nicht geantwortet haben; einmal am Tag. */
export function abfrageErinnern(): boolean {
	if (!darfAbfrageErinnern()) return false;
	const a = offeneAbfrage()!;
	const gruppen = familienDerMinis(a);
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
	const gruppen = familienDerMinis(a);
	const stand = abfrageStand(a, nurIds(gruppen));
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
	/** P9f2c: je Ferien die Häkchen „auch Sonntag davor/danach“. */
	sonntage: FerienSonntage[];
	/**
	 * Je eigenem Mini: die Wochen „weg“ (aus den Zeiträumen der Abfrage, Review
	 * K3: über „Wann … nicht kann“ Gelöschtes zählt nicht mehr) und ob es
	 * geantwortet hat.
	 */
	kinder: { miniId: string; wochen: string[]; sonntage: string[]; geantwortet: boolean }[];
	/** Alle eigenen Minis haben geantwortet (Review W2). */
	beantwortet: boolean;
	/** Alle haben geantwortet, keines ist weg. */
	nirgends: boolean;
};

export function meineFerienAbfrage(): MeineFerienAbfrage | undefined {
	if (demo.rolle === 'leitung') return undefined;
	const a = offeneAbfrage();
	const minis = a ? meineGefragten(a) : [];
	if (!a || !minis.length) return undefined;
	const wochen = abfrageWochen(a);
	const sonntage = erlaubteSonntage(wochen);
	const kinder = minis.map((miniId) => {
		const zeiten = demo.zeitraeume.filter((z) => z.miniId === miniId && z.ausAbfrage === a.id);
		const da = (von: string, bis: string) => zeiten.some((z) => z.von === von && z.bis === bis);
		// P9f2c: Ein Sonntag allein ist keine Woche. Wochen über ihren Beginn
		// zuordnen (Review: verschieben sich die Ferien um einen Tag, bleibt die
		// Antwort erhalten), einzelne Sonntage zählen dabei nicht.
		const sonntagAllein = (z: MiniZeitraum) =>
			z.von === z.bis && sonntageListe(sonntage).includes(z.von);
		return {
			miniId,
			wochen: wochen
				.filter((w) => zeiten.some((z) => !sonntagAllein(z) && wochenBeginn(z.von) === w.beginn))
				.map((w) => w.beginn),
			sonntage: sonntageListe(sonntage).filter((t) => da(t, t)),
			geantwortet: a.antworten.some((x) => x.miniId === miniId)
		};
	});
	const beantwortet = kinder.every((k) => k.geantwortet);
	return {
		abfrage: kopie(a),
		wochen,
		sonntage,
		kinder,
		beantwortet,
		nirgends: beantwortet && kinder.every((k) => !k.wochen.length && !k.sonntage.length)
	};
}

export const darfFerienAntworten = (miniId: string): boolean => {
	const a = offeneAbfrage();
	return istMeinMini(miniId) && !!a && gefragt(miniId, a.wochen);
};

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
 * Tage mit Gottesdienst für die Sonntags-Häkchen. Reicht der Kalender noch
 * nicht bis zu einem Sonntag, zählt er mit: Sonntags ist Gottesdienst, nur
 * ein schon eingetragener Kalender kann das Gegenteil zeigen.
 */
function sonntagsTage(wochen: readonly FerienWoche[]): string[] {
	const tage = gottesdienstTage();
	const bekannt = [...tage].sort().at(-1) ?? '';
	const sonntage = wochen.flatMap((w) => [-7, 0, 7, 14].map((n) => tagPlus(w.beginn, n)));
	return [...tage, ...sonntage.filter((t) => t > bekannt)];
}

/** P9f2c: Sonntage davor/danach mit Gottesdienst, die zu den Ferien der Abfrage passen. */
const erlaubteSonntage = (wochen: readonly FerienWoche[]): FerienSonntage[] =>
	ferienSonntage(demo.minisFerien, wochen, sonntagsTage(wochen)).map((f) => ({
		ferienId: f.ferienId,
		name: f.name,
		...(f.davor && f.davor >= heute() ? { davor: f.davor } : {}),
		...(f.danach && f.danach >= heute() ? { danach: f.danach } : {})
	}));
const sonntageListe = (s: readonly FerienSonntage[]): string[] =>
	s.flatMap((f) => [f.davor, f.danach].filter((t): t is string => !!t));

/**
 * Die Ferienwochen, in denen das Kind weg ist (auch keine = Antwort), dazu
 * angehakte Sonntage davor/danach (P9f2c), je als eigene Abwesenheit eines
 * Tages. Ersetzt die frühere Antwort und nur die Zeiträume aus dieser Abfrage.
 */
export function ferienAntworten(
	miniId: string,
	wochen: readonly string[],
	sonntage: readonly string[] = []
): Umkehr | null {
	const a = offeneAbfrage();
	const familie = familieVon(miniId);
	if (!a || !familie || !darfFerienAntworten(miniId)) return null;
	if (wochen.some((b) => !a.wochen.includes(b))) return null;
	const erlaubt = sonntageListe(erlaubteSonntage(abfrageWochen(a)));
	if (sonntage.some((t) => !erlaubt.includes(t))) return null;
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- frischer Wert, kein Zustand
	const auswahl = [...new Set(wochen)].sort();
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- frischer Wert, kein Zustand
	const tage = [...new Set(sonntage)].sort();
	const alteAntworten = kopie(a.antworten);
	const alteZeitraeume = abfrageZeitraeumeWeg(a, miniId);
	const wochenInfo = abfrageWochen(a);

	const zurueck: Umkehr[] = [];
	const ruecknahme = () => {
		for (const u of [...zurueck].reverse()) u();
		demo.zeitraeume.push(...alteZeitraeume);
		a.antworten = alteAntworten;
	};
	for (const b of auswahl) {
		const w = wochenInfo.find((x) => x.beginn === b);
		const { von, bis } = w ? abfrageTage(w) : { von: b, bis: wochenEnde(b) };
		const u = zeitraumMitExtras(miniId, von, bis, a.id);
		if (!u) {
			ruecknahme();
			return null;
		}
		zurueck.push(u);
	}
	for (const t of tage) {
		const u = zeitraumMitExtras(miniId, t, t, a.id);
		if (!u) {
			ruecknahme();
			return null;
		}
		zurueck.push(u);
	}
	const antwort: FerienAntwort = {
		familie,
		miniId,
		wochen: auswahl,
		...(tage.length ? { sonntage: tage } : {}),
		am: jetztLokal()
	};
	a.antworten = [...a.antworten.filter((x) => x.miniId !== miniId), antwort];
	const id = a.id;
	return () => {
		const x = demo.minisFerienAbfragen.find((y) => y.id === id);
		if (!x) return;
		for (const u of [...zurueck].reverse()) u();
		demo.zeitraeume.push(...alteZeitraeume);
		x.antworten = alteAntworten;
	};
}

export const darfNirgendsWeg = (): boolean => {
	const a = offeneAbfrage();
	return !!a && meineGefragten(a).length > 0;
};

/**
 * „Wir sind nirgends weg“: je eigenem Mini eine Antwort ohne Wochen, die
 * Zeiträume aus dieser Abfrage fallen weg (Review W2: gilt nur für die
 * eigenen Minis, nicht für die ganze Familie).
 */
export function nirgendsWeg(): Umkehr | null {
	const a = offeneAbfrage();
	if (!a || !darfNirgendsWeg()) return null;
	const kinder = meineGefragten(a);
	const alteAntworten = kopie(a.antworten);
	const alteZeitraeume = kinder.flatMap((k) => abfrageZeitraeumeWeg(a, k));
	const am = jetztLokal();
	a.antworten = [
		...a.antworten.filter((x) => !kinder.includes(x.miniId)),
		...kinder.map((miniId) => ({ familie: familieVon(miniId) ?? miniId, miniId, wochen: [], am }))
	];
	const id = a.id;
	return () => {
		const x = demo.minisFerienAbfragen.find((y) => y.id === id);
		if (!x) return;
		demo.zeitraeume.push(...alteZeitraeume);
		x.antworten = alteAntworten;
	};
}
