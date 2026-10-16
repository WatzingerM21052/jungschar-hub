import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

/** Alter Pfad aus der Zeit vor dem Leitungsraum (Spez. §1.3): leitet weiter. */
export function load(): never {
	redirect(307, resolve('/leitung/gruppe') + '#abzeichen');
}
