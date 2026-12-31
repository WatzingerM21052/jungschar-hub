/**
 * Fristen für den Papierkorb (Entscheidung 0034). Server und App rechnen mit
 * derselben Datei, damit ein Dialog nie etwas anderes verspricht, als geschieht.
 */
export const LOESCH_GRUENDE = ['leitung', 'familie'] as const;
/** Hat die Leitung gelöscht, oder hat die Familie es verlangt? */
export type LoeschGrund = (typeof LOESCH_GRUENDE)[number];
export type Fristen = Record<LoeschGrund, number>;

/** Gilt, solange der Admin nichts anderes einstellt. 0 heißt: sofort endgültig. */
export const FRIST_STANDARD: Readonly<Fristen> = { leitung: 30, familie: 0 };
/**
 * Länger geht es nicht. Verlangt eine Familie die Löschung, muss sie innerhalb
 * eines Monats erledigt sein (Art. 12 Abs. 3 DSGVO), der kürzeste hat 28 Tage.
 */
export const FRIST_HOECHSTENS: Readonly<Fristen> = { leitung: 90, familie: 28 };

export const TAG_MS = 24 * 60 * 60_000;

/** So viele Tage sind ab jetzt noch möglich. `seit`: Tag des Löschens bzw. des Antrags. */
export const tageMoeglich = (grund: LoeschGrund, seit: number, jetzt: number): number =>
	Math.max(0, Math.ceil((seit + FRIST_HOECHSTENS[grund] * TAG_MS - jetzt) / TAG_MS));

/** Die eingestellte Frist, bei einem älteren Antrag entsprechend kürzer. */
export const fristFuer = (
	grund: LoeschGrund,
	fristen: Fristen,
	seit: number,
	jetzt: number
): number => Math.min(fristen[grund], tageMoeglich(grund, seit, jetzt));

/** Ganze Tage von `von` bis `bis`. */
export const istFrist = (x: unknown, von: number, bis: number): x is number =>
	Number.isInteger(x) && (x as number) >= von && (x as number) <= bis;

/** So weit darf die Uhr am Gerät nachgehen, ohne dass ein Tag zu viel dasteht. */
const UHR_MS = 10 * 60_000;
/** Angefangene Tage zählen mit. */
export const restTage = (bis: number, jetzt: number): number =>
	bis <= jetzt ? 0 : Math.max(1, Math.ceil((bis - jetzt - UHR_MS) / TAG_MS));

export const tageText = (n: number): string => (n === 1 ? '1 Tag' : `${n} Tage`);
/** „30 Tage im Papierkorb“ oder „sofort endgültig“ */
export const fristText = (n: number): string =>
	n === 0 ? 'sofort endgültig' : `${tageText(n)} im Papierkorb`;

/** Pflicht-Begründung beim Ablehnen eines Eltern-Antrags (Spez. §5, Entscheidung 19.10.). */
export const BEGRUENDUNG_MIN = 10;
export const BEGRUENDUNG_MAX = 300;

/**
 * Prüft die Begründung beim Ablehnen eines Eltern-Antrags (Spez. §5,
 * Entscheidung 19.10.: Pflicht, 10–300 Zeichen). Leeres Ergebnis heißt
 * gültig.
 */
export function begruendungFehler(text: string): string | undefined {
	const laenge = text.trim().length;
	if (laenge === 0) return 'Bitte eine Begründung eingeben.';
	if (laenge < BEGRUENDUNG_MIN) return `Mindestens ${BEGRUENDUNG_MIN} Zeichen.`;
	if (laenge > BEGRUENDUNG_MAX) return `Höchstens ${BEGRUENDUNG_MAX} Zeichen.`;
	return undefined;
}
