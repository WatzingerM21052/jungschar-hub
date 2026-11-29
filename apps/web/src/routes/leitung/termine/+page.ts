import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

/** Alter Pfad (Spez. §1.3); seit 30.11. entstehen Termine im Kalender. */
export function load(): never {
	redirect(307, resolve('/kalender'));
}
