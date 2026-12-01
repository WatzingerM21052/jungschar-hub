/**
 * Testbetrieb oder Echtbetrieb (Struktur-Audit 30.11., Nr. 11).
 *
 * Solange die App nur Testdaten zeigt (GitHub Pages, lokal, Tests), ist sie im
 * Testbetrieb. Ein Build für echte Nutzer setzt `VITE_ECHTBETRIEB=ja`; dann
 * fallen Entwicklerseiten wie die Bausteine-Seite `/muster` weg.
 */
export const echtbetrieb: boolean = import.meta.env.VITE_ECHTBETRIEB === 'ja';
