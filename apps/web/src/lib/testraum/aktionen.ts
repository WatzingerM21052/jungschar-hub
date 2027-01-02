/**
 * Aktionen und Anmeldungen am Server (Entscheidung 0016). Wie bei den Kindern
 * getrennt vom Demo-Speicher und nie am Gerät gespeichert.
 */
import type { Beitrag } from '../aktionBeitraege';
import type { AktionDetail } from '../demo/aktionen';
import { inTeilen, type Geaendert } from './gruppe';
import { fehlerText, holen, ruf, type Antwort } from './konto';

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
	meine: { aktion: string; kind: string; wartet: boolean; team: string }[];
	kinder: MeinKind[];
	/** Mitbringliste: eigene Zusagen mit Kind, die der anderen zusammengezählt (Entscheidung 0049). */
	beitraege?: (Beitrag & { aktion: string })[];
};
/** Zeile der Leitung: nur Kinder, die sie leitet. */
export type Angemeldet = {
	kind: string;
	vorname: string;
	nachname: string;
	wartet: boolean;
	/** War wirklich da (Entscheidung 0038). */
	da: boolean;
	/** Kennung der Gruppe an der Aktion, leer: noch in keiner (Entscheidung 0045). */
	team: string;
	gruppen: string[];
};
export type AnmeldeListe = { zahl: number; kinder: Angemeldet[]; beitraege?: Beitrag[] };
export type NachAenderung = { zahl: number; dabei: boolean; wartet: boolean };

export const aktionenHolen = () => holen<AktionenStand>('/aktionen');

const aktionen = <T>(pfad: string, daten: unknown) => ruf<T>(pfad, daten, 'aktionen');
export const listeHolen = (aktion: string) => aktionen<AnmeldeListe>('/liste', { aktion });
export const amServerAnmelden = (aktion: string, kind: string) =>
	aktionen<NachAenderung>('/anmelden', { aktion, kind });
export const amServerAbmelden = (aktion: string, kind: string) =>
	aktionen<NachAenderung>('/abmelden', { aktion, kind });

/** `menge` 0 nimmt die Zusage zurück. */
export const amServerBeitrag = (aktion: string, kind: string, ding: string, menge: number) =>
	aktionen<{ menge: number }>('/beitrag', { aktion, kind, ding, menge });

export const amServerDa = (aktion: string, kinder: string[], da: boolean) =>
	inTeilen(kinder, (teil) => aktionen<Geaendert>('/da', { aktion, kinder: teil, da }));

export const amServerTeam = (aktion: string, kinder: string[], team: string) =>
	inTeilen(kinder, (teil) => aktionen<Geaendert>('/team', { aktion, kinder: teil, team }));

/** Fehlertext, oder nichts, wenn es geklappt hat. */
export function anmeldeAbsage(e: Antwort<unknown>): string | undefined {
	return e.art === 'ok' ? undefined : fehlerText(e);
}
