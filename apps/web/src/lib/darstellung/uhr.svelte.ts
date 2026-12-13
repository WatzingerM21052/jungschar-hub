/*
 * Feste Tageszeit zum Durchschauen (Tageszeit überall, 12.12.): Auf
 * `/muster/tageszeit` lässt sich Morgen, Vormittag, Nachmittag, Abend oder
 * Nacht festhalten, um Himmel, Kulissen und Darstellung zu prüfen. Gilt nur
 * im offenen Tab (sessionStorage), damit keine feste Zeit hängen bleibt und
 * nachts plötzlich Tag ist; ohne Wahl gilt die echte Uhr. `static/theme-start.js`
 * liest denselben Schlüssel vor dem ersten Bild.
 */
import { TAGESZEITEN, tageszeitJetzt, type Tageszeit } from '#lib/tageszeit.ts';

export const ZEIT_SCHLUESSEL = 'jh.feste-zeit';

const istZeit = (w: unknown): w is Tageszeit =>
	typeof w === 'string' && (TAGESZEITEN as readonly string[]).includes(w);

function laden(): Tageszeit | null {
	try {
		// Bis 12.12. lag die Wahl dauerhaft im localStorage: dort aufräumen.
		localStorage.removeItem(ZEIT_SCHLUESSEL);
		const roh = sessionStorage.getItem(ZEIT_SCHLUESSEL);
		return istZeit(roh) ? roh : null;
	} catch {
		return null;
	}
}

let fest = $state<Tageszeit | null>(laden());

/** Feste Tageszeit (null = echte Uhr). */
export const festeZeit = (): Tageszeit | null => fest;
export function festeZeitSetzen(z: Tageszeit | null): void {
	fest = z;
	try {
		if (z) sessionStorage.setItem(ZEIT_SCHLUESSEL, z);
		else sessionStorage.removeItem(ZEIT_SCHLUESSEL);
	} catch {
		/* nur für die Sitzung */
	}
}

/** Tageszeit der Uhr, außer eine feste ist gewählt. */
export const uhrTageszeit = (jetzt?: Date): Tageszeit =>
	// Einmaliger Blick auf die Uhr, kein reaktiver Zustand.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	fest ?? tageszeitJetzt(jetzt ?? new Date());
