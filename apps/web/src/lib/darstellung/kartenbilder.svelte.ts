/*
 * Bilder auf den Karten der Ideenkiste (User 24.12.): Spiele, Rituale,
 * Gruppenstunden und Spielgeschichten stehen in den Listen kompakt ohne Bild
 * (Standard), auf Wunsch mit. Die Detailseiten zeigen ihr Bild immer.
 * Gespeichert nur auf diesem Gerät.
 */
export const KARTENBILDER_SCHLUESSEL = 'jh.kartenbilder';

function laden(): boolean {
	try {
		return localStorage.getItem(KARTENBILDER_SCHLUESSEL) === '1';
	} catch {
		return false;
	}
}

let an = $state(laden());

/** Zeigen die Karten in den Listen ihr Bild? */
export function kartenbilder(): boolean {
	return an;
}

export function kartenbilderSetzen(wert: boolean): void {
	an = wert;
	try {
		if (wert) localStorage.setItem(KARTENBILDER_SCHLUESSEL, '1');
		else localStorage.removeItem(KARTENBILDER_SCHLUESSEL);
	} catch {
		/* nur für die Sitzung */
	}
}
