import { browser } from '$app/env';
import { resolve } from '$app/paths';
import { redirect } from '@sveltejs/kit';
import { UMWEG, hatUmweg } from '#lib/echt/wege.ts';
import { istFrei, nurMitKonto } from '#lib/demo/freieSeiten.ts';
import { sitzung, sitzungWiederherstellen } from '#lib/demo/sitzung.svelte.ts';
import { server, serverStarten, sitzungAbgelaufen } from '#lib/testraum/abgleich.svelte.ts';
import { geraet } from '#lib/testraum/art.ts';
import type { LayoutLoad } from './$types';

// Reine Client-App: alles wird vorab als statische Dateien gebaut (Cloudflare, Entscheidung 0006).
export const prerender = true;
export const ssr = false;

// Testversion (Paket 1b): Ohne Login geht es zur Login-Seite.
export const load: LayoutLoad = ({ url, route }) => {
	if (!browser) return;
	// `url.pathname` muss gelesen werden, BEVOR wir bei bestehender Anmeldung
	// früh zurückkehren: SvelteKit merkt sich eine Abhängigkeit von `url` nur,
	// wenn sie tatsächlich gelesen wurde, und führt `load` sonst bei rein
	// clientseitiger Navigation (z. B. Browser-Zurück) nicht erneut aus. Ohne
	// das würde der Wächter nach „Ausloggen” bei Browser-Zurück nicht greifen.
	void url.pathname;
	const { id } = route;
	// Testraum am Server (Entscheidung 0005): erst die gespeicherten Daten, dann die erste Seite.
	const waechter = () => {
		// Echtes Konto: keine Testperson wiederherstellen, die Login-Seite braucht es nicht (0014).
		if (geraet.echt) {
			sitzungWiederherstellen();
			if (hatUmweg(id)) redirect(307, resolve(UMWEG[id]));
			// Einloggen nur, wenn die Sitzung abgelaufen ist. Danach geht es zur Startseite.
			const einloggen = id === '/einloggen' || id === '/anmelden';
			if (einloggen && server.status !== 'abgelaufen') redirect(307, resolve('/'));
			return;
		}
		// Sitzung abgelaufen: nie mit den Startdaten weiterarbeiten, als wären es die eigenen (0007).
		if (sitzungAbgelaufen() && !istFrei(id)) redirect(307, resolve('/einloggen'));
		if (sitzung.angemeldet || sitzungWiederherstellen() || istFrei(id)) return;
		if (nurMitKonto(id, server.konto)) return;
		redirect(307, resolve('/einloggen'));
	};
	return serverStarten()?.then(waechter) ?? waechter();
};
