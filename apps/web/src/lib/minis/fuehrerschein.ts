/**
 * Mini-Führerschein (Entscheidung 0046): was ein Neuling bis zur Aufnahme
 * kennenlernt. Nur Abhaken, keine Noten und kein Vergleich mit anderen.
 * Das ist der Standard, die Leitung kann die Punkte ändern.
 * Gespeichert wird die Kennung, darum eine bestehende nie umbenennen.
 */
export type FuehrerscheinPunkt = { id: string; text: string; mehr: string };
export const FUEHRERSCHEIN: readonly FuehrerscheinPunkt[] = [
	{ id: 'sakristei', text: 'Sakristei kennen', mehr: 'Wo Gewand, Kerzen und Glocken sind' },
	{ id: 'gewand', text: 'Gewand anziehen', mehr: 'Richtige Größe, danach ordentlich aufhängen' },
	{ id: 'kreuzzeichen', text: 'Kreuzzeichen und Kniebeuge', mehr: 'In Ruhe und gemeinsam' },
	{ id: 'einzug', text: 'Einzug und Auszug', mehr: 'Reihenfolge, Abstand und der eigene Platz' },
	{ id: 'ablauf', text: 'Ablauf der Messe', mehr: 'Wann stehen, sitzen und knien wir?' },
	{ id: 'gaben', text: 'Gaben bringen', mehr: 'Brot, Wein und Wasser zum Altar' },
	{ id: 'haende', text: 'Händewaschung', mehr: 'Krug, Schale und Tuch reichen' },
	{ id: 'laeuten', text: 'Läuten bei der Wandlung', mehr: 'Den richtigen Moment erkennen' },
	{ id: 'leuchter', text: 'Leuchter tragen', mehr: 'Sicher gehen, gut aufpassen mit dem Feuer' },
	{ id: 'dienst', text: 'Erster Dienst zu zweit', mehr: 'Mit einem erfahrenen Mini an der Seite' }
];
export const PUNKTE_MAX = 20;
export const PUNKT_TEXT_MAX = 50;
export const PUNKT_MEHR_MAX = 100;

/** Was schon geht, in der Reihenfolge der Liste. Unbekanntes und Doppeltes fällt weg. */
export const gekonnt = (
	ids: readonly string[] | undefined,
	punkte: readonly FuehrerscheinPunkt[] = FUEHRERSCHEIN
): string[] => punkte.map((p) => p.id).filter((id) => ids?.includes(id));

/** Aufgeräumte Liste zum Speichern. Text: was noch nicht passt. */
export function punkteGeprueft(
	punkte: readonly FuehrerscheinPunkt[]
): FuehrerscheinPunkt[] | string {
	const neu = punkte.map((p) => ({ id: p.id, text: p.text.trim(), mehr: p.mehr.trim() }));
	if (!neu.length) return 'Mindestens ein Punkt muss bleiben.';
	if (neu.length > PUNKTE_MAX) return `Höchstens ${PUNKTE_MAX} Punkte.`;
	if (neu.some((p) => !p.text)) return 'Jeder Punkt braucht einen Namen.';
	if (neu.some((p) => p.text.length > PUNKT_TEXT_MAX || p.mehr.length > PUNKT_MEHR_MAX))
		return 'Ein Text ist zu lang.';
	return neu;
}
