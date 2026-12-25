import { geraet } from '../testraum/art';
import { kontoStand } from '../testraum/kontoStand.svelte';
import { verwaltet } from './identitaet';
import { hinweisFuer, seiteFertig, seiteOffen, wegFuer } from './wege';

/** Darf das eingeloggte echte Konto Termine und Inhalte pflegen? */
export const kontoVerwaltet = (): boolean =>
	geraet.echt && !!kontoStand.wert && verwaltet(kontoStand.wert);

/** Mit wie vielen Kindern ist das echte Konto verbunden? */
export const kontoKinder = (): number => (geraet.echt ? (kontoStand.wert?.kinder.length ?? 0) : 0);

/** In der Testversion ist jede Seite offen. */
export const routeOffen = (routeId: string | null): boolean =>
	!geraet.echt || seiteOffen(routeId, kontoVerwaltet());

/** Echtes Konto auf einer Seite, die der Server noch nicht (ganz) speichert. */
export const speichertNochNicht = (routeId: string | null): boolean =>
	geraet.echt && !seiteFertig(routeId, kontoVerwaltet());

/** Lässt Einträge weg, deren Seite es für echte Konten noch nicht gibt, und lenkt die übrigen richtig. */
export function mitOffenemWeg<T extends { pfad: string; hinweis?: string }>(
	eintraege: readonly T[]
): T[] {
	if (!geraet.echt) return [...eintraege];
	return eintraege.flatMap((e) => {
		const pfad = wegFuer(e.pfad, kontoVerwaltet());
		if (!pfad) return [];
		return [{ ...e, pfad, ...(e.hinweis ? { hinweis: hinweisFuer(e.pfad) ?? e.hinweis } : {}) }];
	});
}
