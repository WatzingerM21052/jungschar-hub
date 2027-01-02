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
import { melden } from './pushMelden';
import { sichern } from './sicherung';
import { uebergabenPruefen } from './uebergabe';

/** Dieselben Zeiten stehen in wrangler.toml. Alles andere ist das Aufräumen. */
export const SICHERN_UM = '*/2 3-4 * * *';
export const MELDEN_UM = '*/5 * * * *';

/** Einstieg für Cloudflare: Anfragen beantwortet `app`, nachts wird aufgeräumt und danach gesichert. */
export default {
	fetch: app.fetch,
	async scheduled(ereignis: { cron: string } | null, env: Env): Promise<void> {
		if (ereignis?.cron === MELDEN_UM) {
			await melden(env);
			return;
		}
		if (ereignis?.cron === SICHERN_UM) {
			await sichern(env.DB, env.DATEIEN, env.PFEFFER);
			return;
		}
		await uebergabenPruefen(env.DB);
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
