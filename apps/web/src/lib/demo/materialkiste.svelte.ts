/*
 * Welche Kiste gerade gilt (Block D, 15.12.): Die Leitung sieht die Kiste
 * einer ihrer Gruppen, bei mehreren die zuletzt gewählte. Die Verwaltung
 * sieht alle, auch ohne eigene Gruppe. Familien sehen keine Kiste und darum
 * auch keine Kennzeichen.
 */
import { eigeneGruppen, sichtbareGruppen } from './auswahl.svelte';
import { PFARR_KISTE } from './materialkiste';
import { demo } from './zustand.svelte';

const wahl = $state({ gruppe: null as string | null });

/** Gruppen, deren Kiste die angemeldete Leitung sehen kann. */
export function kistenGruppen(): { id: string; name: string }[] {
	if (demo.rolle !== 'leitung') return [];
	// Eigene Gruppen zuerst, dann die gemeinsame Kiste der Pfarre, dann die übrigen Gruppen.
	const eigene = eigeneGruppen();
	const alsKiste = (g: { id: string; name: string }) => ({ id: g.id, name: `Gruppe ${g.name}` });
	return [
		...eigene.map(alsKiste),
		{ id: PFARR_KISTE, name: 'Ganze Pfarre' },
		...sichtbareGruppen()
			.filter((g) => !eigene.some((e) => e.id === g.id))
			.map(alsKiste)
	];
}

/** Die Gruppe der gerade geltenden Kiste, `null` für Familien oder ohne Gruppe. */
export function kistenGruppe(): string | null {
	const liste = kistenGruppen();
	if (liste.length === 0) return null;
	return liste.some((g) => g.id === wahl.gruppe) ? wahl.gruppe : liste[0].id;
}

export function kistenGruppeWaehlen(id: string): void {
	wahl.gruppe = id;
}

/** Was in dieser Kiste liegt. Eine Gruppe, die noch nichts eingetragen hat, hat eine leere. */
export const kistenInhalt = (id: string): readonly string[] => demo.materialkiste[id] ?? [];

/**
 * Was die geltende Gruppe benutzen kann: ihre eigene Kiste und die der ganzen
 * Pfarre. `null`, wenn keine gilt (dann keine Kennzeichen).
 */
export function aktuelleKiste(): readonly string[] | null {
	const g = kistenGruppe();
	if (!g) return null;
	const eigene = kistenInhalt(g);
	return [...eigene, ...kistenInhalt(PFARR_KISTE).filter((d) => !eigene.includes(d))];
}
