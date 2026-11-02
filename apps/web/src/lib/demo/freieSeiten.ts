/**
 * Ohne Einloggen erreichbar sind nur die Login-Seite `/einloggen`, ihre alte
 * Adresse `/anmelden` (leitet um, Design-Runde B2) und Hilfe & Schutz (muss
 * immer offen sein). Eine Stelle für den Wächter (+layout.ts) und den
 * Rahmen (+layout.svelte), damit beide dieselbe Vorstellung von „frei" haben.
 *
 * Vergleich über die Routen-ID (z. B. `/hilfe`), nicht über den Pfad: Routen-
 * IDs sind pro Route eindeutig, ein künftiges `/leitung/hilfe` bekäme eine
 * andere ID und würde hier nicht versehentlich mit `/hilfe` verwechselt.
 */
const FREIE_ROUTEN: ReadonlySet<string> = new Set(['/einloggen', '/anmelden', '/hilfe']);

export function istFrei(routeId: string | null): boolean {
	return routeId !== null && FREIE_ROUTEN.has(routeId);
}
