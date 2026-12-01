/**
 * Anzeigenamen der Minis (Gesamt-Review K2): eine Regel statt sechs Kopien.
 * Gelöschte Kinder stehen in fremden Datensätzen (Vertretungen, Anwesenheit)
 * als Platzhalter `MINI_GELOESCHT` (Review Block 4 W1, Art. 17); unbekannte
 * IDs heißen „Unbekannt“.
 */

/** Steht statt der ID eines gelöschten Kindes in fremden Datensätzen. */
export const MINI_GELOESCHT = 'mini-geloescht';
/** So heißt der Platzhalter in Listen und Sätzen. */
export const MINI_GELOESCHT_NAME = 'Ehemaliges Mini';

/** Name zu einer Mini-ID; ohne ID (z. B. noch niemand übernimmt) ein leerer Text. */
export function miniName(namen: ReadonlyMap<string, string>, id: string | undefined): string {
	if (!id) return '';
	if (id === MINI_GELOESCHT) return MINI_GELOESCHT_NAME;
	return namen.get(id) ?? 'Unbekannt';
}
