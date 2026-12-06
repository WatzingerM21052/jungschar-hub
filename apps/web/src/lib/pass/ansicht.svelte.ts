import { design, designSetzen, designsZuruecksetzen } from '#lib/darstellung/designs.svelte.ts';

/**
 * Ansicht des Abenteuer-Passes (Entwurfsrunde 30.11.): „karte“ (Wanderkarte
 * durch die Jahreszeiten, Standard) oder „heft“ (Pass-Heft mit Stempeln).
 * Seit 6.12. ein Bereich der Design-Werkstatt (`DESIGNS.pass`), Schlüssel
 * unverändert, damit gewählte Ansichten bleiben. Der Umschalter auf der
 * Pass-Seite bleibt.
 */
export type PassAnsicht = 'karte' | 'heft';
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
