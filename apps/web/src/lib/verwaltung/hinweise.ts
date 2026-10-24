/**
 * Hinweise (Paket 5b Task 4, Spez. §1, §5, global constraints „Nichts wird
 * automatisch gelöscht“): reine Fragen an die Verwaltung, kein automatisches
 * Löschen. Der Stichtag kommt immer von außen, damit alles ohne Uhrzeit
 * testbar ist.
 */
import { monatePlus } from './loeschen';
import type { Kind } from './modell';

/**
 * Der 18. Geburtstag, als JJJJ-MM-TT: Geburtsjahr + 18, gleicher Monat/Tag.
 * Der 29.02. gilt dabei als 28.02. (es gibt sonst nicht in jedem Jahr einen
 * 29.02., ein Nicht-Schaltjahr würde sonst gar keinen Geburtstag treffen).
 */
export function achtzehnterGeburtstag(geburtsdatum: string): string {
	const [jahrText, monat, tagText] = geburtsdatum.split('-');
	const jahr = Number(jahrText) + 18;
	const tag = monat === '02' && tagText === '29' ? '28' : tagText;
	return `${jahr}-${monat}-${tag}`;
}

/**
 * Ein aktives Kind ist seit mindestens 3 Monaten ohne Gruppe
 * (`kind.ohneGruppeSeit`, von den Aktionen gepflegt). Gesperrte Kinder zählen
 * nie: Gesperrt ist ein anderer Zustand als „ohne Gruppe“ im Sinn dieses
 * Hinweises.
 */
export function seitDreiMonatenOhneGruppe(kind: Kind, stichtag: string): boolean {
	return (
		kind.status === 'aktiv' &&
		kind.gruppen.length === 0 &&
		kind.ohneGruppeSeit !== undefined &&
		stichtag >= monatePlus(kind.ohneGruppeSeit, 3)
	);
}

/**
 * Ein aktives Kind ohne eigenes Konto ist seit mindestens 3 Monaten
 * volljährig (18. Geburtstag + 3 Monate): Hinweis an die Verwaltung, ein
 * eigenes Konto anzulegen bzw. zu trennen.
 */
export function volljaehrigOhneKonto(kind: Kind, stichtag: string): boolean {
	if (kind.status !== 'aktiv' || kind.selbst !== undefined || !kind.geburtsdatum) return false;
	return stichtag >= monatePlus(achtzehnterGeburtstag(kind.geburtsdatum), 3);
}

/**
 * Ein aktives Kind ohne eigenes Konto ist volljährig (ab dem 18. Geburtstag
 * selbst, ohne die 3-Monats-Frist): Hinweis für den Eltern-Link zum Trennen
 * (`trennenEinladen`, `demo/hinweisAktionen.svelte.ts`).
 */
export function volljaehrigFuerEltern(kind: Kind, stichtag: string): boolean {
	if (kind.status !== 'aktiv' || kind.selbst !== undefined || !kind.geburtsdatum) return false;
	return stichtag >= achtzehnterGeburtstag(kind.geburtsdatum);
}
