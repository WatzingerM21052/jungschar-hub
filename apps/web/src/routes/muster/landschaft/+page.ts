import { error } from '@sveltejs/kit';
import { echtbetrieb } from '#lib/betrieb.ts';

/** Vergleich der Startseiten-Landschaften (6.12.), nur im Testbetrieb. */
export function load(): void {
	if (echtbetrieb) error(404, 'Diese Seite gibt es nicht.');
}
