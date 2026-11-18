/**
 * Dienst-Börse (Extra-Dienste) und Proben der Minis in der Testversion
 * (Rework P9f2a, Spez. §1). Die Regeln stehen in `lib/minis/extras.ts`, hier
 * kommen die Rechte des angemeldeten Kontos dazu:
 * - Leitung (wer den Plan führen darf, `darfPlanFuehren`): Extra-Dienste und
 *   Proben eintragen, ändern, absagen; Meldungen bestätigen oder ablehnen;
 *   den Stand der Proben sehen.
 * - Familien, Jugendliche, Mitglieder: nur für die eigenen Minis
 *   (`meineMiniIds`) melden, zurückziehen (nur unbestätigt) und Proben
 *   beantworten. Nie in der Leitungsansicht.
 * - Notiz und Anhang eines Extra-Dienstes sind ab Beginn + 3 Tage nicht mehr
 *   lesbar (`extraBereinigt` beim Lesen); den Anhang gibt es nur im Tab.
 *
 * Bei Erfolg kommt eine `Umkehr` (bzw. eine ID) zurück, sonst `null`.
 */
import { kannMelden } from '../minis/dienstwochen';
import {
	EXTRA_GESUCHT_MAX,
	EXTRA_NOTIZ_MAX,
	besetzt,
	darfExtraMelden,
	extraBereinigt,
	extraTitel,
	probenStand,
	type ExtraArt,
	type ExtraDienst,
	type ExtraMeldung,
	type ProbeArt
} from '../minis/extras';
import { meineMiniIds } from './familie.svelte';
import { alleMinis, darfPlanFuehren, jetztLokal } from './minisAktionen.svelte';
import type { KalenderTermin } from './termine';
import { demo, neueId, type Umkehr } from './zustand.svelte';

export type ExtraSicht = { termin: KalenderTermin; extra: ExtraDienst; abgesagt: boolean }; // extra schon bereinigt
export type ProbeSicht = { termin: KalenderTermin; art: ProbeArt; abgesagt: boolean };

// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nur im Tab, die Anzeige hängt am Zustand
const anhaenge = new Map<string, string>(); // Termin-ID → Objekt-URL
function anhangWeg(terminId: string) {
	const url = anhaenge.get(terminId);
	if (url) URL.revokeObjectURL(url);
	anhaenge.delete(terminId);
}
export const anhangUrl = (terminId: string): string | undefined => anhaenge.get(terminId);

const istMeinMini = (id: string) => demo.rolle !== 'leitung' && meineMiniIds().includes(id);
const terminVon = (id: string) => demo.termine.find((t) => t.id === id);
const roh = (id: string) => demo.minisExtras.find((x) => x.terminId === id);
const abgesagt = (id: string) => demo.abgesagt.includes(id);

function sicht(t: KalenderTermin): ExtraSicht | undefined {
	const x = roh(t.id);
	return x && { termin: t, extra: extraBereinigt(x, t, jetztLokal()), abgesagt: abgesagt(t.id) };
}

/** Extra-Dienste, deren Beginn noch nicht vorbei ist, nach Beginn sortiert. */
export function extrasKommend(): ExtraSicht[] {
	const jetzt = jetztLokal();
	return demo.termine
		.filter((t) => t.extra && kannMelden(t, jetzt))
		.sort((a, b) => a.start.localeCompare(b.start))
		.flatMap((t) => sicht(t) ?? []);
}

export function extraVon(terminId: string): ExtraSicht | undefined {
	const t = terminVon(terminId);
	return t?.extra ? sicht(t) : undefined;
}

export function probenKommend(): ProbeSicht[] {
	const jetzt = jetztLokal();
	return demo.termine
		.filter((t) => t.probe && kannMelden(t, jetzt))
		.sort((a, b) => a.start.localeCompare(b.start))
		.map((t) => ({ termin: t, art: t.probe!, abgesagt: abgesagt(t.id) }));
}

