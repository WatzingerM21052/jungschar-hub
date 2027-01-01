/**
 * Mini-Führerschein (Entscheidung 0046): was ein Neuling bis zur Aufnahme
 * kennenlernt. Nur Abhaken, keine Noten und kein Vergleich mit anderen.
 * Gespeichert wird die Kennung, darum eine bestehende nie umbenennen.
 */
export const FUEHRERSCHEIN = [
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
] as const;
export type FuehrerscheinId = (typeof FUEHRERSCHEIN)[number]['id'];

const bekannt = (id: string): id is FuehrerscheinId => FUEHRERSCHEIN.some((p) => p.id === id);

/** Was schon geht, in der Reihenfolge der Liste. Unbekanntes und Doppeltes fällt weg. */
export const gekonnt = (ids: readonly string[] | undefined): FuehrerscheinId[] => {
	const da = new Set((ids ?? []).filter(bekannt));
	return FUEHRERSCHEIN.map((p) => p.id).filter((id) => da.has(id));
};
