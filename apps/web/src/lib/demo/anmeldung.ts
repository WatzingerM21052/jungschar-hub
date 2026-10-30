/**
 * Test-Anmeldung (Paket 1b): Die gewählte Ansicht bleibt im Sitzungsspeicher
 * des Tabs, damit sie ein Neuladen übersteht. Nur eine Bequemlichkeit: Ohne
 * Speicher läuft alles, man meldet sich dann eben neu an. Im Echtbetrieb
 * ersetzt das die echte Anmeldung (Entscheidung 0004).
 */
import { ansichten, type Ansicht } from './konten';

export const ANMELDUNG_SCHLUESSEL = 'jungschar-hub:anmeldung';

export type Speicher = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function anmeldungLesen(speicher: Speicher | null): Ansicht | null {
	try {
		const roh = speicher?.getItem(ANMELDUNG_SCHLUESSEL);
		if (!roh) return null;
		const wert: unknown = JSON.parse(roh);
		return ansichten.includes(wert as Ansicht) ? (wert as Ansicht) : null;
	} catch {
		return null;
	}
}

export function anmeldungSpeichern(speicher: Speicher | null, ansicht: Ansicht): void {
	try {
		speicher?.setItem(ANMELDUNG_SCHLUESSEL, JSON.stringify(ansicht));
	} catch {
		// Speicher gesperrt: Anmeldung gilt nur bis zum Neuladen.
	}
}

export function anmeldungLoeschen(speicher: Speicher | null): void {
	try {
		speicher?.removeItem(ANMELDUNG_SCHLUESSEL);
	} catch {
		// nichts zu tun
	}
}