/** Nicht abgesagt und noch offen, oder mit einem eigenen Kind gemeldet. */
export function gesuchtFuerMich(): ExtraSicht[] {
	const meine = meineMiniIds();
	return extrasKommend().filter(
		(s) =>
			!s.abgesagt && (!besetzt(s.extra) || s.extra.meldungen.some((m) => meine.includes(m.miniId)))
	);
}

/** Die Meldung eines eigenen Kindes (die Leitung sieht alle). */
export function meineMeldung(terminId: string, miniId: string): ExtraMeldung | undefined {
	if (!istMeinMini(miniId) && !darfPlanFuehren()) return undefined;
	return roh(terminId)?.meldungen.find((m) => m.miniId === miniId);
}

export function darfIchMelden(terminId: string, miniId: string): boolean {
	const x = roh(terminId);
	const t = terminVon(terminId);
	return (
		!!x &&
		!!t &&
		!abgesagt(terminId) &&
		istMeinMini(miniId) &&
		darfExtraMelden({
			extra: x,
			termin: t,
			miniId,
			zeitraeume: demo.zeitraeume,
			jetzt: jetztLokal()
		})
	);
}

export function extraMelden(terminId: string, miniId: string): Umkehr | null {
	const x = roh(terminId);
	if (!x || !darfIchMelden(terminId, miniId)) return null;
	x.meldungen.push({ miniId, bestaetigt: false });
	return () => {
		x.meldungen = x.meldungen.filter((m) => m.miniId !== miniId);
	};
}

/** Eigenes Kind, Meldung noch unbestätigt, vor Beginn. */
export function extraZurueckziehen(terminId: string, miniId: string): Umkehr | null {
	const x = roh(terminId);
	const t = terminVon(terminId);
	const m = x?.meldungen.find((y) => y.miniId === miniId && !y.bestaetigt);
	if (!x || !t || !m || !istMeinMini(miniId) || !kannMelden(t, jetztLokal())) return null;
	const vorher = { miniId: m.miniId, bestaetigt: m.bestaetigt };
	x.meldungen = x.meldungen.filter((y) => y.miniId !== miniId);
	return () => {
		x.meldungen.push(vorher);
	};
}

export function extraBestaetigen(terminId: string, miniId: string): Umkehr | null {
	const x = roh(terminId);
	const m = x?.meldungen.find((y) => y.miniId === miniId && !y.bestaetigt);
	if (!darfPlanFuehren() || !x || !m || besetzt(x) || abgesagt(terminId)) return null;
	m.bestaetigt = true;
	return () => {
		m.bestaetigt = false;
	};
}

export function extraAblehnen(terminId: string, miniId: string): Umkehr | null {
	const x = roh(terminId);
	const m = x?.meldungen.find((y) => y.miniId === miniId && !y.bestaetigt);
	if (!darfPlanFuehren() || !x || !m) return null;
	const vorher = { miniId: m.miniId, bestaetigt: m.bestaetigt };
	x.meldungen = x.meldungen.filter((y) => y.miniId !== miniId);
	return () => {
		x.meldungen.push(vorher);
	};
}

export type ExtraEingabe = {
	art: ExtraArt;
	titel?: string;
	start: string;
	ort: string;
	gesucht: number;
	notiz?: string;
	anhang?: { datei: File } | { behalten: true };
	gleichBestaetigt?: string[];
};

/** Gemeinsame Prüfung für Eintragen und Ändern. */
const eingabeGueltig = (e: ExtraEingabe): boolean =>
	Number.isInteger(e.gesucht) &&
	e.gesucht >= 1 &&
	e.gesucht <= EXTRA_GESUCHT_MAX &&
	e.start > jetztLokal() &&
	e.ort.trim() !== '' &&
	(e.notiz ?? '').length <= EXTRA_NOTIZ_MAX;

const anhangDaten = (datei: File) => ({ name: datei.name, typ: datei.type, groesse: datei.size });

