import { geraet } from '../testraum/art';
import { kontoStand } from '../testraum/kontoStand.svelte';
import { nichtInAnsicht } from './elternansicht';
import type { GlRecht } from '../verwaltung/modell';
import { imLeitungsraum, stufeVon, verwaltet } from './identitaet';
import { hinweisFuer, seiteFertig, seiteOffen, wegFuer, type Zugang } from './wege';

/** Admin oder Verantwortliche im echten Konto: Sie dürfen an den Inhalten alles ändern. */
export const kontoVerwaltet = (): boolean =>
	geraet.echt && !!kontoStand.wert && verwaltet(kontoStand.wert);

/**
 * Arbeitet das echte Konto mit den Inhalten vom Server, also im Leitungsraum?
 * Verwaltung und Gruppenleitungen. Alle anderen lesen nur, was der Server ihnen zeigt.
 */
export const hatInhalte = (): boolean =>
	geraet.echt && !!kontoStand.wert && imLeitungsraum(kontoStand.wert);

const zugang = (): Zugang => (kontoVerwaltet() ? 'verwaltung' : hatInhalte() ? 'gl' : 'alle');

/** Gruppenleitung ohne Verwaltung, in einer starken Sitzung: sieht Listen nur für ihre Gruppen. */
export const leitetGruppe = (): boolean =>
	geraet.echt && !!kontoStand.wert && !kontoVerwaltet() && stufeVon(kontoStand.wert) === 'gl';

/** Hat der Admin diesem Konto das Recht weggenommen (Entscheidung 0035)? Der Server prüft es noch einmal. */
export const rechtFehlt = (recht: GlRecht): boolean => !!kontoStand.wert?.entzogen?.includes(recht);

/** Mit wie vielen Kindern ist das echte Konto verbunden? */
export const kontoKinder = (): number => (geraet.echt ? (kontoStand.wert?.kinder.length ?? 0) : 0);

/** In der Testversion ist jede Seite offen. */
export const routeOffen = (routeId: string | null): boolean =>
	!geraet.echt || (!nichtInAnsicht(routeId) && seiteOffen(routeId, zugang()));

/** Echtes Konto auf einer Seite, die der Server noch nicht (ganz) speichert. */
export const speichertNochNicht = (routeId: string | null): boolean =>
	geraet.echt && !seiteFertig(routeId, zugang());

/** Lässt Einträge weg, deren Seite es für echte Konten noch nicht gibt, und lenkt die übrigen richtig. */
export function mitOffenemWeg<T extends { pfad: string; hinweis?: string }>(
	eintraege: readonly T[]
): T[] {
	if (!geraet.echt) return [...eintraege];
	return eintraege.flatMap((e) => {
		const pfad = wegFuer(e.pfad, zugang());
		if (!pfad || nichtInAnsicht(pfad)) return [];
		return [{ ...e, pfad, ...(e.hinweis ? { hinweis: hinweisFuer(e.pfad) ?? e.hinweis } : {}) }];
	});
}
