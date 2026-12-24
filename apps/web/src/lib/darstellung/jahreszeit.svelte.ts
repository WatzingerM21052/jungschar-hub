/*
 * Jahreszeit der Landschaft (User 24.12.): folgt dem Kalender (Standard) oder
 * bleibt fest auf einer Jahreszeit. Gespeichert nur auf diesem Gerät. „Heute“
 * ist der Tag der App (`demoStichtag`), damit Schnee und Termine zusammenpassen.
 */
import { demoStichtag } from '#lib/demo/termine.ts';
import { SAISONEN, saisonAm, type Saison } from '#lib/landschaft/saison.ts';
import { tagSchluessel } from '#lib/kalender.ts';

export const JAHRESZEIT_SCHLUESSEL = 'jh.jahreszeit';
export const JAHRESZEIT_WAHL = ['auto', ...SAISONEN] as const;
export type JahreszeitWahl = (typeof JAHRESZEIT_WAHL)[number];
export const JAHRESZEIT_NAME: Record<JahreszeitWahl, string> = {
	auto: 'Automatisch',
	fruehling: 'Frühling',
	sommer: 'Sommer',
	herbst: 'Herbst',
	winter: 'Winter'
};

function laden(): JahreszeitWahl {
	try {
		const roh = localStorage.getItem(JAHRESZEIT_SCHLUESSEL);
		return JAHRESZEIT_WAHL.find((w) => w === roh) ?? 'auto';
	} catch {
		return 'auto';
	}
}

let wahl = $state(laden());

export const jahreszeitWahl = (): JahreszeitWahl => wahl;

export function jahreszeitSetzen(w: JahreszeitWahl): void {
	wahl = w;
	try {
		if (w === 'auto') localStorage.removeItem(JAHRESZEIT_SCHLUESSEL);
		else localStorage.setItem(JAHRESZEIT_SCHLUESSEL, w);
	} catch {
		/* nur für die Sitzung */
	}
}

/** Jahreszeit, die gerade zu sehen ist. */
export function saison(): Saison {
	if (wahl !== 'auto') return wahl;
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nur für die Rechnung, kein Zustand
	return saisonAm(demoStichtag(tagSchluessel(new Date())));
}