/** Nur Leitung. Gibt die Termin-ID des neuen Extra-Dienstes zurück. */
export function extraEintragen(e: ExtraEingabe): string | null {
	if (!darfPlanFuehren() || !eingabeGueltig(e)) return null;
	const id = neueId('x');
	const bekannt = alleMinis().map((m) => m.id);
	const gleich = (e.gleichBestaetigt ?? [])
		.filter((m, i, alle) => bekannt.includes(m) && alle.indexOf(m) === i)
		.slice(0, e.gesucht);
	const extra: ExtraDienst = {
		terminId: id,
		art: e.art,
		gesucht: e.gesucht,
		meldungen: gleich.map((miniId) => ({ miniId, bestaetigt: true }))
	};
	const notiz = e.notiz?.trim();
	if (notiz) extra.notiz = notiz;
	if (e.anhang && 'datei' in e.anhang) {
		anhaenge.set(id, URL.createObjectURL(e.anhang.datei));
		extra.anhang = anhangDaten(e.anhang.datei);
	}
	demo.termine.push({
		id,
		start: e.start,
		titel: extraTitel(e.art, e.titel),
		ort: e.ort.trim(),
		gruppe: 'minis',
		extra: true
	});
	demo.minisExtras.push(extra);
	return id;
}

/** Nur Leitung. Meldungen bleiben, `gesucht` darf nicht unter die bestätigten fallen. */
export function extraAendern(terminId: string, e: ExtraEingabe): Umkehr | null {
	const t = terminVon(terminId);
	const x = roh(terminId);
	if (!darfPlanFuehren() || !t || !x || !t.extra || !eingabeGueltig(e)) return null;
	if (e.gesucht < x.meldungen.filter((m) => m.bestaetigt).length) return null;
	const terminVorher = $state.snapshot(t) as KalenderTermin;
	const extraVorher = $state.snapshot(x) as ExtraDienst;
	const urlVorher = anhaenge.get(terminId);
	Object.assign(t, { start: e.start, titel: extraTitel(e.art, e.titel), ort: e.ort.trim() });
	x.art = e.art;
	x.gesucht = e.gesucht;
	const notiz = e.notiz?.trim();
	if (notiz) x.notiz = notiz;
	else delete x.notiz;
	let urlNeu: string | undefined;
	if (e.anhang && 'datei' in e.anhang) {
		urlNeu = URL.createObjectURL(e.anhang.datei);
		anhaenge.set(terminId, urlNeu);
		x.anhang = anhangDaten(e.anhang.datei);
	} else if (!e.anhang) {
		// Die alte URL bleibt ungelöscht, damit die Umkehr den Anhang zurückgeben kann.
		anhaenge.delete(terminId);
		delete x.anhang;
	}
	return () => {
		Object.assign(t, terminVorher);
		x.art = extraVorher.art;
		x.gesucht = extraVorher.gesucht;
		x.notiz = extraVorher.notiz;
		if (x.notiz === undefined) delete x.notiz;
		x.anhang = extraVorher.anhang;
		if (x.anhang === undefined) delete x.anhang;
		if (urlNeu) URL.revokeObjectURL(urlNeu);
		if (urlVorher) anhaenge.set(terminId, urlVorher);
		else anhaenge.delete(terminId);
	};
}

/** Nur Leitung: Der Termin bleibt sichtbar als abgesagt, der Anhang ist weg. */
export function extraAbsagen(terminId: string): Umkehr | null {
	const t = terminVon(terminId);
	if (!darfPlanFuehren() || !t?.extra || abgesagt(terminId)) return null;
	demo.abgesagt.push(terminId);
	anhangWeg(terminId);
	return () => {
		demo.abgesagt = demo.abgesagt.filter((id) => id !== terminId);
	};
}

export type ProbeEingabe = {
	art: ProbeArt;
	titel: string;
	start: string;
	ende?: string;
	ort: string;
};

