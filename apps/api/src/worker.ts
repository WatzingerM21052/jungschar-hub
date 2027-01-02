import app, { type Env } from './index';
import {
	alteAlbenLoeschen,
	alteAnfragenLoeschen,
	alteDiensteLoeschen,
	alteFundeLoeschen,
	alteFundNamenLoeschen,
	alteRueckmeldungenLoeschen,
	altesProtokollLoeschen
} from './aufraeumen';
import { alteAnhaengeLoeschen } from './anhaenge';
import { alteBilderLoeschen } from './bilder';
import { alteFahrtenLoeschen } from './fahrten';
import { alteFotosLoeschen } from './fotos';
import { alteUmfragenLoeschen } from './umfragen';
import { papierkorbLeeren } from './papierkorb';

/** Einstieg für Cloudflare: Anfragen beantwortet `app`, einmal in der Nacht wird aufgeräumt. */
export default {
	fetch: app.fetch,
	async scheduled(_ereignis: unknown, env: Env): Promise<void> {
		await papierkorbLeeren(env.DB);
		await alteAnfragenLoeschen(env.DB);
		await alteDiensteLoeschen(env.DB);
		await alteFahrtenLoeschen(env.DB);
		await alteUmfragenLoeschen(env.DB);
		await alteFundeLoeschen(env.DB);
		await alteFundNamenLoeschen(env.DB);
		await alteFotosLoeschen(env.DB, env.DATEIEN);
		await alteAlbenLoeschen(env.DB);
		await alteRueckmeldungenLoeschen(env.DB);
		await altesProtokollLoeschen(env.DB);
		await alteAnhaengeLoeschen(env.DB, env.DATEIEN);
		// Zuletzt: Erst danach steht fest, was niemand mehr verwendet.
		await alteBilderLoeschen(env.DB, env.DATEIEN);
	}
};
