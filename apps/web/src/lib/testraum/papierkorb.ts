/** Kinder löschen und zurückholen (Entscheidung 0034). Alles Wichtige prüft der Server. */
import type { Fristen, LoeschGrund } from '../verwaltung/fristen';
import { holen, ruf } from './konto';

export type Loeschantrag = {
	/** Kennung des Kindes, höchstens ein Antrag je Kind. */
	id: string;
	vorname: string;
	nachname: string;
	stand: number;
	gruppen: string[];
	am: number;
	/** `null`: Das Konto gibt es nicht mehr. */
	vonName: string | null;
	/** Eingestellte Frist, bei älteren Anträgen entsprechend kürzer. */
	tage: number;
	hoechstens: number;
};
export type ImPapierkorb = {
	id: string;
	vorname: string;
	nachname: string;
	stand: number;
	grund: LoeschGrund;
	am: number;
	bis: number;
	vonName: string | null;
	/** So viele Tage lässt sich die Frist ab jetzt noch setzen. */
	hoechstens: number;
};
export type GruppeImPapierkorb = {
	id: string;
	name: string;
	symbol: string;
	am: number;
	bis: number;
	vonName: string | null;
	/** So viele aktive Kinder waren in der Gruppe. */
	kinder: number;
};
/** Was beim Auflösen mit den Kindern geschieht. `leer`: Es gibt keine. */
export type GruppenWahl = 'leer' | 'verschieben' | 'herausnehmen' | 'nicht-mehr-dabei';
export type PapierkorbStand = {
	admin: boolean;
	fristen: Fristen;
	antraege: Loeschantrag[];
	eintraege: ImPapierkorb[];
	gruppen: GruppeImPapierkorb[];
};

const rufe = (pfad: string, d: unknown) => ruf<{ ok: true }>(pfad, d, 'papierkorb');
/** Nur Admin und Verantwortliche bekommen etwas. */
export const papierkorbHolen = () => holen<PapierkorbStand>('/papierkorb');
export const kindLoeschen = (d: { id: string; stand: number; grund: LoeschGrund; tage: number }) =>
	rufe('/loeschen', d);
/** `kinder` und `stand` wie im Dialog: Hat sich etwas geändert, geschieht nichts. */
export const gruppeLoeschen = (d: {
	id: string;
	stand: number;
	kinder: number;
	wahl: GruppenWahl;
	ziel?: string;
}) => rufe('/gruppe/loeschen', d);
export const gruppeZurueckholen = (id: string) => rufe('/gruppe/zurueckholen', { id });
export const gruppeEndgueltigLoeschen = (id: string) => rufe('/gruppe/endgueltig', { id });
export const zurueckholen = (id: string) => rufe('/zurueckholen', { id });
export const fristSetzen = (id: string, tage: number) => rufe('/frist', { id, tage });
export const endgueltigLoeschen = (id: string) => rufe('/endgueltig', { id });
export const fristenSetzen = (f: Fristen) => rufe('/fristen', f);
export const loeschungBeantragen = (id: string) => rufe('/antrag', { id });
export const antragZurueckziehen = (id: string) => rufe('/antrag/zurueckziehen', { id });
export const antragAblehnen = (id: string, begruendung: string) =>
	rufe('/antrag/ablehnen', { id, begruendung });
