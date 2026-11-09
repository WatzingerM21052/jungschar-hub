/**
 * Wer bin ich für Glocke und Gelesen-Stand (Rework P5)? `meineKennung()` ist
 * der Schlüssel für `demo.gelesenJe`, `meineKennungen()` sind alle
 * Kennungen, an die Meldungen für das Benutzerkonto gehen können (bei einer
 * GL zugleich Elternteil die Person und ihr Eltern-Konto). Beide stehen in
 * `zustand.svelte.ts`, weil dessen Aktionen sie brauchen und es nichts
 * zurück importiert; hier der sprechende Zugang dazu.
 */
export { meineKennung, meineKennungen } from './zustand.svelte';
