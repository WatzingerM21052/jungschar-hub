/**
 * Reine Regeln rund um Papier-Einwilligungen ohne Eltern-Konto (Spez. §4.4,
 * Paket 5b Task 1). Der Stichtag kommt immer von außen, damit alles ohne
 * Uhrzeit testbar ist.
 */
import { tagPlus } from '../leitung';
import { mitgliedEntscheidetSelbst } from './einwilligung';
import { fotoWiderrufSchluessel } from './fotos';
import { istVerwaltung } from './rechte';
import type { FotoSeite, Kind, PapierArt, PapierNachweis, Person } from './modell';

/** So lange darf, wer hochgeladen hat, die eigene Datei noch ansehen, ersetzen oder löschen. */
export const PAPIER_KORREKTUR_TAGE = 7;
/** Höchstgröße einer hochgeladenen Datei (Testversion: nur die Angaben, nie die Datei selbst). */
export const PAPIER_MAX_BYTES = 10 * 1024 * 1024;
/** Erlaubte Dateitypen: PDF oder Foto. */
export const PAPIER_TYPEN: string[] = ['application/pdf', 'image/jpeg', 'image/png', 'image/heic'];

/**
 * Pflegt die Leitung das Stammblatt dieses Kindes (Spez. §4.4, Entscheidung
 * „sobald ein Elternteil dazukommt …, übernehmen diese“)? Nur ohne Eltern,
 * ohne eigenes Konto, und der Admin hat „Ohne Konto der Erziehungsberechtigten“
 * eingeschaltet.
 */
export function stammblattDurchLeitung(kind: Kind): boolean {
	return (
		kind.ohneElternKonto !== undefined && kind.eltern.length === 0 && kind.selbst === undefined
	);
}

/**
 * Darf eine Papier-Erklärung die Zustimmung der Eltern ersetzen (Spez. §4.3,
 * §4.4)? Nur ohne Eltern-Konto: entweder weil der Admin „Ohne Konto der
 * Erziehungsberechtigten“ eingeschaltet hat, oder weil es ein Kind mit
 * eigenem Konto ohne Eltern-Konto betrifft — das gilt seit Paket 5d
 * (Entscheidung des Projektinitiators 24.10.2026) ausdrücklich auch für
 * volljährige Mitglieder mit eigenem Konto: Paket 5b hatte das vorsorglich
 * gesperrt (Block-Review Fix L3), diese Sperre entfällt.
 */
export function papierErlaubt(kind: Kind): boolean {
	return (
		kind.eltern.length === 0 && (kind.ohneElternKonto !== undefined || kind.selbst !== undefined)
	);
}

/**
 * Welche Foto-Seite eine Papier-Erklärung „Fotos“ setzt (Fix-Runde M6,
 * Design-Runde D2): bei einem volljährigen Mitglied mit eigenem Konto
 * (`mitgliedEntscheidetSelbst`) die eigene Seite, denn sonst wirkt eine
 * Papier-Erklärung bei Erwachsenen nicht (`fotosWirksam` übergeht die
 * Eltern-Seite dann). Bei allen anderen Kindern (ohne Eltern-Konto, mit oder
 * ohne eigenes Konto unter 18) die Eltern-Seite.
 */
export function papierFotoSeite(kind: Kind, stichtag: string): FotoSeite {
	return mitgliedEntscheidetSelbst(kind, stichtag) ? 'selbst' : 'eltern';
}

/**
 * Unter welchem Schlüssel von `einwilligung.letzterWiderruf` eine
 * Papier-Erklärung geprüft wird: Gesundheit unter `gesundheit`, Fotos je nach
 * `papierFotoSeite` unter `fotos` (Eltern) oder `fotosSelbst` (selbst).
 */
export function papierZielfeld(
	kind: Kind,
	art: 'gesundheit' | 'fotos',
	stichtag: string
): 'gesundheit' | 'fotos' | 'fotosSelbst' {
	return art === 'fotos' ? fotoWiderrufSchluessel(papierFotoSeite(kind, stichtag)) : art;
}

