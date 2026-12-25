import { echtbetrieb } from '#lib/betrieb.ts';

/**
 * Ohne Einloggen erreichbar sind nur die Login-Seite `/einloggen`, ihre alte
 * Adresse `/anmelden` (leitet um, Design-Runde B2), Hilfe & Kinderschutz (muss
 * immer offen sein) und seit Rework P4 die übrigen Ziele des Footers:
 * Anleitung und die Rechtstexte (Impressum, Datenschutz, Nutzungsbedingungen
 * müssen vor dem Einloggen lesbar sein, E8). Seit D1 auch die nicht verlinkte
 * Musterseite `/muster` (nur Fantasiedaten, zur Sichtung ohne Rollenwechsel).
 * Alle sind statisch, ohne Daten. Eine Stelle für den Wächter (+layout.ts) und den
 * Rahmen (+layout.svelte), damit beide dieselbe Vorstellung von „frei" haben.
 *
 * Vergleich über die Routen-ID (z. B. `/hilfe`), nicht über den Pfad: Routen-
 * IDs sind pro Route eindeutig, ein künftiges `/leitung/hilfe` bekäme eine
 * andere ID und würde hier nicht versehentlich mit `/hilfe` verwechselt.
 */
const FREIE_ROUTEN: ReadonlySet<string> = new Set([
	'/einloggen',
	'/anmelden',
	// Einladung annehmen und Konto anlegen (Entscheidung 0010).
	'/einladung',
	'/neues-passwort',
	'/einrichten',
	'/hilfe',
	'/anleitung',
	'/impressum',
	'/datenschutz',
	'/nutzungsbedingungen',
	// Nur im Testbetrieb (Struktur-Audit 30.11., Nr. 11); im Echtbetrieb gibt es die Seite nicht.
	...(echtbetrieb ? [] : ['/muster'])
]);

export function istFrei(routeId: string | null): boolean {
	return routeId !== null && FREIE_ROUTEN.has(routeId);
}

/**
 * Seiten für das echte Konto (Entscheidung 0011): Sie zeigen nur, was der
 * Server diesem Konto gibt, und brauchen darum keine gewählte Testperson.
 */
const KONTO_ROUTEN: ReadonlySet<string> = new Set([
	'/konto/kinder',
	'/konto/gruppen',
	'/konto/einladen'
]);
export const nurMitKonto = (routeId: string | null, konto: string | null): boolean =>
	!!konto && routeId !== null && KONTO_ROUTEN.has(routeId);

/**
 * Alles, was ein echtes Konto öffnen darf (Entscheidung 0014): was der Server
 * schon kann, und Inhalte ohne Personen. Andere Seiten zeigen noch Testpersonen
 * und führen darum zur Startseite. `null` ist die Fehlerseite.
 */
const ECHTE_ROUTEN: ReadonlySet<string> = new Set([
	'/',
	'/konto',
	'/einstellungen',
	'/spiele',
	'/spiele/[id]',
	'/gruppenstunden',
	'/gruppenstunden/[id]',
	'/spielgeschichten',
	'/spielgeschichten/[id]',
	'/rituale',
	'/rituale/[id]'
]);
/** Diese freien Seiten gehören zur Testversion. */
const NUR_TEST: ReadonlySet<string> = new Set(['/einloggen', '/anmelden', '/muster']);
export const echtErlaubt = (routeId: string | null): boolean =>
	routeId === null ||
	ECHTE_ROUTEN.has(routeId) ||
	KONTO_ROUTEN.has(routeId) ||
	(istFrei(routeId) && !NUR_TEST.has(routeId));
