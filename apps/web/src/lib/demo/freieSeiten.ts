/**
 * Ohne Anmeldung erreichbar sind nur die Anmeldeseite und Hilfe & Kinderschutz
 * (muss immer offen sein). Eine Stelle für den Wächter (+layout.ts) und den
 * Rahmen (+layout.svelte), damit beide dieselbe Vorstellung von „frei" haben.
 *
 * Vergleich über die Routen-ID (z. B. `/hilfe`), nicht über den Pfad: Routen-
 * IDs sind pro Route eindeutig, ein künftiges `/leitung/hilfe` bekäme eine
 * andere ID und würde hier nicht versehentlich mit `/hilfe` verwechselt.
 */
const FREIE_ROUTEN: ReadonlySet<string> = new Set(['/anmelden', '/hilfe']);

export function istFrei(routeId: string | null): boolean {
	return routeId !== null && FREIE_ROUTEN.has(routeId);
}
