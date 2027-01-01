/* Patrone der Minis-Teams (Entscheidung 0047). Wählen kann, wer den Plan führt. */
import { patron, teamWort } from '../minis/patrone';
import { darfPlanFuehren } from './minisAktionen.svelte';
import { demo } from './zustand.svelte';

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
