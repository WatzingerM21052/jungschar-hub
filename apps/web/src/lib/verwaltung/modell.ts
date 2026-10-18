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

export type ErlaubnisId =
	'alleinHeim' | 'privatauto' | 'kleingruppe' | 'rad' | 'schwimmen' | 'ersteHilfe' | 'fotos';

/** true = ja, false = nein, undefined = noch nicht beantwortet */
export type Erlaubnisse = Partial<Record<ErlaubnisId, boolean>>;

export type Kontaktperson = { name: string; beziehung: string; telefon: string };

export type Aenderung =
	| { bereich: 'allergie'; allergen: AllergenId; hinzufuegen: boolean }
	| { bereich: 'erlaubnis'; erlaubnis: ErlaubnisId; wert: boolean };

/** Vorschlag der GL: gilt sofort, wartet auf die Eltern (Spez. §3.2). */
export type Vorschlag = {
	id: string;
	aenderung: Aenderung;
	vonId: string;
	vonName: string;
	datum: string; // JJJJ-MM-TT
	/**
	 * Stand des Feldes, bevor dieser Vorschlag es geändert hat: bei Allergien,
	 * ob das Allergen schon da war; bei Erlaubnissen der bisherige Wert,
	 * `undefined` = noch offen. Bei einem Ersatz-Vorschlag auf dasselbe Feld
	 * bleibt der ursprüngliche Wert erhalten, damit eine spätere Ablehnung den
	 * Stand der Eltern wiederherstellt, nicht den des abgelösten Vorschlags.
	 */
	vorher: boolean | undefined;
};

/** Ernährung laut Notfallkarte (Spez. §3). */
export type KindErnaehrung = 'isst alles' | 'vegetarisch' | 'vegan';

export type Kind = {
	id: string;
	vorname: string;
	nachname: string;
	rufname?: string;
	/** JJJJ-MM-TT; fehlt bei Jugendlichen, die ihr Geburtsdatum nicht angegeben haben. */
	geburtsdatum?: string;
	tshirt?: string;
	gruppen: string[];
	/** „gesperrt“: von der GL als „nicht mehr dabei“ gemeldet (Spez. §5). */
	status: 'aktiv' | 'gesperrt';
	erlaubnisse: Erlaubnisse;
	abholung: Kontaktperson[];
	notfall: {
		kontakte: Kontaktperson[]; // höchstens 2
		allergene: AllergenId[];
		medikamente?: string;
		ernaehrung?: KindErnaehrung;
		hinweis?: string;
	};
	/** Hinweis für die Leitung, höchstens 200 Zeichen (Spez. §3.1). */
	hinweisLeitung?: string;
	vorschlaege: Vorschlag[];
};

export type VergebenesAbzeichen = { id: string; datum: string };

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
	| 'notfallkarte-geoeffnet'
	| 'abzeichen-vergeben'
	| 'abzeichen-entfernt'
	| 'kueche-namen-angesehen'
	| 'abholung-angesehen'
	| 'hinweis-geaendert'
	| 'vorschlag-gemacht';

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
	/** Gruppennamen des Kindes zu diesem Zeitpunkt (wenn kindId angegeben). */
	gruppenNamen?: string[];
	aktionId?: string;
	abzeichenId?: string;
};

/** „8–10 Jahre“ */
export const alterText = (g: Verwaltungsgruppe): string => `${g.alterVon}–${g.alterBis} Jahre`;
