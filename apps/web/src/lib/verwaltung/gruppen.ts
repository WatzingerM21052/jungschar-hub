/**
 * Reine Regeln rund um Gruppen: Gültigkeit von Codes/Links, Jahreswechsel und
 * Wechselanfragen (Spez. §2, §4.1). Der Stichtag kommt immer von außen, damit
 * alles ohne Uhrzeit testbar ist.
 */
import { tagPlus } from '../leitung';
import { alterAm } from './stammblatt';
import type { AufloesungsWahl, Kind, Verwaltungsgruppe, Wechselanfrage } from './modell';

export const GUELTIG_TAGE = 14;
export const WECHSEL_ERINNERN_TAGE = 14;

/** Gültig von `erstellt` bis einschließlich erstellt + 13 Tage (14 Tage). */
export function istGueltig(erstellt: string, stichtag: string): boolean {
	return erstellt <= stichtag && stichtag <= gueltigBis(erstellt);
}

/** erstellt + 13 Tage, JJJJ-MM-TT. */
export function gueltigBis(erstellt: string): string {
	return tagPlus(erstellt, GUELTIG_TAGE - 1);
}

/** September und Oktober: Beginn des Jungscharjahrs. */
export function istJahreswechselZeit(stichtag: string): boolean {
	const monat = stichtag.slice(5, 7);
	return monat === '09' || monat === '10';
}

/**
 * Macht aus einer Eingabe im Feld „Code oder Einladung“ den reinen Code
 * (Spez. §4.1): Ein eingefügter Einladungs-Link (`EinladungsLink.svelte`,
 * z. B. „https://host/basis/einladung/FUE-7K2Q“, auch mit Schrägstrich am
 * Ende oder `?…`/`#…` danach) wird auf sein letztes Pfadsegment reduziert.
 * Ein pur eingegebener Code bleibt dabei unverändert. Danach immer getrimmt
 * und groß geschrieben — Codes gelten unabhängig von Groß-/Kleinschreibung.
 */
