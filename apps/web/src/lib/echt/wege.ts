import { istFrei } from '../demo/freieSeiten';

/*
 * Welche Seiten ein echtes Konto öffnet (Entscheidung 0015). Offen ist eine
 * Seite erst, wenn der Server alles speichert, was man dort ändern kann. Menü,
 * Werkzeuge und Rahmen fragen alle hier, damit kein Knopf ins Leere führt.
 */

/** Für jedes Konto: eigene Daten und Inhalte ohne Personen. */
const FUER_ALLE: ReadonlySet<string> = new Set([
	'/',
	'/mehr',
	'/entdecken',
	'/profil',
	'/einstellungen',
	'/konto',
	'/konto/kinder',
	'/konto/gruppen',
	'/konto/einladen',
	'/spiele',
	'/spiele/[id]',
	'/gruppenstunden',
	'/gruppenstunden/[id]',
	'/spielgeschichten',
	'/spielgeschichten/[id]',
	'/rituale',
	'/rituale/[id]'
]);
/** Dazu für Admin und Verantwortliche: Nur sie laden Termine und Rezepte vom Server. */
const FUER_VERWALTUNG: ReadonlySet<string> = new Set([
	'/kalender',
	'/aktivitaeten',
	'/aktionen',
	'/organisation',
	'/leitung',
	'/leitung/aufgaben',
	'/leitung/werkzeuge',
	'/leitung/rezepte',
	'/leitung/rezepte/[id]',
	'/leitung/rezepte/sammlungen',
	'/leitung/rezepte/sammlungen/[id]'
]);
/** Diese freien Seiten gehören zur Testversion. */
const NUR_TEST: ReadonlySet<string> = new Set(['/einloggen', '/anmelden', '/muster']);

/** Was am Server schon eine eigene Seite hat, führt dorthin. */
export const UMWEG = {
	'/leitung/gruppe': '/konto/gruppen',
	'/leitung/verwaltung': '/konto/einladen',
	'/mehr/kinder': '/konto/kinder'
} as const;
export const hatUmweg = (seite: string | null): seite is keyof typeof UMWEG =>
	seite !== null && Object.hasOwn(UMWEG, seite);

/** Was auf der Seite eines Umwegs wirklich zu finden ist (Menü und Übersichten). */
const UMWEG_HINWEIS: Record<keyof typeof UMWEG, string> = {
	'/leitung/gruppe': 'Gruppen, Kinder, Notfallkarten',
	'/leitung/verwaltung': 'Einladen, Rollen, Anfragen',
	'/mehr/kinder': 'Daten und Notfallkarte'
};
export const hinweisFuer = (pfad: string): string | undefined =>
	hatUmweg(pfad) ? UMWEG_HINWEIS[pfad] : undefined;

/** `null` ist die Fehlerseite. */
export const seiteOffen = (routeId: string | null, verwaltet: boolean): boolean =>
	routeId === null ||
	FUER_ALLE.has(routeId) ||
	(verwaltet && FUER_VERWALTUNG.has(routeId)) ||
	(istFrei(routeId) && !NUR_TEST.has(routeId));

/** Wohin ein Menüpunkt oder Werkzeug führt. `null`: gibt es für echte Konten noch nicht. */
export function wegFuer(pfad: string, verwaltet: boolean): string | null {
	const seite = pfad.split(/[?#]/)[0];
	if (hatUmweg(seite)) return UMWEG[seite];
	return seiteOffen(seite, verwaltet) ? pfad : null;
}
