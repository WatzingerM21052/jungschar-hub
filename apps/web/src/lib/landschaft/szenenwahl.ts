/*
 * Welche Szene zeigt die Startseite? (User 6.12.: „random durchwechseln mit
 * einer bestimmten Reihenfolge, damit jedes Mal drankommt, aber es trotzdem
 * random ist“.) Ein Kartenstapel je Welt und Tageszeit: gemischt, eine Karte
 * pro Besuch, erst wenn alle dran waren wird neu gemischt – und die erste
 * Karte des neuen Stapels ist nie die zuletzt gezeigte.
 *
 * Rein: Zufall und Speicher kommen von außen, damit es sich testen lässt.
 */

import type { Saison } from './saison.ts';

export interface SzenenSpeicher {
	lesen(schluessel: string): string | null;
	schreiben(schluessel: string, wert: string): void;
}

/* Was niemand im Schnee macht: draußen schlafen, baden, auf der Decke jausnen. */
const NICHT_IM_WINTER = new Set(
	'schlafen sterne wache verschlafen zaehneputzen jause almjause baden kanu kajak kuehe pfarrfest schaukel baumhaus abwasch basteln schnitzen'.split(
		' '
	)
);
/** Nur Szenen, die zur Jahreszeit passen. */
export const inSaison = <T extends { id: string }>(szenen: readonly T[], saison: Saison): T[] =>
	szenen.filter((s) => saison !== 'winter' || !NICHT_IM_WINTER.has(s.id));

type Stapel = { rest: string[]; zuletzt?: string };

function lesen(speicher: SzenenSpeicher, schluessel: string): Stapel {
	try {
		const roh = speicher.lesen(schluessel);
		const daten: unknown = roh ? JSON.parse(roh) : null;
		if (daten && typeof daten === 'object' && Array.isArray((daten as Stapel).rest)) {
			const { rest, zuletzt } = daten as Stapel;
			return {
				rest: rest.filter((id): id is string => typeof id === 'string'),
				zuletzt: typeof zuletzt === 'string' ? zuletzt : undefined
			};
		}
	} catch {
		// kaputter oder gesperrter Speicher: neu mischen
	}
	return { rest: [] };
}

/** Mischt (Fisher–Yates) und sorgt dafür, dass `nichtZuerst` nicht vorne liegt. */
export function mischen(
	ids: readonly string[],
	zufall: () => number,
	nichtZuerst?: string
): string[] {
	const karten = [...ids];
	for (let i = karten.length - 1; i > 0; i--) {
		const j = Math.floor(zufall() * (i + 1));
		[karten[i], karten[j]] = [karten[j], karten[i]];
	}
	if (karten.length > 1 && karten[0] === nichtZuerst) {
		const j = 1 + Math.floor(zufall() * (karten.length - 1));
		[karten[0], karten[j]] = [karten[j], karten[0]];
	}
	return karten;
}

/**
 * Zieht die nächste Szene aus dem Stapel für `schluessel` und merkt sich den Rest.
 * Szenen, die es nicht mehr gibt, fallen aus dem gespeicherten Stapel heraus.
 */
export function naechsteSzene(
	ids: readonly string[],
	schluessel: string,
	speicher: SzenenSpeicher,
	zufall: () => number = Math.random
): string | undefined {
	if (ids.length === 0) return undefined;
	const gueltig = new Set(ids);
	const stapel = lesen(speicher, schluessel);
	let rest = stapel.rest.filter((id) => gueltig.has(id));
	if (rest.length === 0) rest = mischen(ids, zufall, stapel.zuletzt);
	const [karte, ...uebrig] = rest;
	try {
		speicher.schreiben(schluessel, JSON.stringify({ rest: uebrig, zuletzt: karte }));
	} catch {
		// ohne Speicher eben jedes Mal zufällig
	}
	return karte;
}

/**
 * Die Szene, die gerade dran ist (zuletzt gezogen), ohne eine neue Karte zu
 * ziehen: So zeigt die Fußzeilen-Kulisse dieselbe Szene wie die Startseite.
 * Gibt es noch keine (oder nicht mehr), wird gezogen.
 */
export function aktuelleSzene(
	ids: readonly string[],
	schluessel: string,
	speicher: SzenenSpeicher,
	zufall: () => number = Math.random
): string | undefined {
	const { zuletzt } = lesen(speicher, schluessel);
	if (zuletzt && ids.includes(zuletzt)) return zuletzt;
	return naechsteSzene(ids, schluessel, speicher, zufall);
}

/** localStorage, abgesichert (privates Fenster, gesperrte Website-Daten). */
export const browserSpeicher: SzenenSpeicher = {
	lesen: (k) => {
		try {
			return localStorage.getItem(k);
		} catch {
			return null;
		}
	},
	schreiben: (k, v) => {
		try {
			localStorage.setItem(k, v);
		} catch {
			// egal
		}
	}
};
