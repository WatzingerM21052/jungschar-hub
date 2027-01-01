/**
 * Mitbringliste einer Aktion (Entscheidung 0049): Was gebraucht wird, steht an
 * der Aktion. Wer was bringt, steht getrennt davon bei der Anmeldung des Kindes.
 */
export type AktionDing = { id: string; was: string; anzahl: number };
/** Eine Zusage. `kind` leer: andere Familien zusammen, ohne Namen. */
export type Beitrag = { ding: string; kind: string; menge: number };

export const BEITRAG_GRENZEN = { was: 60, anzahl: 50, dinge: 30 } as const;

export function dingAusEingabe(
	id: string,
	e: { was: string; anzahl: number | null }
): AktionDing | null {
	const was = e.was.trim().slice(0, BEITRAG_GRENZEN.was);
	const anzahl = Math.round(e.anzahl ?? 0);
	return was && anzahl >= 1 && anzahl <= BEITRAG_GRENZEN.anzahl ? { id, was, anzahl } : null;
}

export const zugesagt = (beitraege: readonly Beitrag[], ding: string): number =>
	beitraege.reduce((n, b) => (b.ding === ding ? n + b.menge : n), 0);
