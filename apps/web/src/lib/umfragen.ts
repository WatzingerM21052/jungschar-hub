/** Kurze Umfragen (Entscheidung 0052). Dieselben Regeln am Gerät und am Server. */
import { tagPlus } from './minis/dienstwochen';

export type UmfrageAntwort = { id: string; text: string };
export type UmfrageEingabe = {
	frage: string;
	antworten: string[];
	mehrfach: boolean;
	/** Letzter Tag (JJJJ-MM-TT). */
	bis: string;
	gruppen: string[];
};
/** Umfrage, wie sie ein Konto sieht. */
export type Umfrage = {
	id: string;
	frage: string;
	antworten: UmfrageAntwort[];
	mehrfach: boolean;
	bis: string;
	von: string;
	/** Namen der Gruppen. */
	gruppen: string[];
	/** Darf abstimmen. */
	bekommt: boolean;
	/** Leitet alle Gruppen und darf löschen. */
	leitung: boolean;
	meine: string[];
	/** Erst nach der eigenen Stimme, nach dem Ende oder für die Leitung. */
	zahlen: Record<string, number> | null;
	/** So viele Konten haben abgestimmt, sichtbar wie `zahlen`. */
	stimmen: number | null;
};

export const UMFRAGE_GRENZEN = { frage: 120, antwort: 60, antworten: 8, tage: 90 } as const;
/** So lange bleibt ein Ergebnis nach dem Ende stehen, dann wird alles gelöscht. */
export const UMFRAGE_NACHHER_TAGE = 30;
const G = UMFRAGE_GRENZEN;

/** Geprüft und getrimmt, `null` bei falscher Eingabe. Leere Antworten fallen weg. */
export function umfrageGeprueft(x: unknown, heute: string): UmfrageEingabe | null {
	const e = x as Record<keyof UmfrageEingabe, unknown> | null;
	if (!e || typeof e.frage !== 'string' || typeof e.mehrfach !== 'boolean') return null;
	if (!Array.isArray(e.antworten) || !e.antworten.every((a) => typeof a === 'string')) return null;
	if (!Array.isArray(e.gruppen) || !e.gruppen.every((g) => typeof g === 'string')) return null;
	const frage = e.frage.trim();
	const antworten = (e.antworten as string[]).map((a) => a.trim()).filter(Boolean);
	if (!frage || frage.length > G.frage) return null;
	if (antworten.length < 2 || antworten.length > G.antworten) return null;
	if (antworten.some((a, i) => a.length > G.antwort || antworten.indexOf(a) !== i)) return null;
	if (typeof e.bis !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(e.bis)) return null;
	if (Number.isNaN(Date.parse(e.bis)) || e.bis < heute || e.bis > tagPlus(heute, G.tage))
		return null;
	if (!e.gruppen.length) return null;
	return { frage, antworten, mehrfach: e.mehrfach, bis: e.bis, gruppen: e.gruppen as string[] };
}

/** Neue Auswahl nach einem Tipp: bei einer Antwort ersetzt er, noch einmal nimmt zurück. */
export function getippt(u: Pick<Umfrage, 'mehrfach' | 'meine'>, id: string): string[] {
	if (u.meine.includes(id)) return u.meine.filter((x) => x !== id);
	return u.mehrfach ? [...u.meine, id] : [id];
}
