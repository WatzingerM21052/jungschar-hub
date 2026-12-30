/**
 * Wer in der Testversion angemeldet ist (Paket 1b). Im Echtbetrieb kommt das
 * aus der echten Anmeldung (Entscheidung 0004).
 */
import { angefangenesAufraeumen } from '../angefangen';
import { alleMeldungenSchliessen } from '../meldung.svelte';
import { bereichBetreten } from './bereich.svelte';
import { anmeldungLesen, anmeldungLoeschen, anmeldungSpeichern, type Speicher } from './anmeldung';
import { ansichten, konten, type Ansicht } from './konten';
import { demo } from './zustand.svelte';
import { dabeiSeit } from './gruppen';
import { testfamilieEinsetzen } from './testfamilie';
import { geraet } from '../testraum/art';
import { ansichtMerken, letzteAnsicht } from '../testraum/konto';

export const sitzung = $state({ angemeldet: false });

/** sessionStorage, falls vorhanden und erreichbar. */
function speicher(): Speicher | null {
	try {
		return globalThis.sessionStorage ?? null;
	} catch {
		return null;
	}
}

/**
 * Anmeldung, Kontowechsel und Wiederherstellen: Die Hauptrolle ist die
 * Kontoart. Bei Leitungsansichten setzt `bereichBetreten` das Eltern-Konto
 * derselben Person (GL zugleich Elternteil) oder null. Die wirkende Rolle
 * gilt zunächst für den gemeinsamen Bereich, Familien- und Leitungs-Layout
 * setzen sie beim Betreten neu. Der Wechsel führt wie bisher zur Startseite
 * des Kontos (`RollenSchalter`).
 */
function uebernehmen(ansicht: Ansicht): void {
	const konto = konten[ansicht];
	if (ansicht === 'grossfamilie')
		testfamilieEinsetzen({
			konten: demo.konten,
			kinder: demo.kinder,
			abzeichen: demo.abzeichen,
			seit: dabeiSeit
		});
	demo.hauptrolle = konto.rolle;
	if (konto.person) demo.ichId = konto.person;
	if (konto.rolle !== 'leitung') demo.kontoId = konto.konto ?? null;
	bereichBetreten('gemeinsam');
	sitzung.angemeldet = true;
}

export function anmelden(ansicht: Ansicht): void {
	alleMeldungenSchliessen();
	uebernehmen(ansicht);
	anmeldungSpeichern(speicher(), ansicht);
	ansichtMerken(ansicht);
}

export function abmelden(): void {
	alleMeldungenSchliessen();
	sitzung.angemeldet = false;
	anmeldungLoeschen(speicher());
	angefangenesAufraeumen(true);
}

/** Nach dem Neuladen: gespeicherte Anmeldung übernehmen. */
export function sitzungWiederherstellen(): boolean {
	angefangenesAufraeumen(false);
	// Ein echtes Konto ist nie eine Testperson, auch wenn der Tab noch eine kennt (0014).
	if (geraet.echt) {
		anmeldungLoeschen(speicher());
		return false;
	}
	// Mit Konto gilt die letzte Ansicht auch in einem neuen Tab.
	const letzte = letzteAnsicht();
	const ansicht =
		anmeldungLesen(speicher()) ??
		(ansichten.includes(letzte as Ansicht) ? (letzte as Ansicht) : null);
	if (ansicht) uebernehmen(ansicht);
	return sitzung.angemeldet;
}
