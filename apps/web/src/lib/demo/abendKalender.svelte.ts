/**
 * Gleicht die Kalender-Termine der Elternabende mit Planung und Briefen ab
 * (Block F2). Aufgerufen nach jeder Änderung an einem Elternabend und beim
 * Verschicken oder Zurückziehen eines Briefs. Eigenes Modul, damit
 * `elternbriefeAktionen` und `elternabendAktionen` sich nicht gegenseitig
 * importieren.
 */
import { elternabendTermine } from '../elternbriefe/abendKalender';
import type { Elternbrief } from '../elternbriefe/modell';
import { demo } from './zustand.svelte';

export function elternabendKalenderAbgleichen(briefe: readonly Elternbrief[]): void {
	const neu = elternabendTermine(demo.elternabende, briefe, demo.kinder);
	const alt = demo.termine.filter((t) => t.elternabendId);
	if (JSON.stringify(alt) === JSON.stringify(neu)) return;
	demo.termine = [...demo.termine.filter((t) => !t.elternabendId), ...neu];
}
