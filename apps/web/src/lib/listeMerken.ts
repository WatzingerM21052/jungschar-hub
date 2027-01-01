import { tick } from 'svelte';
import { afterNavigate, beforeNavigate } from '$app/navigation';

/*
 * Merken, wo man in einer Liste war (24.12.): Suche, Filter und Stelle sind
 * wieder da, wenn man aus einem Eintrag zurückkommt, egal ob mit „Zurück“ am
 * Handy oder mit dem Link oben auf der Seite. `snapshot` von SvelteKit genügt
 * nicht, es kennt nur den Weg über den Verlauf. Wer die Liste neu öffnet,
 * fängt frisch an. Gilt nur, solange die App offen ist.
 */
const stellen = new Map<string, { stand: unknown; hoehe: number }>();

export const kommtZurueck = (art: string, von: string | undefined, liste: string): boolean =>
	art === 'popstate' || !!von?.startsWith(`${liste}/`);

/** Beim Aufbau der Listenseite aufrufen. `eintraege`: wo die Einträge liegen, sonst unter der Liste. */
export function listeMerken<T>(
	lesen: () => T,
	setzen: (stand: T) => void,
	eintraege?: string
): void {
	beforeNavigate(({ from, to, willUnload }) => {
		if (willUnload || !from || !to || from.url.pathname === to.url.pathname) return;
		stellen.set(from.url.pathname, { stand: lesen(), hoehe: window.scrollY });
	});
	afterNavigate(async ({ from, to, type }) => {
		const pfad = to?.url.pathname;
		if (!pfad || from?.url.pathname === pfad) return;
		const alt = stellen.get(pfad);
		stellen.delete(pfad);
		if (!alt || !kommtZurueck(type, from?.url.pathname, eintraege ?? pfad)) return;
		setzen(alt.stand as T);
		await tick();
		// Geänderte Filter springen auf die erste Seite, darum ein zweites Mal.
		setzen(alt.stand as T);
		await tick();
		window.scrollTo({ top: alt.hoehe, behavior: 'instant' });
	});
}
