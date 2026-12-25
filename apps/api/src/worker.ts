import app, { type Env } from './index';
import { alteAnfragenLoeschen } from './aufraeumen';

/** Einstieg für Cloudflare: Anfragen beantwortet `app`, einmal in der Nacht wird aufgeräumt. */
export default {
	fetch: app.fetch,
	async scheduled(_ereignis: unknown, env: Env): Promise<void> {
		await alteAnfragenLoeschen(env.DB);
	}
};
