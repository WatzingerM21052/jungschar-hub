/**
 * Gemerkte Spiele (Entwurfsrunde 30.11.) und seit Block C (14.12.) auch
 * gemerkte Gruppenstunden und Spielgeschichten: Lesezeichen am Gerät
 * (`localStorage`, nie im Konto), bis es ein Backend gibt. Ohne Speicher
 * (privates Fenster, gesperrt) funktioniert das Merken für die Sitzung.
 */
import { SvelteSet } from 'svelte/reactivity';

export const MERK_SCHLUESSEL = 'jh.spiele.gemerkt';
export const IDEEN_SCHLUESSEL = 'jh.ideen.gemerkt';

function merkliste(schluessel: string) {
	const gemerkt = new SvelteSet<string>();
	let geladen = false;

	function laden(): void {
		if (geladen) return;
		geladen = true;
		try {
			const wert: unknown = JSON.parse(localStorage.getItem(schluessel) ?? '[]');
			if (Array.isArray(wert)) for (const id of wert) if (typeof id === 'string') gemerkt.add(id);
		} catch {
			/* kein Speicher: leer starten */
		}
	}
	function speichern(): void {
		try {
			localStorage.setItem(schluessel, JSON.stringify([...gemerkt]));
		} catch {
			/* kein Speicher: nur für diese Sitzung */
		}
	}
	return {
		ist(id: string): boolean {
			laden();
			return gemerkt.has(id);
		},
		umschalten(id: string): boolean {
			laden();
			if (gemerkt.has(id)) gemerkt.delete(id);
			else gemerkt.add(id);
			speichern();
			return gemerkt.has(id);
		},
		anzahl(praefix = ''): number {
			laden();
			let n = 0;
			for (const id of gemerkt) if (id.startsWith(praefix)) n++;
			return n;
		},
		leeren(): void {
			gemerkt.clear();
			geladen = false;
			try {
				localStorage.removeItem(schluessel);
			} catch {
				/* egal */
			}
		}
	};
}

const spiele = merkliste(MERK_SCHLUESSEL);
const ideen = merkliste(IDEEN_SCHLUESSEL);

export function istGemerkt(id: string): boolean {
	return spiele.ist(id);
}

/** Merkt ein Spiel oder nimmt es wieder heraus; gibt den neuen Zustand zurück. */
export function merkenUmschalten(id: string): boolean {
	return spiele.umschalten(id);
}

export function anzahlGemerkt(): number {
	return spiele.anzahl();
}

/* ---------- Ideen: Gruppenstunden und Spielgeschichten ---------- */

export type IdeenArt = 'gruppenstunde' | 'spielgeschichte';
const ideeSchluessel = (art: IdeenArt, id: string) => `${art}:${id}`;

export function ideeGemerkt(art: IdeenArt, id: string): boolean {
	return ideen.ist(ideeSchluessel(art, id));
}
export function ideeMerkenUmschalten(art: IdeenArt, id: string): boolean {
	return ideen.umschalten(ideeSchluessel(art, id));
}
export function ideenGemerktAnzahl(art: IdeenArt): number {
	return ideen.anzahl(`${art}:`);
}

/** Nur für Tests: Zustand und Speicher leeren. */
export function merklisteLeeren(): void {
	spiele.leeren();
	ideen.leeren();
}
