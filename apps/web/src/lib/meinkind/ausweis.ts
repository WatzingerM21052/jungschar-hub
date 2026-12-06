import type { KalenderTermin } from '#lib/demo/termine.ts';
import type { MeinKindRechte } from '#lib/verwaltung/einwilligung.ts';
import {
	datenAktuellFaellig,
	gesundheitGueltig,
	sichtbareVorschlaege,
	widerrufLaeuftBis
} from '#lib/verwaltung/einwilligung.ts';
import type { Kind } from '#lib/verwaltung/modell.ts';

/*
 * Jungschar-Ausweis auf „Meine Kinder“ (Entwurf 6.12., „Kombi C4 + C5“):
 * immer genau drei Stempel, höchstens fünf Pass-Plätze und zwei Termine, damit
 * die Karte bei jeder Menge gleich groß und ruhig bleibt (User 6.12.).
 */

export type StempelId = 'stammblatt' | 'notfall' | 'einwilligungen';
/** `da` grün mit Haken, `offen` zu tun, `dringend` rot (Notfallkarte fehlt). */
export type StempelStatus = 'da' | 'offen' | 'dringend';
export type Stempel = {
	id: StempelId;
	titel: string;
	status: StempelStatus;
	/** Was zu tun ist (nur wenn nicht `da`), sonst ein ruhiger Zusatz oder nichts. */
	text?: string;
	/** Abschnitt im Stammblatt, zu dem der Stempel führt. */
	anker: 'stammdaten' | 'notfall' | 'einwilligungen';
};

const TITEL: Record<StempelId, string> = {
	stammblatt: 'Stammblatt',
	notfall: 'Notfallkarte',
	einwilligungen: 'Einwilligungen'
};

/**
 * Die drei Stempel eines Kindes, oder `null`, wenn die Eltern hier nichts mehr
 * entscheiden (volljähriges Mitglied mit eigenem Konto, Spez. §4.3).
 */
export function stempelFuer(
	kind: Kind,
	rechte: MeinKindRechte,
	stichtag: string,
	datum: (tag: string) => string
): Stempel[] | null {
	if (!rechte.daten && !rechte.erlaubnisse && !rechte.einwilligungen) return null;

	const vorschlaege = sichtbareVorschlaege(kind, rechte, stichtag).length;
	const stammblatt: Stempel =
		vorschlaege > 0
			? {
					id: 'stammblatt',
					titel: TITEL.stammblatt,
					status: 'offen',
					text: `${vorschlaege} ${vorschlaege === 1 ? 'Vorschlag' : 'Vorschläge'} bestätigen`,
					anker: 'stammdaten'
				}
			: rechte.daten && datenAktuellFaellig(kind, stichtag)
				? {
						id: 'stammblatt',
						titel: TITEL.stammblatt,
						status: 'offen',
						text: 'Daten bestätigen',
						anker: 'stammdaten'
					}
				: { id: 'stammblatt', titel: TITEL.stammblatt, status: 'da', anker: 'stammdaten' };

	const notfall: Stempel =
		rechte.daten && !gesundheitGueltig(kind.einwilligung, stichtag)
			? {
					id: 'notfall',
					titel: TITEL.notfall,
					status: 'dringend',
					text: 'Notfallkarte ausfüllen',
					anker: 'notfall'
				}
			: { id: 'notfall', titel: TITEL.notfall, status: 'da', anker: 'notfall' };

	const bis = widerrufLaeuftBis(kind.einwilligung, stichtag);
	const einwilligungen: Stempel =
		!kind.einwilligung.datenschutz && rechte.einwilligungen
			? {
					id: 'einwilligungen',
					titel: TITEL.einwilligungen,
					status: 'offen',
					text: 'Datenschutzinfo bestätigen',
					anker: 'einwilligungen'
				}
			: bis
				? {
						id: 'einwilligungen',
						titel: TITEL.einwilligungen,
						status: 'offen',
						text: `Widerruf läuft bis ${datum(bis)}`,
						anker: 'einwilligungen'
					}
				: {
						id: 'einwilligungen',
						titel: TITEL.einwilligungen,
						status: 'da',
						anker: 'einwilligungen'
					};

	return [stammblatt, notfall, einwilligungen];
}

