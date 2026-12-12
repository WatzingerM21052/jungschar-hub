import {
	design,
	designSetzen,
	designsZuruecksetzen,
	type DesignVon
} from '#lib/darstellung/designs.svelte.ts';

/**
 * Ansicht des Abenteuer-Passes: „heft“ (aufgeklapptes Heft, Standard seit dem
 * Pass-Rework 12.12.), „karte“ (Wanderkarte durch die Jahreszeiten), „tuch“
 * (Aufnähertuch zwischen zwei Stangen) oder „album“ (Fotoalbum).
 * Seit 6.12. ein Bereich der Design-Werkstatt (`DESIGNS.pass`), Schlüssel
 * unverändert, damit gewählte Ansichten bleiben. Der Umschalter auf der
 * Pass-Seite bleibt.
 */
export type PassAnsicht = DesignVon<'pass'>;
export const PASS_SCHLUESSEL = 'jh.pass.ansicht';

export function passAnsicht(): PassAnsicht {
	return design('pass');
}

export function passAnsichtSetzen(neu: PassAnsicht): void {
	designSetzen('pass', neu);
}

/** Nur für Tests. */
export function passAnsichtZuruecksetzen(): void {
	designsZuruecksetzen();
}
