import { error } from '@sveltejs/kit';
import { echtbetrieb } from '#lib/betrieb.ts';

/** Bausteine-Seite nur im Testbetrieb (Struktur-Audit 30.11., Nr. 11). */
export function load(): void {
	if (echtbetrieb) error(404, 'Diese Seite gibt es nicht.');
}
