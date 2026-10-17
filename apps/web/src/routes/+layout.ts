import { browser } from '$app/env';
import { resolve } from '$app/paths';
import { redirect } from '@sveltejs/kit';
import { sitzung, sitzungWiederherstellen } from '#lib/demo/sitzung.svelte.ts';
import type { LayoutLoad } from './$types';

// Reine Client-App: alles wird vorab als statische Dateien gebaut (GitHub Pages).
export const prerender = true;
export const ssr = false;

/** Ohne Anmeldung erreichbar. Hilfe & Kinderschutz muss immer offen sein. */
const frei = ['/anmelden', '/hilfe'];

// Testversion (Paket 1b): Ohne Anmeldung geht es zur Anmeldeseite.
export const load: LayoutLoad = ({ url }) => {
	if (!browser) return;
	if (sitzung.angemeldet || sitzungWiederherstellen()) return;
	const pfad = url.pathname.replace(/\/$/, '') || '/';
	if (frei.some((f) => pfad.endsWith(f))) return;
	redirect(307, resolve('/anmelden'));
};