/**
 * Schutzregel nach einem Widerruf in der App oder auf Papier (Paket 5d, für
 * alle Kinder, auch Erwachsene): Nach einem Widerruf zählt nur noch eine
 * Erklärung mit einem Unterschriftsdatum *nach* dem Widerruf. Liefert das
 * Widerrufsdatum, wenn `datum` (Unterschrift der neuen Erklärung) am oder vor
 * diesem Widerruf liegt — die Oberfläche zeigt damit die Meldung.
 * `datenschutz` hat keinen Widerruf, die Regel greift dort nie. Prüft gegen
 * `einwilligung.letzterWiderruf` (Fix-Runde I1), nicht gegen das aktuelle
 * `widerrufenAm`: Eine erneute Zustimmung (`einwilligen`, `fotosSetzen`,
 * `zustimmungAusPapierSetzen`) ersetzt nur den verschachtelten Eintrag und
 * entfernt damit `widerrufenAm`, das Widerrufsdatum selbst bleibt hier aber
 * stehen — sonst ließe sich die Regel mit einer zwischenzeitlichen neuen
 * Zustimmung umgehen. Fotos: siehe `papierZielfeld`; schon das Abwählen
 * eines einzelnen Punkts zählt als Widerruf (Spez. D2 §2).
 */
export function papierVorWiderruf(
	kind: Kind,
	art: PapierArt,
	datum: string,
	stichtag: string
): string | undefined {
	if (art === 'datenschutz') return undefined;
	const feld = papierZielfeld(kind, art, stichtag);
	const letzterWiderruf = kind.einwilligung.letzterWiderruf?.[feld];
	return letzterWiderruf !== undefined && datum <= letzterWiderruf ? letzterWiderruf : undefined;
}

/**
 * Darf diese Person einen Papier-Nachweis ansehen, ersetzen oder löschen
 * (Entscheidung des Projektinitiators 23.10.)? Die Verwaltung immer; wer
 * hochgeladen hat, die eigene Datei `PAPIER_KORREKTUR_TAGE` Tage lang (Tag 6
 * noch ja, Tag 7 nicht mehr). Andere GL sehen nur das ✓, nie die Datei.
 */
export function papierDarfVerwalten(n: PapierNachweis, person: Person, stichtag: string): boolean {
	return (
		istVerwaltung(person) ||
		(n.vonId === person.id && stichtag < tagPlus(n.hochgeladenAm, PAPIER_KORREKTUR_TAGE))
	);
}

// Manche Browser kennen den Typ von HEIC-Fotos nicht und liefern ihn leer.
const TYP_NACH_ENDUNG: Record<string, string> = {
	pdf: 'application/pdf',
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	png: 'image/png',
	heic: 'image/heic'
};

/** Der Typ einer gewählten Datei, ohne Angabe des Browsers aus der Endung (sonst leer). */
export function typAusDatei(datei: File): string {
	const endung = datei.name.split('.').pop()?.toLowerCase() ?? '';
	return datei.type || TYP_NACH_ENDUNG[endung] || '';
}

/**
 * Prüft eine hochzuladende Datei (Testversion: nur Name, Typ und Größe, nie
 * der Inhalt). Leeres Ergebnis heißt gültig.
 */
export function papierDateiFehler(datei: {
	name: string;
	typ: string;
	groesse: number;
}): string | undefined {
	if (!datei.name.trim()) return 'Bitte eine Datei wählen.';
	if (!PAPIER_TYPEN.includes(datei.typ)) return 'Bitte ein PDF oder Foto (JPG, PNG, HEIC) wählen.';
	if (datei.groesse > PAPIER_MAX_BYTES) return 'Die Datei ist größer als 10 MB.';
	if (datei.groesse === 0) return 'Die Datei ist leer.';
	return undefined;
}

/**
 * Der Nachweis, aus dem die Zustimmung `art` gerade kommt (Oberfläche zeigt
 * damit „✓ Papier, {Datum}“). `undefined`, wenn die Zustimmung nicht (mehr)
 * von einem Papier-Nachweis kommt.
 */
export function papierZustimmung(kind: Kind, art: PapierArt): PapierNachweis | undefined {
	const id = kind.einwilligung.papier?.[art];
	if (!id) return undefined;
	return kind.papier?.find((n) => n.id === id);
}
