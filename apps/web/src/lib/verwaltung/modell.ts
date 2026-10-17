/**
 * Datenmodell „Gruppen und Kinder verwalten“ (Spez. 2026-10-17). Reine Typen
 * und Helfer, ohne Svelte-Zustand, damit sie ohne Browser testbar sind.
 */
import type { AllergenId } from '../allergene';

/** Stufe einer Person mit Leitungsrolle (Spez. §1). */
export type Stufe = 'gl' | 'verantwortlich' | 'admin';

export type Person = {
	id: string;
	name: string;
	stufe: Stufe;
	/** Ursprungs-Admin: kann andere Admins herabstufen (Spez. §1.2). */
	ursprung?: boolean;
};

export type Verwaltungsgruppe = {
	id: string;
	name: string;
	/** Optionales Symbol, z. B. 🦊 */
	symbol?: string;
	alterVon: number;
	alterBis: number;
	/** Person-IDs der Gruppenleitung. */
	leitung: string[];
};

export type Kind = {
	id: string;
	vorname: string;
	nachname: string;
	/** Gruppen-IDs; ein Kind kann in mehreren Gruppen sein. */
	gruppen: string[];
	/** „gesperrt“: von der GL als „nicht mehr dabei“ gemeldet (Spez. §5). */
	status: 'aktiv' | 'gesperrt';
	notfall: {
		kontakt: string;
		telefon: string;
		allergene: AllergenId[];
		hinweis?: string;
	};
};

/** Einteilung auf Zeit, z. B. fürs Lager (Spez. §1). Tage inklusive. */
export type Einteilung = {
	personId: string;
	kinder: string[];
	von: string;
	bis: string;
	/** Für einen gemeinsamen Termin eingeteilt (Spez. §1); Oberfläche kommt später. */
	aktionId?: string;
};

export type ProtokollAktion =
	'notfallkarte-geoeffnet' | 'abzeichen-vergeben' | 'abzeichen-entfernt' | 'kueche-namen-angesehen';

/**
 * Ein Eintrag im Protokoll: wer, was, wann, bei wem. Nie der Inhalt (Spez. §6).
 * Name, Kind und Gruppen sind ein Schnappschuss zum Zeitpunkt des Eintrags und
 * ändern sich nicht mehr, auch wenn sich Person oder Kind später ändern.
 */
export type ProtokollEintrag = {
	id: string;
	zeit: number;
	/** Person-ID */
	wer: string;
	/** Name der Person zu diesem Zeitpunkt. */
	werName: string;
	aktion: ProtokollAktion;
	kindId?: string;
	/** „Vorname Nachname“ des Kindes zu diesem Zeitpunkt (wenn kindId angegeben). */
	kindName?: string;
	/** Gruppen des Kindes zu diesem Zeitpunkt (wenn kindId angegeben). */
	gruppeIds?: string[];
	aktionId?: string;
	abzeichenId?: string;
};

/** „8–10 Jahre“ */
export const alterText = (g: Verwaltungsgruppe): string => `${g.alterVon}–${g.alterBis} Jahre`;