/** Wie viele Stempel fehlen noch (für die Überschrift und den Bildschirmleser). */
export function offeneStempel(stempel: Stempel[] | null): number {
	return stempel ? stempel.filter((s) => s.status !== 'da').length : 0;
}

/**
 * Pass-Reihe mit festen `plaetze` (Standard 5): bis dahin alle Abzeichen und
 * leere Plätze, darüber `plaetze − 1` Abzeichen und der letzte Platz „+n“.
 */
export function passPlaetze<T>(
	abzeichen: readonly T[],
	plaetze = 5
): { sichtbar: T[]; mehr: number; frei: number } {
	if (abzeichen.length <= plaetze)
		return { sichtbar: [...abzeichen], mehr: 0, frei: plaetze - abzeichen.length };
	return {
		sichtbar: abzeichen.slice(0, plaetze - 1),
		mehr: abzeichen.length - (plaetze - 1),
		frei: 0
	};
}

/** Die nächsten `anzahl` Termine ab `heute` (heute zählt mit), nach Beginn sortiert. */
export function naechsteTermine(
	termine: readonly KalenderTermin[],
	heute: string,
	anzahl = 2
): KalenderTermin[] {
	return termine
		.filter((t) => t.start.slice(0, 10) >= heute)
		.sort((a, b) => a.start.localeCompare(b.start))
		.slice(0, anzahl);
}

/** Beitritt getrennt nach Jungschar-Gruppe und Minis (JJJJ-MM-TT). */
export type SeitAngaben = { jungschar?: string; minis?: string };

/**
 * „Jungschar seit“ und „Minis seit“ getrennt (User 6.12.: bei beidem genau
 * wissen). Jungschar gilt für jede Gruppe außer den Minis (und für Kinder
 * ohne Gruppe), mit dem Rückfall von {@link dabeiSeitVon}. Minis: erster
 * Dienst oder Ende der Vorbereitung, sonst Start des Jungscharjahrs.
 */
export function seitAngaben(
	gruppen: readonly string[],
	eingetragen: string | undefined,
	miniSeit: string | undefined,
	abzeichenDaten: readonly string[],
	stichtag: string
): SeitAngaben {
	const istMini = gruppen.includes('minis');
	const inGruppe = !istMini || gruppen.some((g) => g !== 'minis');
	return {
		jungschar: inGruppe ? dabeiSeitVon(eingetragen, abzeichenDaten, stichtag) : undefined,
		minis: istMini ? (miniSeit?.slice(0, 10) ?? dabeiSeitVon(undefined, [], stichtag)) : undefined
	};
}

/** Szene im Ausweis: Minis bei der Kirche, alle anderen Gruppen im Wald mit Zelt. */
export function ausweisSzene(gruppen: readonly string[]): 'kirche' | 'wald' {
	return gruppen.includes('minis') ? 'kirche' : 'wald';
}

/**
 * „Dabei seit“ (wie im Abenteuer-Pass): eingetragener Beitritt, sonst das
 * erste Abzeichen, sonst der Start des Jungscharjahrs (1. September).
 */
export function dabeiSeitVon(
	eingetragen: string | undefined,
	abzeichenDaten: readonly string[],
	stichtag: string
): string {
	if (eingetragen) return eingetragen;
	const erstes = [...abzeichenDaten].sort()[0];
	if (erstes) return erstes;
	const jahr = Number(stichtag.slice(0, 4));
	return `${Number(stichtag.slice(5, 7)) >= 9 ? jahr : jahr - 1}-09-01`;
}
