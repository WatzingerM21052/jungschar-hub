/**
 * Aktionen und Anmeldungen am Server (Entscheidung 0016). Wie bei den Kindern
 * getrennt vom Demo-Speicher und nie am Gerät gespeichert.
 */
import type { AktionDetail } from '../demo/aktionen';
import { fehlerText, ruf, type Antwort } from './konto';
import { API } from './verbindung';

/** Eigenes Kind (oder man selbst), das man anmelden darf. */
export type MeinKind = {
	id: string;
	vorname: string;
	selbst: boolean;
	/** Hat eine Notfallkarte, also weiß die Küche Bescheid. */
	karte: boolean;
};
export type AktionenStand = {
	aktionen: AktionDetail[];
	meine: { aktion: string; kind: string; wartet: boolean }[];
	kinder: MeinKind[];
};
/** Zeile der Leitung: nur Kinder, die sie leitet. */
export type Angemeldet = {
	kind: string;
	vorname: string;
	nachname: string;
	wartet: boolean;
	gruppen: string[];
};
export type AnmeldeListe = { zahl: number; kinder: Angemeldet[] };
export type NachAenderung = { zahl: number; dabei: boolean; wartet: boolean };

export async function aktionenHolen(): Promise<AktionenStand | null> {
	try {
		const r = await fetch(`${API}/api/aktionen`, {
			credentials: 'same-origin',
			cache: 'no-store',
			signal: AbortSignal.timeout(15_000)
		});
		return r.ok ? ((await r.json()) as AktionenStand) : null;
	} catch {
		return null;
	}
}

const aktionen = <T>(pfad: string, daten: unknown) => ruf<T>(pfad, daten, 'aktionen');
export const listeHolen = (aktion: string) => aktionen<AnmeldeListe>('/liste', { aktion });
export const amServerAnmelden = (aktion: string, kind: string) =>
	aktionen<NachAenderung>('/anmelden', { aktion, kind });
export const amServerAbmelden = (aktion: string, kind: string) =>
	aktionen<NachAenderung>('/abmelden', { aktion, kind });

/** Fehlertext, oder nichts, wenn es geklappt hat. */
export function anmeldeAbsage(e: Antwort<unknown>): string | undefined {
	return e.art === 'ok' ? undefined : fehlerText(e);
}
