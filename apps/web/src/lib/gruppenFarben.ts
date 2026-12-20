/**
 * Gruppenfarben (Design-Runde B1, Spez. 2026-11-02 §1): Jede Gruppe hat genau
 * eine Farbe, gleich in Terminliste (Rand), Kalender (Punkt), Marken und
 * Legende. Die Werte stehen als Tokens in `design/tokens.css`.
 *
 * Gruppen, die in der Verwaltung neu angelegt werden (z. B. „igel“ oder
 * „fuechse-2“), bekommen das neutrale `--gruppe-sonst`. Die ID muss genau
 * passen, damit „fuechse-2“ nicht wie die Füchse aussieht.
 */
const bekannte: Record<string, string> = {
	fuechse: 'var(--gruppe-fuechse)',
	wichtel: 'var(--gruppe-wichtel)',
	adler: 'var(--gruppe-adler)',
	minis: 'var(--gruppe-minis)',
	pfarre: 'var(--gruppe-pfarre)',
	aktion: 'var(--gruppe-aktion)',
	eltern: 'var(--gruppe-eltern)'
};

export function gruppenFarbe(id: string): string {
	return Object.hasOwn(bekannte, id) ? bekannte[id] : 'var(--gruppe-sonst)';
}
