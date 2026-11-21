/**
 * Töne der Status-Chips im Minis-Bereich (`MinisStatus`, Rework P9f2b Task 13):
 * ein gemeinsamer Typ, damit TypeScript die Töne in Verlauf, „Demnächst“ und
 * „Bitte erledigen“ prüft. Farbe und Icon je Ton stehen in `MinisStatus.svelte`.
 */
export type StatusTon = 'wartet' | 'gesucht' | 'fehlt' | 'gut' | 'alle' | 'abgesagt';
