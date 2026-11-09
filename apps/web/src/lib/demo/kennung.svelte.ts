/**
 * Wer bin ich für Glocke und Gelesen-Stand (Rework P5)? `meineKennung()` ist
 * der Schlüssel für `demo.gelesenJe` (steht in `zustand.svelte.ts`, ohne
 * Kreisimport). `meineKennungen()` sind alle Kennungen, an die Meldungen für
 * das Benutzerkonto gehen können: bei einer GL zugleich Elternteil die
 * Person und ihr Eltern-Konto.
 */
import { elternKontoVon } from '../verwaltung/doppelrolle';
import { demo, meineKennung } from './zustand.svelte';

export { meineKennung };

export function meineKennungen(): string[] {
	if (demo.hauptrolle !== 'leitung') return [meineKennung()];
	const elternKonto = elternKontoVon(demo.ichId, demo.konten)?.id;
	return elternKonto ? [demo.ichId, elternKonto] : [demo.ichId];
}
