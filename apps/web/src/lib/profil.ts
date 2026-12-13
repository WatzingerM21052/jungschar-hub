import type { FamilienKind } from './demo/familie.svelte.ts';

/**
 * Daten der Profilseite (Design-Runde 13.12.): einmal in der Route berechnet,
 * die vier Formen (Design `profil`) zeigen nur an. Die Angaben bleiben echter
 * Text in einer `dl`, die Kinder echte Links zum Stammblatt.
 */
export type ProfilZeile = { titel: string; wert: string; liste?: readonly string[] };

export type ProfilDaten = {
	name: string;
	initialen: string;
	farbe: string;
	kontoart: string;
	zeilen: readonly ProfilZeile[];
	/** Familienname, nur wenn es eine Familie zu zeigen gibt. */
	familienName?: string;
	kinder: readonly FamilienKind[];
};

/** Ab so vielen Kindern zeigen die Formen erst eine Auswahl und „Alle zeigen“. */
export const PROFIL_KINDER_ZUERST = 6;
