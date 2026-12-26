/**
 * Anwesenheit und Abzeichen am Server (Entscheidung 0018). Wie bei den Kindern
 * getrennt vom Demo-Speicher und nie am Gerät gespeichert.
 */
import type { AbzeichenArt } from '../demo/gruppen';
import type { KalenderTermin } from '../demo/termine';
import { ruf, type Antwort } from './konto';
import { API } from './verbindung';

export type ServerStunde = {
	termin: KalenderTermin;
	abgesagt: boolean;
	eingetragen: boolean;
	da: string[];
};
export type Vergabe = { kind: string; id: string; datum: string };
export type PassStand = {
	kinder: { id: string; vorname: string; gruppen: string[] }[];
	vergaben: Vergabe[];
	katalog: AbzeichenArt[];
};
/** Wie viele Kinder waren in dieser Stunde da? */
export type ListenZahl = { termin: string; da: number };

/** Höchstens so viele Kinder je Anfrage, wie am Server (`KINDER_JE_ANFRAGE`). */
export const KINDER_JE_ANFRAGE = 150;

async function holen<T>(pfad: string): Promise<T | null> {
	try {
		const r = await fetch(`${API}/api${pfad}`, {
			credentials: 'same-origin',
			cache: 'no-store',
			signal: AbortSignal.timeout(15_000)
		});
		return r.ok ? ((await r.json()) as T) : null;
	} catch {
		return null;
	}
}
export const listenHolen = () => holen<{ listen: ListenZahl[] }>('/anwesenheit');
export const passHolen = () => holen<PassStand>('/abzeichen/pass');

export const stundenHolen = (gruppe: string) =>
	ruf<{ stunden: ServerStunde[] }>('/stunden', { gruppe }, 'anwesenheit');
export const vergabenHolen = (gruppe: string) =>
	ruf<{ katalog: AbzeichenArt[]; vergaben: Vergabe[] }>('/liste', { gruppe }, 'abzeichen');

export type Geaendert = { geaendert: string[]; neu?: boolean };
/** Große Gruppen in Teilen. Scheitert einer, gilt alles als gescheitert, und der Aufrufer lädt neu. */
async function inTeilen(
	kinder: string[],
	senden: (teil: string[]) => Promise<Antwort<Geaendert>>
): Promise<Antwort<Geaendert>> {
	const alles: Geaendert = { geaendert: [], neu: false };
	for (let i = 0; i < kinder.length; i += KINDER_JE_ANFRAGE) {
		const e = await senden(kinder.slice(i, i + KINDER_JE_ANFRAGE));
		if (e.art !== 'ok') return e;
		alles.geaendert.push(...e.daten.geaendert);
		alles.neu ||= !!e.daten.neu;
	}
	return { art: 'ok', daten: alles };
}
export const amServerSetzen = (termin: string, kinder: string[], da: boolean) =>
	inTeilen(kinder, (teil) =>
		ruf<Geaendert>('/setzen', { termin, kinder: teil, da }, 'anwesenheit')
	);
export const amServerLeeren = (termin: string, nurLeer: boolean) =>
	ruf<{ ok: true }>('/leeren', { termin, nurLeer }, 'anwesenheit');
export const amServerVergeben = (abzeichen: string, kinder: string[], datum: string) =>
	inTeilen(kinder, (teil) =>
		ruf<Geaendert>('/vergeben', { abzeichen, kinder: teil, datum }, 'abzeichen')
	);
export const amServerAbnehmen = (abzeichen: string, kinder: string[], datum: string) =>
	inTeilen(kinder, (teil) =>
		ruf<Geaendert>('/abnehmen', { abzeichen, kinder: teil, datum }, 'abzeichen')
	);
