/*
 * Eigene Schnellzugriffe (0033): freiwillig, Standard aus. Gespeichert nur auf
 * diesem Gerät, getrennt für Leitungsraum und Familien-Startseite. Hier liegen
 * nur Kennungen; was davon gezeigt wird, entscheiden immer die Rechte.
 */
export const SCHNELL_SCHLUESSEL = 'jh.schnellzugriffe';
export const SCHNELL_MAX = 4;
export type SchnellOrt = 'leitung' | 'familie';
type Stand = { an: boolean; leitung: string[]; familie: string[] };

const kennungen = (w: unknown): string[] =>
	Array.isArray(w)
		? [...new Set(w.filter((x): x is string => typeof x === 'string'))].slice(0, SCHNELL_MAX)
		: [];

export function schnellLesen(roh: string | null): Stand {
	try {
		const w = JSON.parse(roh ?? '{}') ?? {};
		return { an: w.an === true, leitung: kennungen(w.leitung), familie: kennungen(w.familie) };
	} catch {
		return { an: false, leitung: [], familie: [] };
	}
}
function laden(): Stand {
	try {
		return schnellLesen(localStorage.getItem(SCHNELL_SCHLUESSEL));
	} catch {
		return schnellLesen(null);
	}
}
const stand = $state(laden());

function sichern(): void {
	try {
		localStorage.setItem(SCHNELL_SCHLUESSEL, JSON.stringify(stand));
	} catch {
		/* nur für die Sitzung */
	}
}
export const schnellAn = (): boolean => stand.an;
export function schnellAnSetzen(an: boolean): void {
	stand.an = an;
	sichern();
}
export const schnellWahl = (ort: SchnellOrt): readonly string[] => stand[ort];
export function schnellWahlSetzen(ort: SchnellOrt, ids: readonly string[]): void {
	stand[ort] = kennungen([...ids]);
	sichern();
}

/** Die gewählten in der gewählten Reihenfolge; bleibt keine übrig, der Standard. */
export function schnellAuswahl<T extends { id: string }>(
	moeglich: readonly T[],
	wahl: readonly string[],
	standard: readonly T[]
): T[] {
	const eigene = wahl.flatMap((id) => moeglich.find((m) => m.id === id) ?? []);
	return eigene.length ? eigene : standard.slice(0, SCHNELL_MAX);
}
