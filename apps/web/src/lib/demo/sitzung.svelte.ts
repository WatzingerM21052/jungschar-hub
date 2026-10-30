/**
 * Wer in der Testversion angemeldet ist (Paket 1b). Im Echtbetrieb kommt das
 * aus der echten Anmeldung (Entscheidung 0004).
 */
import { anmeldungLesen, anmeldungLoeschen, anmeldungSpeichern, type Speicher } from './anmeldung';
import { konten, type Ansicht } from './konten';
import { demo } from './zustand.svelte';

export const sitzung = $state({ angemeldet: false });

/** sessionStorage, falls vorhanden und erreichbar. */
function speicher(): Speicher | null {
	try {
		return globalThis.sessionStorage ?? null;
	} catch {
		return null;
	}
}

function uebernehmen(ansicht: Ansicht): void {
	const konto = konten[ansicht];
	demo.rolle = konto.rolle;
	if (konto.person) demo.ichId = konto.person;
	demo.kontoId = konto.konto ?? null;
	sitzung.angemeldet = true;
}

export function anmelden(ansicht: Ansicht): void {
	uebernehmen(ansicht);
	anmeldungSpeichern(speicher(), ansicht);
}

export function abmelden(): void {
	sitzung.angemeldet = false;
	anmeldungLoeschen(speicher());
}

/** Nach dem Neuladen: gespeicherte Anmeldung übernehmen. */
export function sitzungWiederherstellen(): boolean {
	const ansicht = anmeldungLesen(speicher());
	if (ansicht) uebernehmen(ansicht);
	return sitzung.angemeldet;
}
