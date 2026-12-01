/**
 * Gemerkte Spiele (Entwurfsrunde 30.11.): Lesezeichen am Gerät
 * (`localStorage`, nie im Konto), bis es ein Backend gibt. Ohne Speicher
 * (privates Fenster, gesperrt) funktioniert das Merken für die Sitzung.
 */
import { SvelteSet } from 'svelte/reactivity';

export const MERK_SCHLUESSEL = 'jh.spiele.gemerkt';

const gemerkt = new SvelteSet<string>();
let geladen = false;

function laden(): void {
	if (geladen) return;
	geladen = true;
	try {
		const wert: unknown = JSON.parse(localStorage.getItem(MERK_SCHLUESSEL) ?? '[]');
		if (Array.isArray(wert)) for (const id of wert) if (typeof id === 'string') gemerkt.add(id);
	} catch {
		/* kein Speicher: leer starten */
	}
}

function speichern(): void {
	try {
		localStorage.setItem(MERK_SCHLUESSEL, JSON.stringify([...gemerkt]));
	} catch {
		/* kein Speicher: nur für diese Sitzung */
	}
}

export function istGemerkt(id: string): boolean {
	laden();
	return gemerkt.has(id);
}

/** Merkt ein Spiel oder nimmt es wieder heraus; gibt den neuen Zustand zurück. */
export function merkenUmschalten(id: string): boolean {
	laden();
	if (gemerkt.has(id)) gemerkt.delete(id);
	else gemerkt.add(id);
	speichern();
	return gemerkt.has(id);
}

export function anzahlGemerkt(): number {
	laden();
	return gemerkt.size;
}

/** Nur für Tests: Zustand und Speicher leeren. */
export function merklisteLeeren(): void {
	gemerkt.clear();
	geladen = false;
	try {
		localStorage.removeItem(MERK_SCHLUESSEL);
	} catch {
		/* egal */
	}
}
