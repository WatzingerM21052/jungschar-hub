/**
 * Minis nach Dienstwochen in der Testversion (Rework P9a, Spez.
 * docs/superpowers/specs/2026-11-14-rework-p9a-minis-design.md §2). Die
 * Logik steht in `lib/minis/dienstwochen.ts`, hier kommen die Startdaten und
 * die Brücken zum Demo-Zustand dazu:
 * - Minis sind Kinder mit der Gruppe `minis` (E-P9a-3): Mini-ID = Kind-ID,
 *   Geschwister über das gemeinsame Eltern-Konto, Obermini und „in
 *   Vorbereitung“ als Merkmal je Kind-ID.
 * - Gottesdienste sind Kalendertermine mit `gottesdienst: true` (E-P9a-4).
 * - Der Start-Plan ist ein veröffentlichter Vorschlag ab dem 11.10.2026.
 *
 * Alle Namen sind erfunden.
 */
import {
	gottesdiensteDerWoche,
	vorschlag,
	wochenEnde,
	tagPlus,
	dientBei,
	WOCHEN_VORAUS,
	type Dienstwoche,
	type Gottesdienst,
	type Mini,
	type Vertretung,
	type Zeitraum
} from '../minis/dienstwochen';
import { anzeigeNamen } from '../namen';
import type { Kind } from '../verwaltung/modell';
import { termine as starttermine, type KalenderTermin } from './termine';
import { startKinder } from './verwaltung';

/** Merkmale eines Minis, die die Minis-Verantwortlichen pflegen (P9b). */
export type MiniMerkmale = { obermini?: true; inVorbereitung?: true };

/** Ein Zeitraum „kann nicht“ im Demo-Zustand, mit eigener ID zum Löschen. */
export type MiniZeitraum = Zeitraum & { id: string };

/** Ein Gottesdienst mit Ort und Hinweis aus dem Kalender, für die Ansicht. */
export type PlanGottesdienst = Gottesdienst & { ort: string; hinweis?: string };

/**
 * Startmerkmale je Kind-ID: drei Oberminis (Elias, Hannah, Katharina), damit
 * jedes der drei Teams einen hat, und zwei Minis in Vorbereitung.
 */
export const startMinisMerkmale: Record<string, MiniMerkmale> = {
	'k-elias': { obermini: true },
	'k-hannah': { obermini: true },
	'k-katharina': { obermini: true },
	'k-amelie': { inVorbereitung: true },
	'k-rafael': { inVorbereitung: true }
};

/**
 * Die Minis aus den Kindern: alle aktiven Kinder mit der Gruppe `minis`.
 * `name` ist der Anzeigename (gleiche Vornamen mit Nachnamen-Initial).
 * Familie ist das erste Eltern-Konto; ein Kind ohne Eltern-Konto (Elias)
 * steht allein. `infoEltern` zählt bewusst nicht als Familie.
 */
export function minisAus(kinder: readonly Kind[], merkmale: Record<string, MiniMerkmale>): Mini[] {
	const minis = kinder.filter((k) => k.status === 'aktiv' && k.gruppen.includes('minis'));
	const namen = anzeigeNamen(minis);
	return minis.map((k) => ({
		id: k.id,
		name: namen.get(k.id) ?? k.vorname,
		obermini: !!merkmale[k.id]?.obermini,
		...(k.eltern[0] ? { familie: k.eltern[0] } : {}),
		...(merkmale[k.id]?.inVorbereitung ? { inVorbereitung: true } : {})
	}));
}

/** Die Gottesdienste aus den Kalenderterminen, zeitlich geordnet. Abgesagte fehlen. */
export function gottesdiensteAus(
	termine: readonly KalenderTermin[],
	abgesagt: readonly string[] = []
): PlanGottesdienst[] {
	return termine
		.filter((t) => t.gottesdienst && !abgesagt.includes(t.id))
		.map((t) => ({
			id: t.id,
			start: t.start,
			titel: t.titel,
			ort: t.ort,
			...(t.hinweis ? { hinweis: t.hinweis } : {}),
			...(t.feiertag ? { feiertag: true } : {})
		}))
		.sort((a, b) => a.start.localeCompare(b.start));
}

