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

/** Fixe Plätze und Warteliste getrennt: Mehr als alle Plätze können nie vergeben sein. */
export function platzStand(aktion: Pick<Aktion, 'plaetze' | 'angemeldet'>): {
	fix: number;
	warteliste: number;
} {
	const fix = Math.min(aktion.angemeldet, Math.max(0, aktion.plaetze));
	return { fix, warteliste: aktion.angemeldet - fix };
}

/** „24 von 40 Plätzen vergeben“, dahinter bei Bedarf „ · 3 auf der Warteliste“. */
export function belegungText(aktion: Pick<Aktion, 'plaetze' | 'angemeldet'>): string {
	const { fix, warteliste } = platzStand(aktion);
	const basis = `${fix} von ${aktion.plaetze} Plätzen vergeben`;
	return warteliste > 0 ? `${basis} · ${warteliste} auf der Warteliste` : basis;
}
