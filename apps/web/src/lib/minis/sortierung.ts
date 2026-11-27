/**
 * Reihenfolge der Namen in allen Minis-Plänen und -Listen (P9f2c, Issue #145
 * Punkt 4): zuerst die Oberminis, dann die Minis, zuletzt die Neulinge („in
 * Vorbereitung“), innerhalb jeder Gruppe alphabetisch aufsteigend (deutsch).
 * Nur für die Anzeige: Pläne und Vorschläge selbst behalten ihre Reihenfolge.
 */
export type MiniRang = { name: string; obermini?: boolean; inVorbereitung?: boolean };

const rang = (m: MiniRang) => (m.obermini ? 0 : m.inVorbereitung ? 2 : 1);

export const nachRolleUndName = (a: MiniRang, b: MiniRang): number =>
	rang(a) - rang(b) || a.name.localeCompare(b.name, 'de');

/** Eine sortierte Kopie. */
export const minisSortiert = <T extends MiniRang>(minis: readonly T[]): T[] =>
	[...minis].sort(nachRolleUndName);

/**
 * IDs in dieser Reihenfolge, nachgeschlagen in `minis`; Unbekannte (z. B.
 * Ehemalige ohne Eintrag) bleiben in ihrer Reihenfolge am Ende.
 */
export function idsSortiert(
	ids: readonly string[],
	minis: readonly (MiniRang & { id: string })[]
): string[] {
	const nach = new Map(minis.map((m) => [m.id, m]));
	const bekannt = ids.filter((id) => nach.has(id));
	const rest = ids.filter((id) => !nach.has(id));
	return [...bekannt.sort((a, b) => nachRolleUndName(nach.get(a)!, nach.get(b)!)), ...rest];
}
