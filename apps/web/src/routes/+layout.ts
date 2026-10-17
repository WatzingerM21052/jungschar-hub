import { browser } from '$app/env';
import { resolve } from '$app/paths';
import { redirect } from '@sveltejs/kit';
import { istFrei } from '#lib/demo/freieSeiten.ts';
import { sitzung, sitzungWiederherstellen } from '#lib/demo/sitzung.svelte.ts';
import type { LayoutLoad } from './$types';

// Reine Client-App: alles wird vorab als statische Dateien gebaut (GitHub Pages).
export const prerender = true;
export const ssr = false;

// Testversion (Paket 1b): Ohne Anmeldung geht es zur Anmeldeseite.
export const load: LayoutLoad = ({ url, route }) => {
	if (!browser) return;
	// `url.pathname` muss gelesen werden, BEVOR wir bei bestehender Anmeldung
	// früh zurückkehren: SvelteKit merkt sich eine Abhängigkeit von `url` nur,
	// wenn sie tatsächlich gelesen wurde, und führt `load` sonst bei rein
	// clientseitiger Navigation (z. B. Browser-Zurück) nicht erneut aus. Ohne
	// das würde der Wächter nach „Abmelden” bei Browser-Zurück nicht greifen.
	void url.pathname;
	if (sitzung.angemeldet || sitzungWiederherstellen()) return;
	if (istFrei(route.id)) return;
	redirect(307, resolve('/anmelden'));
};
