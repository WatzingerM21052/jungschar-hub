import { istFrei } from '../demo/freieSeiten';

/*
 * Seiten für echte Konten (Entscheidung 0015). Admin und Verantwortliche sehen
 * die ganze App. Speichert der Server auf einer Seite noch nicht alles, steht
 * dort eine Marke (`SpeichertNochNicht.svelte`). Alle anderen Konten sehen nur,
 * was für sie schon fertig ist.
 */

/** Für jedes Konto: eigene Daten und Inhalte ohne Personen. */
const FUER_ALLE: ReadonlySet<string> = new Set([
	'/',
	'/mehr',
	'/entdecken',
	// Wer eintragen darf und wer Namen sieht, entscheidet der Server (Entscheidung 0023).
	'/fundbuero',
	// Welche Alben jemand sieht, entscheidet der Server (Entscheidung 0024).
	'/galerie',
	'/galerie/[id]',
	// Zeigt nur, was das Konto in den Bereichen auch sonst sieht (Entscheidung 0025).
	'/archiv',
	// Schreiben darf jedes Konto, lesen nur die Verwaltung (Entscheidung 0026).
	'/feedback',
	'/aktionen',
	// Familien sehen, was der Server ihnen zeigt (Entscheidung 0036).
	'/kalender',
	'/aktionen/[id]',
	'/profil',
	'/einstellungen',
	'/konto',
	'/konto/kinder',
	'/konto/einladen',
	'/leitung/gruppe',
	'/mehr/pass',
	// Was jemand davon sieht, entscheidet der Server (Entscheidung 0020).
	'/minis',
	'/minis/danke/[kind]',
	'/minis/urkunde/[kind]',
	'/minis/verlauf/[kind]',
	'/leitung/minis',
	'/leitung/minis/verlauf/[kind]',
	'/neuigkeiten',
	'/neuigkeiten/brief/[id]',
	'/spiele',
	'/spiele/[id]',
	'/gruppenstunden',
	'/basteln',
	'/gruppenstunden/[id]',
	'/spielgeschichten',
	'/spielgeschichten/[id]',
	'/rituale',
	'/rituale/[id]'
]);
/** Dazu für Gruppenleitungen, und damit auch für die Verwaltung (Entscheidung 0036). */
const FUER_LEITUNG: ReadonlySet<string> = new Set([
	'/aktionen/[id]/organisation',
	'/aktionen/[id]/programm',
	'/aktivitaeten',
	'/organisation',
	'/leitung',
	'/leitung/aktionen',
	// Welche Kinder jemand sieht, entscheidet der Server (Entscheidung 0040).
	'/leitung/gruppe/[kind]',
	'/leitung/aufgaben',
	'/leitung/werkzeuge',
	'/leitung/rezepte',
	'/leitung/rezepte/[id]',
	'/leitung/rezepte/sammlungen',
	'/leitung/rezepte/sammlungen/[id]'
]);
/** Dazu nur für Admin und Verantwortliche. */
const FUER_VERWALTUNG: ReadonlySet<string> = new Set([
	'/leitung/elternabend/[id]',
	'/leitung/elternbriefe',
	'/leitung/elternbriefe/[id]',
	'/leitung/verwaltung',
	// Wer es sehen darf, prüft auch der Server (Entscheidung 0027).
	'/leitung/verwaltung/protokoll'
]);
export type Zugang = 'alle' | 'gl' | 'verwaltung';
/** Diese freien Seiten gehören zur Testversion. */
const NUR_TEST: ReadonlySet<string> = new Set([
	'/einloggen',
	'/anmelden',
	'/muster',
	'/muster/landschaften',
	'/muster/tageszeit'
]);

/** Was am Server schon eine eigene Seite hat, führt dorthin. */
export const UMWEG = {
	'/konto/gruppen': '/leitung/gruppe',
	'/mehr/kinder': '/konto/kinder'
} as const;
export const hatUmweg = (seite: string | null): seite is keyof typeof UMWEG =>
	seite !== null && Object.hasOwn(UMWEG, seite);

/** Was dort wirklich zu finden ist, wenn es vom Text der Testversion abweicht (Menü und Übersichten). */
const EIGENER_HINWEIS: Readonly<Record<string, string>> = {
	'/konto/gruppen': 'Gruppen, Kinder, Notfallkarten',
	'/mehr/kinder': 'Daten und Notfallkarte',
	'/leitung/verwaltung': 'Gruppen, Leitung, Anfragen, Papierkorb'
};
export const hinweisFuer = (pfad: string): string | undefined =>
	Object.hasOwn(EIGENER_HINWEIS, pfad) ? EIGENER_HINWEIS[pfad] : undefined;

/** Speichert der Server alles, was man auf dieser Seite ändern kann? `null` ist die Fehlerseite. */
export const seiteFertig = (routeId: string | null, zugang: Zugang): boolean =>
	routeId === null ||
	FUER_ALLE.has(routeId) ||
	(zugang !== 'alle' && FUER_LEITUNG.has(routeId)) ||
	(zugang === 'verwaltung' && FUER_VERWALTUNG.has(routeId)) ||
	(istFrei(routeId) && !NUR_TEST.has(routeId));

export const seiteOffen = (routeId: string | null, zugang: Zugang): boolean =>
	zugang === 'verwaltung'
		? routeId === null || !NUR_TEST.has(routeId)
		: seiteFertig(routeId, zugang);

/** Wohin ein Menüpunkt oder Werkzeug führt. `null`: gibt es für dieses Konto noch nicht. */
export function wegFuer(pfad: string, zugang: Zugang): string | null {
	// „Aufnehmen“ heißt am Server: einladen und Anfragen bestätigen.
	if (pfad === '/leitung/gruppe#aufnehmen') return '/konto/einladen';
	const seite = pfad.split(/[?#]/)[0];
	if (hatUmweg(seite)) return UMWEG[seite];
	return seiteOffen(seite, zugang) ? pfad : null;
}
