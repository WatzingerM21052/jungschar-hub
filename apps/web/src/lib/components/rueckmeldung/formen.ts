/**
 * Gemeinsame Formen der Rückmeldungs-Szenen (Bühne 72 × 28, siehe
 * `Rueckmeldung.svelte`). Alle Szenen zeichnen mit denselben Bausteinen,
 * damit sie wie aus einem Guss wirken.
 */

/** Schultern einer Person, Mitte `x`; der Kopf ist ein Kreis bei `y = 10`. */
export const schultern = (x: number, k = 1) =>
	`M${x - 5.6 * k} 21.5 a${5.6 * k} ${5 * k} 0 0 1 ${11.2 * k} 0`;

/** Mülleimer (Lucide „trash-2“ im 24er-Raster), Deckel getrennt beweglich. */
export const EIMER = {
	koerper: 'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6',
	rillen: 'M10 11v6M14 11v6',
	deckel: ['M3 6h18', 'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2']
} as const;

/** Ein Blatt Papier mit Eselsohr, 7,5 × 9, Ursprung oben links. */
export const BLATT = { umriss: 'M0 0h5l2.5 2.5V9H0Z', ecke: 'M5 0v2.5h2.5' } as const;

/** Vierzackiger Funke um (x, y), Größe g. */
export function funke(x: number, y: number, g: number): string {
	const a = 3.2 * g;
	const b = 0.9 * g;
	return `M${x} ${y - a} Q${x + b} ${y - b} ${x + a} ${y} Q${x + b} ${y + b} ${x} ${y + a} Q${x - b} ${y + b} ${x - a} ${y} Q${x - b} ${y - b} ${x} ${y - a}Z`;
}
