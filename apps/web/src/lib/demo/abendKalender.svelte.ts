/**
 * Gleicht die Kalender-Termine der Elternabende mit Planung und Briefen ab
 * (Block F2). Aufgerufen nach jeder Änderung an einem Elternabend und beim
 * Verschicken oder Zurückziehen eines Briefs. Eigenes Modul, damit
 * `elternbriefeAktionen` und `elternabendAktionen` sich nicht gegenseitig
 * importieren.
 */
import { elternabendTermine } from '../elternbriefe/abendKalender';
import { postBekannt } from '../echt/post.svelte';
import type { Elternbrief } from '../elternbriefe/modell';
import { demo } from './zustand.svelte';

export function elternabendKalenderAbgleichen(briefe: readonly Elternbrief[]): void {
	// Ohne die Post sähe jeder Abend uneingeladen aus, und sein Termin ginge verloren.
	if (!postBekannt()) return;
	const neu = elternabendTermine(demo.elternabende, briefe, demo.kinder);
	const alt = demo.termine.filter((t) => t.elternabendId);
	if (JSON.stringify(alt) === JSON.stringify(neu)) return;
	demo.termine = [...demo.termine.filter((t) => !t.elternabendId), ...neu];
}
