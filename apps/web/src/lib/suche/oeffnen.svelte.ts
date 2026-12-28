import { goto } from '$app/navigation';
import { resolve } from '$app/paths';

/*
 * Viele Seiten lesen ihr Ziel nur beim Aufbau aus der Adresse
 * (`/kalender?termin=…`, `/neuigkeiten#…`). Führt ein Treffer auf die Seite, die
 * schon offen ist, baut das Root-Layout sie darum neu auf.
 */
let nr = $state(0);
export const seitenAufbau = (): number => nr;

export async function trefferOeffnen(pfad: string): Promise<void> {
	const ziel = resolve(pfad as '/');
	const schonDa = ziel.split(/[?#]/)[0] === location.pathname;
	await goto(ziel);
	if (schonDa) nr += 1;
}
