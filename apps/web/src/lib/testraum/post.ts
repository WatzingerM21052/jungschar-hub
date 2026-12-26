/**
 * Elternbriefe und Infos am Server (Entscheidung 0019). Verschicktes gehört
 * dem Server: Hier steht nur, wie man es holt und ändert.
 */
import type { BriefInhalt } from '../elternbriefe/einfrieren';
import type { ZusageAntwort } from '../elternbriefe/elternabend';
import type { Bezug, BriefVorlageId } from '../elternbriefe/modell';
import { lokalIso } from '../demo/minis';
import { holen, ruf } from './konto';

/** Zeitpunkt vom Server als ISO in lokaler Zeit, wie überall in der App. */
export const zeitVon = (ms: number): string => lokalIso(new Date(ms));

type Gemeinsam = {
	id: string;
	titel: string;
	von: string;
	/** Zeitpunkte in Millisekunden. */
	am: number;
	zurueck: number | null;
	zurueckVon: string | null;
	gruppen: string[];
	gruppenNamen: string[];
	eigene: boolean;
	/** An die eigene Familie gerichtet. */
	bekommt: boolean;
	/** Man leitet eine Empfängergruppe und darf mitlesen. */
	leitung: boolean;
	gelesen: boolean;
	/** Nur für die Leitung, gezählt über die Gruppen, die sie leitet. */
	familien?: number;
	gelesenVon?: number;
	ohneKonto?: number;
};
export type ServerInfo = Gemeinsam & { art: 'info'; inhalt: { text: string } };
/** Der Text kommt erst beim Öffnen. */
export type ServerBrief = Gemeinsam & { art: 'brief'; vorlage: BriefVorlageId; bezug: Bezug };
export type ServerPost = ServerInfo | ServerBrief;

export type Sendung = { id: string; titel: string; gruppen: string[] } & (
	{ art: 'info'; inhalt: { text: string } } | { art: 'brief'; inhalt: BriefInhalt }
);
export type Lesestand = {
	familien: { id: string; name: string; kinder: string[]; gelesen: number | null }[];
	/** Kein Elternkonto verbunden: Papier mitgeben. */
	ohneKonto: { id: string; vorname: string; nachname: string }[];
};

const anPost = <T>(pfad: string, daten: unknown) => ruf<T>(pfad, daten, 'post');
export const postHolen = () => holen<{ post: ServerPost[] }>('/post');
export const briefHolen = (post: string) => anPost<{ inhalt: BriefInhalt }>('/lesen', { post });
export const empfaengerHolen = (gruppen: string[]) =>
	anPost<{ familien: number; ohneKonto: number }>('/empfaenger', { gruppen });
export const postSchicken = (s: Sendung) => anPost<{ am: number }>('/schicken', s);
export const postZurueckziehen = (post: string) => anPost<unknown>('/zurueckziehen', { post });
export const postGelesen = (post: string, ja: boolean) => anPost<unknown>('/gelesen', { post, ja });
export const lesestandHolen = (post: string) => anPost<Lesestand>('/lesestand', { post });

export type ServerZusage = { antwort: ZusageAntwort; herkunft: 'app' | 'papier'; am: number };
/** Zahlen je Abend, nur für die Leitung. */
export type AbendStand = { abend: string; gesamt: number; ja: number; nein: number };
export type EingeladeneFamilie = { id: string; name: string; kinder: string[] } & (
	ServerZusage | { antwort: null; herkunft: null; am: null }
);
const anZusagen = <T>(pfad: string, daten: unknown) => ruf<T>(pfad, daten, 'zusagen');
export const zusagenHolen = () =>
	holen<{ zusagen: (ServerZusage & { abend: string })[]; stand: AbendStand[] }>('/zusagen');
export const zusageSenden = (abend: string, antwort: ZusageAntwort | null) =>
	anZusagen<unknown>('/antworten', { abend, antwort });
export const zusagenStandHolen = (abend: string) =>
	anZusagen<{ familien: EingeladeneFamilie[] }>('/stand', { abend });
export const zusageVomPapier = (abend: string, familie: string, antwort: ZusageAntwort | null) =>
	anZusagen<unknown>('/papier', { abend, familie, antwort });