/** Lokale Zeit als „JJJJ-MM-TTTHH:MM“, vergleichbar mit den Kalenderzeiten (ohne „Z“). */
export function lokalIso(d: Date): string {
	const zwei = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}T${zwei(d.getHours())}:${zwei(d.getMinutes())}`;
}

/** „15.11. – 21.11.“: Zeitraum einer Dienstwoche wie am bisherigen Papierplan. */
export function wochenZeitraum(beginn: string): string {
	const kurz = (tag: string) => `${Number(tag.slice(8, 10))}.${Number(tag.slice(5, 7))}.`;
	return `${kurz(beginn)} – ${kurz(wochenEnde(beginn))}`;
}

/** Ist die Dienstwoche (Sonntag bis Samstag) am Stichtag noch nicht vorbei? */
export const wocheKommend = (w: Pick<Dienstwoche, 'beginn'>, heute: string): boolean =>
	wochenEnde(w.beginn) >= heute;

/**
 * Die veröffentlichten Wochen, in denen einer der Minis eingeteilt ist, dazu
 * die Wochen für alle, zeitlich geordnet.
 */
export function wochenDerMinis(
	wochen: readonly Dienstwoche[],
	miniIds: readonly string[]
): Dienstwoche[] {
	return wochen
		.filter((w) => w.veroeffentlicht && (w.alle || w.minis.some((id) => miniIds.includes(id))))
		.sort((a, b) => a.beginn.localeCompare(b.beginn));
}

/** Die nächste eigene Dienstwoche (ohne Wochen für alle), die am Stichtag noch läuft. */
export function naechsteDienstwoche(
	wochen: readonly Dienstwoche[],
	miniIds: readonly string[],
	heute: string
): Dienstwoche | undefined {
	return wochenDerMinis(wochen, miniIds).find((w) => !w.alle && wocheKommend(w, heute));
}

/** Ein Gottesdienst, bei dem einer der eigenen Minis dient. */
export type EigenerDienst = { woche: Dienstwoche; gottesdienst: PlanGottesdienst; mini: string };

/**
 * Der nächste Gottesdienst, bei dem einer der eigenen Minis dient (eigene
 * Dienstwoche bzw. bestätigte Vertretung, `dientBei`). Es zählt der Tag:
 * Am Stichtag selbst ist der Gottesdienst noch nicht vergangen.
 */
export function naechsterDienst(eingabe: {
	wochen: readonly Dienstwoche[];
	gottesdienste: readonly PlanGottesdienst[];
	vertretungen: readonly Vertretung[];
	miniIds: readonly string[];
	heute: string;
}): EigenerDienst | undefined {
	const { wochen, gottesdienste, vertretungen, miniIds, heute } = eingabe;
	const geordnet = wochen
		.filter((w) => w.veroeffentlicht && !w.alle && wocheKommend(w, heute))
		.sort((a, b) => a.beginn.localeCompare(b.beginn));
	for (const woche of geordnet)
		for (const g of gottesdiensteDerWoche(gottesdienste, woche.beginn)) {
			if (g.start.slice(0, 10) < heute) continue;
			const mini = dientBei(woche, g.id, vertretungen).find((id) => miniIds.includes(id));
			if (mini) return { woche, gottesdienst: g, mini };
		}
	return undefined;
}

/** Der erste Sonntag des Start-Plans (wie am bisherigen Papierplan). */
export const PLAN_AB = '2026-10-11';
/** In dieser Woche sind alle Minis gebeten zu kommen (Weihnachten). */
export const WEIHNACHTEN = '2026-12-24';
/** Letzter Tag des Prüffensters: Die Demo-Stichtage liegen zwischen 13.10. und 12.12. */
const FENSTER_ENDE = '2026-12-12';

const startMinis = minisAus(startKinder, startMinisMerkmale);
const startGottesdienste = gottesdiensteAus(starttermine);

/** Der veröffentlichte Start-Plan: 13 Wochen ab dem 11.10.2026, aus `vorschlag()`. */
export const startDienstwochen: Dienstwoche[] = vorschlag({
	minis: startMinis,
	ab: PLAN_AB,
	wochen: WOCHEN_VORAUS,
	alleWochen: [WEIHNACHTEN]
}).wochen.map((w) => ({ ...w, veroeffentlicht: true }));

/*
 * Start-Vertretungen und -Zeiträume (Spez. §2): Sie liegen alle in Wochen
 * nach dem Prüffenster, damit an jedem Stichtag dasselbe gilt. Ausgesucht
 * werden sie aus dem berechneten Plan, nicht von Hand, damit sie zu den
 * Teams passen:
 * - „Noch ohne Vertretung“ in einer Woche ohne Jonas und Sophie, damit
 *   Jonas (Familie Berger) übernehmen darf.
 * - „Warten auf Bestätigung“: übernimmt jemand, der in der Woche nicht
 *   eingeteilt ist, weder Jonas noch Sophie.
 * - Ein Zeitraum für Jonas in einer Woche, in der er nicht eingeteilt ist und
 *   die nicht die der offenen Vertretung ist.
 */
const JONAS = 'k-jonas';
const SOPHIE = 'k-sophie';
const nachFenster = startDienstwochen.filter((w) => !w.alle && w.beginn > FENSTER_ENDE);
const ersterGottesdienst = (w: Dienstwoche) =>
	gottesdiensteDerWoche(startGottesdienste, w.beginn)[0];

const offenWoche = nachFenster.find((w) => !w.minis.includes(JONAS) && !w.minis.includes(SOPHIE))!;
const wartWoche = nachFenster.find((w) => w !== offenWoche) ?? offenWoche;
const fremd = (id: string) => id !== JONAS && id !== SOPHIE;
const fixeMinis = startMinis.filter((m) => !m.inVorbereitung).map((m) => m.id);
const offenVon = offenWoche.minis.find(fremd)!;
const wartVon = wartWoche.minis.find((id) => fremd(id) && id !== offenVon)!;
const wartUebernimmt = fixeMinis.find((id) => fremd(id) && !wartWoche.minis.includes(id))!;
const zeitWoche = nachFenster.find((w) => !w.minis.includes(JONAS) && w !== offenWoche)!;

export const startVertretungen: Vertretung[] = [
	{
		id: 'v-start-offen',
		dienstwocheId: offenWoche.id,
		gottesdienstId: ersterGottesdienst(offenWoche).id,
		von: offenVon,
		bestaetigt: false
	},
	{
		id: 'v-start-wartet',
		dienstwocheId: wartWoche.id,
		gottesdienstId: ersterGottesdienst(wartWoche).id,
		von: wartVon,
		uebernimmt: wartUebernimmt,
		bestaetigt: false
	}
];

/** Jonas kann von Montag bis Mittwoch nicht (Woche ohne eigenen Dienst). */
export const startZeitraeume: MiniZeitraum[] = [
	{
		id: 'z-start-jonas',
		miniId: JONAS,
		von: tagPlus(zeitWoche.beginn, 1),
		bis: tagPlus(zeitWoche.beginn, 3)
	}
];
