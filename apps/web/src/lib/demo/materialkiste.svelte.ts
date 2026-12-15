/*
 * Welche Kiste gerade gilt (Block D, 15.12.): Die Leitung sieht die Kiste
 * einer ihrer Gruppen, bei mehreren die zuletzt gewählte. Familien sehen
 * keine Kiste und darum auch keine Kennzeichen.
 */
import { eigeneGruppen } from './auswahl.svelte';
import { PFARR_KISTE } from './materialkiste';
import { demo } from './zustand.svelte';

const wahl = $state({ gruppe: null as string | null });

/** Gruppen, deren Kiste die angemeldete Leitung sehen kann. */
export function kistenGruppen(): { id: string; name: string }[] {
	if (demo.rolle !== 'leitung') return [];
	// Eigene Gruppen zuerst, dazu immer die gemeinsame Kiste der Pfarre.
	return [
		...eigeneGruppen()
			.filter((g) => g.id in demo.materialkiste)
			.map((g) => ({ id: g.id, name: `Gruppe ${g.name}` })),
		{ id: PFARR_KISTE, name: 'Ganze Pfarre' }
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

/** Inhalt der geltenden Kiste oder `null`, wenn keine gilt (dann keine Kennzeichen). */
export function aktuelleKiste(): readonly string[] | null {
	const g = kistenGruppe();
	return g ? demo.materialkiste[g] : null;
}
