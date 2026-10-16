/**
 * Fantasiedaten für die Testversion. Alle Namen und Angaben sind erfunden
 * (Konzept: bis zur Freigabe keine echten Daten).
 */
export type Aktion = {
	id: string;
	titel: string;
	zeitraum: string;
	anmeldeschluss: string;
	plaetze: number;
	angemeldet: number;
};

export type Abzeichen = {
	id: string;
	titel: string;
	farbe: 'petrol' | 'gelb' | 'rot';
	erhalten: boolean;
};

/** Anteil belegter Plätze in Prozent (gerundet, 0–100). */
export function belegung(aktion: Pick<Aktion, 'plaetze' | 'angemeldet'>): number {
	if (aktion.plaetze <= 0) return 0;
	return Math.min(100, Math.round((aktion.angemeldet * 100) / aktion.plaetze));
}
