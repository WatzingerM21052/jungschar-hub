/**
 * Ansicht des Abenteuer-Passes (Entwurfsrunde 30.11.): „karte“ (Wanderkarte
 * durch die Jahreszeiten, Standard) oder „heft“ (Pass-Heft mit Stempeln).
 * Gilt für dieses Gerät (`localStorage`); ohne Speicher nur für die Sitzung.
 */
export type PassAnsicht = 'karte' | 'heft';
export const PASS_SCHLUESSEL = 'jh.pass.ansicht';

// Gesetzter Wert (reaktiv); bis dahin gilt der gespeicherte, einmal gelesen ohne Zustand zu ändern.
let wert = $state<PassAnsicht | null>(null);
let gespeichert: PassAnsicht | null = null;

function laden(): PassAnsicht {
	if (gespeichert) return gespeichert;
	let roh: string | null = null;
	try {
		roh = localStorage.getItem(PASS_SCHLUESSEL);
	} catch {
		/* kein Speicher */
	}
	gespeichert = roh === 'heft' ? 'heft' : 'karte';
	return gespeichert;
}

export function passAnsicht(): PassAnsicht {
	return wert ?? laden();
}

export function passAnsichtSetzen(neu: PassAnsicht): void {
	wert = neu;
	try {
		localStorage.setItem(PASS_SCHLUESSEL, neu);
	} catch {
		/* nur für diese Sitzung */
	}
}

/** Nur für Tests. */
export function passAnsichtZuruecksetzen(): void {
	wert = null;
	gespeichert = null;
	try {
		localStorage.removeItem(PASS_SCHLUESSEL);
	} catch {
		/* egal */
	}
}
