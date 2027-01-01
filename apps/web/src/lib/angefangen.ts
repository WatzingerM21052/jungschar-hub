/**
 * Angefangene Formulare (30.12.): Wer beim Anlegen unterbrochen wird, macht
 * später am selben Gerät weiter. Gilt nur für Neues, nie fürs Bearbeiten: Ein
 * alter Stand könnte sonst überschreiben, was inzwischen jemand geändert hat.
 *
 * Getrennt je Konto und Formular, höchstens 14 Tage, beim Ausloggen weg.
 * Nur für Formulare ohne persönliche Angaben: Notfallkarte, Allergien von
 * Kindern, Passwörter und Ähnliches gehören nie hierher.
 */
import { geraet, kontoMarke } from './testraum/art';

export const ANGEFANGEN = 'jungschar-hub:angefangen:';
export const ANGEFANGEN_TAGE = 14;
const DAUER = ANGEFANGEN_TAGE * 86_400_000;

export type Formular =
	'aktion' | 'spiel' | 'gruppenstunde' | 'basteln' | 'spielgeschichte' | 'rezept';
export type Angefangen<T> = { zeit: number; schritt: string; werte: T };

/** `person`: Testperson, im echten Konto zählt die Marke des Geräts. */
const schluessel = (formular: Formular, person: string): string =>
	`${ANGEFANGEN}${geraet.echt ? `echt:${kontoMarke() ?? ''}` : `test:${person}`}:${formular}`;

function speicher(): Storage | null {
	try {
		return globalThis.localStorage ?? null;
	} catch {
		return null;
	}
}

/**
 * Gespeicherte Werte in die heutige Form bringen: Fehlende oder anders
 * geartete Felder (ältere Version der App) kommen aus dem leeren Formular.
 * `null` im leeren Formular heißt „noch keine Zahl“.
 */
export function auffuellen<T extends object>(leer: T, werte: unknown): T {
	const neu = { ...leer };
	if (!werte || typeof werte !== 'object') return neu;
	for (const k of Object.keys(leer) as (keyof T)[]) {
		const w = (werte as T)[k];
		if (leer[k] === null) {
			if (typeof w === 'number') neu[k] = w;
			continue;
		}
		if (w === undefined || Array.isArray(w) !== Array.isArray(leer[k])) continue;
		if (typeof w === typeof leer[k] && w !== null) neu[k] = w;
	}
	return neu;
}

function lesbar(text: string | null): Angefangen<unknown> | null {
	try {
		const a = JSON.parse(text ?? '') as Angefangen<unknown>;
		return typeof a.zeit === 'number' && typeof a.schritt === 'string' ? a : null;
	} catch {
		return null;
	}
}

export function angefangenes<T extends object>(
	formular: Formular,
	person: string,
	leer: T,
	jetzt = Date.now()
): Angefangen<T> | null {
	let a: Angefangen<unknown> | null;
	try {
		a = lesbar(speicher()?.getItem(schluessel(formular, person)) ?? null);
	} catch {
		return null;
	}
	if (!a || jetzt - a.zeit > DAUER) return null;
	return { ...a, werte: auffuellen(leer, a.werte) };
}

/** `false`: Das Gerät merkt sich nichts (voll oder gesperrt). */
export function angefangenMerken(
	formular: Formular,
	person: string,
	schritt: string,
	werte: object,
	jetzt = Date.now()
): boolean {
	const s = speicher();
	if (!s) return false;
	try {
		s.setItem(schluessel(formular, person), JSON.stringify({ zeit: jetzt, schritt, werte }));
		return true;
	} catch {
		return false;
	}
}

export function angefangenVergessen(formular: Formular, person: string): void {
	try {
		speicher()?.removeItem(schluessel(formular, person));
	} catch {
		/* dann läuft es nach 14 Tagen ab */
	}
}

/** Beim Ausloggen alles, sonst nur Abgelaufenes und Unlesbares. */
export function angefangenesAufraeumen(alles: boolean, jetzt = Date.now()): void {
	const s = speicher();
	if (!s) return;
	try {
		for (const k of Object.keys(s)) {
			if (!k.startsWith(ANGEFANGEN)) continue;
			const a = lesbar(s.getItem(k));
			if (alles || !a || jetzt - a.zeit > DAUER) s.removeItem(k);
		}
	} catch {
		/* Speicher gesperrt: Dann liegt dort auch nichts. */
	}
}
