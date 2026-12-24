/*
 * Hell oder Dunkel (7.12., Issue #41): eigener Schalter neben dem Theme.
 * Standard ist seit der Runde 7.12. „Wie das Gerät“. „Hell“ lässt alles,
 * wie es war (kein Attribut); „Dunkel“ setzt
 * `data-modus="dunkel"` am <html>, die Farben stehen in `design/dunkel.css`.
 * „Wie das Gerät“ folgt der Einstellung des Geräts und wechselt mit ihr.
 *
 * Damit beim Laden nichts aufblitzt, setzt `static/theme-start.js` das
 * Attribut schon vor dem ersten Bild (gleiche Regeln, geprüft in
 * `themes.spec.ts`). Gespeichert wird nur auf diesem Gerät.
 */

export const MODI = ['tageszeit', 'hell', 'dunkel', 'geraet'] as const;
export type Modus = (typeof MODI)[number];
export const STANDARD_MODUS: Modus = 'tageszeit';
export const MODUS_SCHLUESSEL = 'jh.modus';

export const MODUS_NAME: Record<Modus, string> = {
	hell: 'Hell',
	dunkel: 'Dunkel',
	geraet: 'Wie das Gerät',
	tageszeit: 'Nach Tageszeit'
};

const istModus = (wert: unknown): wert is Modus =>
	typeof wert === 'string' && (MODI as readonly string[]).includes(wert);

function laden(): Modus {
	try {
		const roh = localStorage.getItem(MODUS_SCHLUESSEL);
		if (istModus(roh)) return roh;
	} catch {
		/* kein Speicher: Standard */
	}
	return STANDARD_MODUS;
}

let gewaehlt = $state<Modus>(laden());

/** Die Wahl (hell, dunkel oder wie das Gerät). */
export function modus(): Modus {
	return gewaehlt;
}

export function modusSetzen(m: Modus): void {
	if (!istModus(m)) return;
	gewaehlt = m;
	try {
		if (m === STANDARD_MODUS) localStorage.removeItem(MODUS_SCHLUESSEL);
		else localStorage.setItem(MODUS_SCHLUESSEL, m);
	} catch {
		/* nur für die Sitzung */
	}
}

/** Für Tests: zurück zum Standard, Speicher leer. */
export function modusZuruecksetzen(): void {
	gewaehlt = STANDARD_MODUS;
	try {
		localStorage.removeItem(MODUS_SCHLUESSEL);
	} catch {
		/* egal */
	}
}

import { uhrTageszeit } from './uhr.svelte.ts';
import type { Tageszeit } from '#lib/tageszeit.ts';

const DUNKLES_GERAET = '(prefers-color-scheme: dark)';

/**
 * Ist es mit dieser Wahl gerade dunkel? „Nach Tageszeit“ (Entwurf 12.12.):
 * dunkel, solange Nacht ist, sonst hell – passend zum Himmel.
 */
export function istDunkel(m: Modus, geraetDunkel: boolean, nachts = false): boolean {
	return m === 'dunkel' || (m === 'geraet' && geraetDunkel) || (m === 'tageszeit' && nachts);
}

let geraetDunkel = $state(false);

/** Wäre es mit der jetzigen Wahl zu dieser Tageszeit dunkel? */
export const dunkelUm = (zeit: Tageszeit): boolean =>
	istDunkel(gewaehlt, geraetDunkel, zeit === 'nacht');

/** Aufgelöst: Ist die App gerade dunkel (für `theme-color` u. Ä.)? */
export function dunkel(): boolean {
	return istDunkel(gewaehlt, geraetDunkel, jetztNacht);
}
/*
 * Gleich beim Laden aus der Uhr, nicht erst über `modusAmDokument`: Sonst ist
 * `dunkel()` bis dahin falsch und der Himmel zeigt nachts die helle Fassung.
 */
let jetztNacht = $state(uhrTageszeit() === 'nacht');

/**
 * Schreibt die Wahl an das <html> (nur bei Dunkel ein Attribut, Hell bleibt
 * wie bisher) und folgt bei „Wie das Gerät“ dem Wechsel des Geräts. Im Layout
 * in einem Effekt; gibt das Aufräumen zurück.
 */
export function modusAmDokument(m: Modus, el: HTMLElement = document.documentElement): () => void {
	const abfrage = typeof matchMedia === 'function' ? matchMedia(DUNKLES_GERAET) : undefined;
	const anwenden = () => {
		geraetDunkel = abfrage?.matches ?? false;
		jetztNacht = uhrTageszeit() === 'nacht';
		if (istDunkel(m, geraetDunkel, jetztNacht)) el.dataset.modus = 'dunkel';
		else delete el.dataset.modus;
	};
	anwenden();
	if (m === 'tageszeit') {
		// Die Uhr schaut jede Minute nach, wie die Tageszeit am Dokument.
		const takt = setInterval(anwenden, 60_000);
		return () => clearInterval(takt);
	}
	if (m !== 'geraet' || !abfrage) return () => {};
	abfrage.addEventListener('change', anwenden);
	return () => abfrage.removeEventListener('change', anwenden);
}
