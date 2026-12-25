let laufend = 0;

/**
 * Neue Kennung, z. B. „k-m3x2z1-7-9f3ac1d2“: Präfix, Zeit, laufende Nummer und
 * Zufall. Ohne den Zufall könnten zwei Geräte im selben Augenblick dieselbe
 * vergeben, und beim Abgleich ginge einer der beiden Einträge verloren.
 */
export function neueKennung(praefix: string): string {
	const zufall = crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0');
	return `${praefix}-${Date.now().toString(36)}-${++laufend}-${zufall}`;
}
