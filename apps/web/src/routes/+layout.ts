import { browser } from '$app/env';
import { resolve } from '$app/paths';
import { redirect } from '@sveltejs/kit';
import { sitzung, sitzungWiederherstellen } from '#lib/demo/sitzung.svelte.ts';
import type { LayoutLoad } from './$types';

// Reine Client-App: alles wird vorab als statische Dateien gebaut (GitHub Pages).
export const prerender = true;
export const ssr = false;

/** Ohne Anmeldung erreichbar. Hilfe & Kinderschutz muss immer offen sein. */
const frei = [resolve('/anmelden'), resolve('/hilfe')].map((f) => f.replace(/\/$/, '') || '/');

// Testversion (Paket 1b): Ohne Anmeldung geht es zur Anmeldeseite.
export const load: LayoutLoad = ({ url }) => {
	if (!browser) return;
	// `url.pathname` muss gelesen werden, BEVOR wir bei bestehender Anmeldung
	// früh zurückkehren: SvelteKit merkt sich eine Abhängigkeit von `url` nur,
	// wenn sie tatsächlich gelesen wurde, und führt `load` sonst bei rein
	// clientseitiger Navigation (z. B. Browser-Zurück) nicht erneut aus. Ohne
	// das würde der Wächter nach „Abmelden“ bei Browser-Zurück nicht greifen.
	const pfad = url.pathname.replace(/\/$/, '') || '/';
	if (sitzung.angemeldet || sitzungWiederherstellen()) return;
	// Exakter Vergleich (nicht endsWith): sonst käme z. B. ein künftiges
	// /leitung/hilfe ungeschützt durch (F2, Review).
	if (frei.includes(pfad)) return;
	redirect(307, resolve('/anmelden'));
};