export function codeAusEingabe(eingabe: string): string {
	const ohneAnhang = eingabe.split(/[?#]/)[0];
	const segmente = ohneAnhang.split('/').filter((s) => s.trim());
	const letztes = segmente.at(-1) ?? '';
	return letztes.trim().toUpperCase();
}

/**
 * Aktive Kinder der Gruppe, die am Stichtag älter als `alterBis` dieser
 * Gruppe sind; mit der ersten anderen Gruppe als Ziel, deren Altersbereich
 * das Alter enthält (falls es eine gibt). Kinder ohne Geburtsdatum und
 * gesperrte Kinder tauchen nie auf.
 */
export function jahreswechselVorschlaege<
	K extends Pick<Kind, 'gruppen' | 'geburtsdatum'> & { status: string },
	G extends Pick<Verwaltungsgruppe, 'id' | 'alterVon' | 'alterBis'>
>(
	kinder: readonly K[],
	gruppen: readonly G[],
	gruppeId: string,
	stichtag: string
): { kind: K; alter: number; ziel?: G }[] {
	const quelle = gruppen.find((g) => g.id === gruppeId);
	if (!quelle) return [];
	return kinder
		.filter((k) => k.status === 'aktiv' && k.gruppen.includes(gruppeId) && k.geburtsdatum)
		.map((k) => ({ kind: k, alter: alterAm(k.geburtsdatum!, stichtag) }))
		.filter(({ alter }) => alter > quelle.alterBis)
		.map(({ kind, alter }) => ({
			kind,
			alter,
			ziel: gruppen.find(
				(g) => !kind.gruppen.includes(g.id) && g.alterVon <= alter && alter <= g.alterBis
			)
		}));
}

/** Aktive Kinder ohne Gruppe („Nicht zugeordnet“, keine Gruppe!). */
export function nichtZugeordnet(kinder: Kind[]): Kind[] {
	return kinder.filter((k) => k.status === 'aktiv' && k.gruppen.length === 0);
}

/** Ab dem 14. Tag ohne Antwort gilt eine Wechselanfrage als überfällig. */
export function wechselUeberfaellig(a: Wechselanfrage, stichtag: string): boolean {
	return stichtag >= tagPlus(a.datum, WECHSEL_ERINNERN_TAGE);
}

export const GRUPPENNAME_MAX = 30;
export const SYMBOL_MAX = 4;
export const ALTER_MAX = 18;
/** Vor-/Nachname eines Kindes beim Anlegen (Spez. §4.1), wie `maxlength` im Dialog. */
export const KIND_NAME_MAX = 40;

/** Eingabe für das Bearbeiten einer Gruppe: wie `Verwaltungsgruppe`, ohne `id`/`leitung`. */
export type GruppeBearbeitenEingabe = {
	name: string;
	symbol?: string;
	/** Aus einem leeren Zahlenfeld kommt `null`: ungültig. */
	alterVon: number | null;
	alterBis: number | null;
};

/**
 * Prüft die Eingabe für eine Gruppe. Leeres Ergebnis heißt gültig. Dieselbe
 * Prüfung nutzen Dialog und Zustand, damit beide nie auseinanderlaufen.
 * Symbol-Länge in Unicode-Zeichen (🦅 zählt als eins).
 */
export function gruppeEingabeFehler(e: GruppeBearbeitenEingabe): {
	name?: string;
	symbol?: string;
	alter?: string;
} {
	const fehler: { name?: string; symbol?: string; alter?: string } = {};
	const name = e.name.trim();
	if (!name) fehler.name = 'Bitte gib einen Namen ein.';
	else if (name.length > GRUPPENNAME_MAX) fehler.name = `Höchstens ${GRUPPENNAME_MAX} Zeichen.`;
	const symbol = e.symbol?.trim() ?? '';
	if ([...symbol].length > SYMBOL_MAX) fehler.symbol = `Höchstens ${SYMBOL_MAX} Zeichen.`;
	const { alterVon: von, alterBis: bis } = e;
	if (!Number.isInteger(von) || !Number.isInteger(bis))
		fehler.alter = 'Bitte ganze Jahre eingeben.';
	else if (von! < 0 || bis! > ALTER_MAX)
		fehler.alter = `Das Alter liegt zwischen 0 und ${ALTER_MAX} Jahren.`;
	else if (von! > bis!) fehler.alter = '„Von“ darf nicht größer sein als „bis“.';
	return fehler;
}

/** Gilt für „Gruppe auflösen“ und die Bestätigung der Auflösungsanfrage. */
export const AUFLOESUNG_ANDERE_GRUPPEN =
	'Kinder, die auch in einer anderen Gruppe sind, bleiben dort.';

/**
 * Was mit den Kindern einer aufgelösten Gruppe passiert, als ein Satz für
 * beide Dialoge. Beim Verschieben ohne Zielgruppe (die wird im Dialog erst
 * gewählt) bleibt nur die Annahme durch die neue Leitung. Sonst zählen nur
 * Kinder ohne andere Gruppe, alle übrigen bleiben dort.
 */
export function aufloesungFolgen(
	art: AufloesungsWahl['art'],
	anzahl: number,
	zielName?: string
): string {
	const eins = anzahl === 1;
	const kinder = eins ? 'Das Kind' : `Die ${anzahl} Kinder`;
	if (art === 'verschieben') {
		const annahme = `Die Leitung der neuen Gruppe nimmt ${eins ? 'es' : 'sie'} an.`;
		if (!zielName) return annahme;
		return `${kinder} ${eins ? 'wechselt' : 'wechseln'} zu ${zielName}. ${annahme}`;
	}
	if (!anzahl) return 'Alle bleiben in ihrer anderen Gruppe.';
	if (art === 'herausnehmen')
		return `${kinder} ${eins ? 'steht' : 'stehen'} dann bei den Verantwortlichen unter ‚Nicht zugeordnet‘.`;
	return `${kinder} ${eins ? 'wird' : 'werden'} gesperrt, und es entsteht je Kind eine Löschanfrage.`;
}
