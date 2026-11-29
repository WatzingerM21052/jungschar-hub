import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

/** Alter Pfad (Spez. §1.3); seit 30.11. öffnet der Leitungsraum den Info-Dialog. */
export function load(): never {
	redirect(307, resolve('/leitung') + '?info');
}