const probeGueltig = (e: ProbeEingabe): boolean =>
	e.titel.trim() !== '' &&
	e.ort.trim() !== '' &&
	e.start > jetztLokal() &&
	(!e.ende || e.ende > e.start);

/** Nur Leitung. Gibt die Termin-ID zurück. */
export function probeAnsetzen(e: ProbeEingabe): string | null {
	if (!darfPlanFuehren() || !probeGueltig(e)) return null;
	const id = neueId('p');
	demo.termine.push({
		id,
		start: e.start,
		...(e.ende ? { ende: e.ende } : {}),
		titel: e.titel.trim(),
		ort: e.ort.trim(),
		gruppe: 'minis',
		probe: e.art
	});
	return id;
}

export function probeAendern(terminId: string, e: ProbeEingabe): Umkehr | null {
	const t = terminVon(terminId);
	if (!darfPlanFuehren() || !t?.probe || !probeGueltig(e)) return null;
	const vorher = $state.snapshot(t) as KalenderTermin;
	Object.assign(t, { start: e.start, titel: e.titel.trim(), ort: e.ort.trim(), probe: e.art });
	if (e.ende) t.ende = e.ende;
	else delete t.ende;
	return () => {
		Object.assign(t, vorher);
		if (vorher.ende === undefined) delete t.ende;
	};
}

export function probeAbsagen(terminId: string): Umkehr | null {
	const t = terminVon(terminId);
	if (!darfPlanFuehren() || !t?.probe || abgesagt(terminId)) return null;
	demo.abgesagt.push(terminId);
	return () => {
		demo.abgesagt = demo.abgesagt.filter((id) => id !== terminId);
	};
}

/** Die Antwort eines eigenen Kindes (die Leitung sieht alle); sonst `undefined`. */
export function probeAntwort(terminId: string, miniId: string): boolean | undefined {
	if (!istMeinMini(miniId) && !darfPlanFuehren()) return undefined;
	return demo.minisProbenAntworten.find((a) => a.terminId === terminId && a.miniId === miniId)
		?.kommt;
}

export function probeBeantworten(terminId: string, miniId: string, kommt: boolean): Umkehr | null {
	const t = terminVon(terminId);
	if (!t?.probe || abgesagt(terminId) || !istMeinMini(miniId) || !kannMelden(t, jetztLokal()))
		return null;
	const vorige = demo.minisProbenAntworten.find(
		(a) => a.terminId === terminId && a.miniId === miniId
	);
	const vorher = vorige?.kommt;
	if (vorige) vorige.kommt = kommt;
	else demo.minisProbenAntworten.push({ terminId, miniId, kommt });
	return () => {
		if (vorher === undefined)
			demo.minisProbenAntworten = demo.minisProbenAntworten.filter(
				(a) => !(a.terminId === terminId && a.miniId === miniId)
			);
		else {
			const a = demo.minisProbenAntworten.find(
				(y) => y.terminId === terminId && y.miniId === miniId
			);
			if (a) a.kommt = vorher;
		}
	};
}

/** Nur Leitung. */
export function probenStandFuer(
	terminId: string
): { kommen: string[]; nicht: string[]; offen: string[] } | undefined {
	if (!darfPlanFuehren() || !terminVon(terminId)?.probe) return undefined;
	return probenStand(
		terminId,
		alleMinis().map((m) => m.id),
		demo.minisProbenAntworten
	);
}

/** Nur Leitung: unbestätigte Meldungen bei kommenden, nicht abgesagten Extra-Diensten. */
export function offeneExtraMeldungen(): {
	termin: KalenderTermin;
	extra: ExtraDienst;
	miniId: string;
}[] {
	if (!darfPlanFuehren()) return [];
	return extrasKommend()
		.filter((s) => !s.abgesagt)
		.flatMap((s) =>
			s.extra.meldungen
				.filter((m) => !m.bestaetigt)
				.map((m) => ({ termin: s.termin, extra: s.extra, miniId: m.miniId }))
		);
}
