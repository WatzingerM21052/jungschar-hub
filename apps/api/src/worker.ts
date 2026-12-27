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

/** Einstieg für Cloudflare: Anfragen beantwortet `app`, einmal in der Nacht wird aufgeräumt. */
export default {
	fetch: app.fetch,
	async scheduled(_ereignis: unknown, env: Env): Promise<void> {
		await alteAnfragenLoeschen(env.DB);
		await alteDiensteLoeschen(env.DB);
		await alteFundeLoeschen(env.DB);
		await alteFundNamenLoeschen(env.DB);
		await alteAlbenLoeschen(env.DB);
		await alteRueckmeldungenLoeschen(env.DB);
		await altesProtokollLoeschen(env.DB);
	}
};
