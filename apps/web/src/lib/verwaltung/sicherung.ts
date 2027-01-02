/** Grenzen für die Sicherung (Entscheidung 0054), dieselben für Server und App. */
export const DAUER_STANDARD = 30;
export const DAUER_MINDESTENS = 7;
/** Endgültig Gelöschtes soll nach spätestens einem Monat überall weg sein (Konzept Kap. 9). */
export const DAUER_HOECHSTENS = 30;

export type SicherungStand = {
	/** Wann zuletzt eine fertig wurde. */
	letzte: number | null;
	anzahl: number;
	tage: number;
	ueberfaellig: boolean;
};
