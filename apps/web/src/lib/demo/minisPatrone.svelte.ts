/* Patrone der Minis-Teams (Entscheidung 0047). Wählen kann, wer den Plan führt. */
import { patron, patronVorschlag, teamWort } from '../minis/patrone';
import { darfPlanFuehren } from './minisAktionen.svelte';
import { demo, type Umkehr } from './zustand.svelte';

const TEAMS_HOECHSTENS = 30;

/** „Team 2 · Florian“. Liest den Zustand, darum in `$derived` oder im Markup. */
export const teamName = (nr: number): string => teamWort(nr, demo.minisPatrone);

/** Setzt den Patron eines Teams, leer: keiner. Ein Patron gehört nur zu einem Team. */
export function patronSetzen(nr: number, id: string): boolean {
	if (!darfPlanFuehren() || !Number.isInteger(nr) || nr < 1 || nr > TEAMS_HOECHSTENS) return false;
	if (id && !patron(id)) return false;
	const neu = Array.from({ length: Math.max(nr, demo.minisPatrone.length) }, (_, i) =>
		i === nr - 1 ? id : demo.minisPatrone[i] === id ? '' : (demo.minisPatrone[i] ?? '')
	);
	while (neu.length && !neu.at(-1)) neu.pop();
	demo.minisPatrone = neu;
	return true;
}

export const ohnePatron = (teams: readonly number[]): number[] =>
	teams.filter((nr) => !patron(demo.minisPatrone[nr - 1]));

/** Gibt jedem Team ohne Patron einen freien. Mit Rückgängig, `null`: nichts zu tun. */
export function patroneVorschlagen(teams: readonly number[], zufall?: () => number): Umkehr | null {
	const alt = [...demo.minisPatrone];
	for (const nr of ohnePatron(teams)) {
		const id = patronVorschlag(demo.minisPatrone, zufall);
		if (!id || !patronSetzen(nr, id)) break;
	}
	const neu = demo.minisPatrone;
	if (JSON.stringify(alt) === JSON.stringify(neu)) return null;
	return () => {
		if (JSON.stringify(demo.minisPatrone) === JSON.stringify(neu)) demo.minisPatrone = alt;
	};
}
