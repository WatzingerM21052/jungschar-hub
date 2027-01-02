import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { App, Env } from './index';
import {
	andereBeenden,
	hierAbdruck,
	HOECHSTENS_MS,
	mitPfeffer,
	nachPasswort,
	passkeyGross,
	RUHE_MS,
	starkBestaetigt,
	zugangAus,
	type MitPfeffer
} from './konto';
import {
	abdruck,
	entschluesseln,
	gleicheBytes,
	verschluesseln,
	zufall,
	type Pfeffer
} from './krypto';
import { alsUrl } from './passkeys';

/*
 * Einloggen mit Google oder GitHub (Entscheidung 0041). Der Anbieter ersetzt nur
 * das Passwort: Ein zweiter Faktor bleibt nötig, Leitungsrechte gibt es ohne ihn
 * nicht. Ein Konto entsteht hier nie, verknüpft wird nur im eingeloggten Konto.
 */
export const ANBIETER = ['google', 'github'] as const;
export type Anbieter = (typeof ANBIETER)[number];

const COOKIE = 'anbieter';
export const ABLAUF_MS = 10 * 60_000;
/** `Lax`: Der Rückweg kommt von einer fremden Seite, strenge Cookies schickt der Browser da nicht mit. */
const COOKIE_REGELN = {
	path: '/',
	secure: true,
	httpOnly: true,
	sameSite: 'Lax',
	prefix: 'host'
} as const;

/** Was wir uns bis zum Rückweg merken, verschlüsselt im Cookie statt in der Datenbank. */
type Ablauf = {
	anbieter: Anbieter;
	/** Nur beim Verknüpfen: Konto und Sitzung, die es bestätigt haben. */
	fuer?: { zugang: string; sitzung: string };
	zustand: string;
	nonce: string;
	pruefer: string;
	rueckweg: string;
	bis: number;
};

const zugangsdaten = (env: Env, a: Anbieter): { id: string; geheimnis: string } | null => {
	const [id, geheimnis] =
		a === 'google' ? [env.GOOGLE_ID, env.GOOGLE_GEHEIMNIS] : [env.GITHUB_ID, env.GITHUB_GEHEIMNIS];
	return id && geheimnis ? { id, geheimnis: geheimnis.trim() } : null;
};

const text = new TextEncoder();
const neu = () => alsUrl(zufall(32));

async function beginnen(
	c: Context<MitPfeffer>,
	a: Anbieter,
	fuer?: Ablauf['fuer']
): Promise<Response> {
	const z = zugangsdaten(c.env, a);
	if (!z) return c.json({ fehler: 'nicht-eingerichtet' }, 503);
	const ablauf: Ablauf = {
		anbieter: a,
		fuer,
		zustand: neu(),
		nonce: neu(),
		pruefer: neu(),
		// `Origin` ist in `index.ts` schon geprüft. Beide Schritte brauchen genau dieselbe Adresse.
		rueckweg: `${c.req.header('Origin')}/api/anbieter/${a}/zurueck`,
		bis: Date.now() + ABLAUF_MS
	};
	setCookie(
		c,
		COOKIE,
		await verschluesseln(
			c.get('pfeffer'),
			'anbieter',
			COOKIE,
			new Uint8Array(text.encode(JSON.stringify(ablauf)))
		),
		{ ...COOKIE_REGELN, maxAge: ABLAUF_MS / 1000 }
	);
	const adresse = new URL(
		a === 'google'
			? 'https://accounts.google.com/o/oauth2/v2/auth'
			: 'https://github.com/login/oauth/authorize'
	);
	adresse.search = new URLSearchParams({
		client_id: z.id,
		redirect_uri: ablauf.rueckweg,
		state: ablauf.zustand,
		code_challenge: alsUrl(await abdruck(ablauf.pruefer)),
		code_challenge_method: 'S256',
		// An gemeinsamen Geräten sonst leicht das falsche Konto.
		prompt: 'select_account',
		...(a === 'google'
			? { response_type: 'code', scope: 'openid', nonce: ablauf.nonce }
			: { allow_signup: 'false' })
	}).toString();
	return c.json({ adresse: adresse.href });
}

async function ablaufLesen(pfeffer: Pfeffer, wert: string | undefined): Promise<Ablauf | null> {
	if (!wert) return null;
	try {
		const klar = await entschluesseln(pfeffer, 'anbieter', COOKIE, wert);
		const a = JSON.parse(new TextDecoder().decode(klar)) as Ablauf;
		return a.bis > Date.now() ? a : null;
	} catch {
		return null;
	}
}

async function holen(adresse: string, init: RequestInit): Promise<Record<string, unknown> | null> {
	try {
		const r = await fetch(adresse, { ...init, signal: AbortSignal.timeout(10_000) });
		const d: unknown = r.ok ? await r.json() : null;
		return d && typeof d === 'object' ? (d as Record<string, unknown>) : null;
	} catch {
		return null;
	}
}

/** Der Ausweis kommt direkt von Google über TLS, darum reicht es, den Inhalt zu prüfen. */
function googleKennung(ausweis: unknown, id: string, nonce: string): string | null {
	try {
		const mitte = String(ausweis).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
		const d = JSON.parse(
			new TextDecoder().decode(Uint8Array.from(atob(mitte), (z) => z.charCodeAt(0)))
		) as Record<string, unknown>;
		const gilt =
			['https://accounts.google.com', 'accounts.google.com'].includes(d.iss as string) &&
			d.aud === id &&
			Number(d.exp) * 1000 > Date.now() &&
			d.nonce === nonce;
		return gilt && typeof d.sub === 'string' && /^.{1,255}$/.test(d.sub) ? d.sub : null;
	} catch {
		return null;
	}
}

/** Löst den Code ein. Der Zugriffsschlüssel wird danach nicht mehr gebraucht und nirgends gespeichert. */
async function kennungHolen(env: Env, ablauf: Ablauf, code: string): Promise<string | null> {
	const z = zugangsdaten(env, ablauf.anbieter);
	if (!z) return null;
	const google = ablauf.anbieter === 'google';
	// GitHub meldet Fehler mit Status 200: Dann fehlt der Schlüssel in der Antwort.
	const d = await holen(
		google ? 'https://oauth2.googleapis.com/token' : 'https://github.com/login/oauth/access_token',
		{
			method: 'POST',
			headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
			body: new URLSearchParams({
				client_id: z.id,
				client_secret: z.geheimnis,
				code,
				redirect_uri: ablauf.rueckweg,
				code_verifier: ablauf.pruefer,
				grant_type: 'authorization_code'
			}).toString()
		}
	);
	if (google) return googleKennung(d?.id_token, z.id, ablauf.nonce);
	if (typeof d?.access_token !== 'string') return null;
	const ich = await holen('https://api.github.com/user', {
		headers: {
			Accept: 'application/vnd.github+json',
			Authorization: `Bearer ${d.access_token}`,
			'User-Agent': 'Jungschar-Hub'
		}
	});
	// Die Nummer bleibt immer gleich, den Namen kann man dort ändern und jemand anderer übernehmen.
	return Number.isSafeInteger(ich?.id) && Number(ich!.id) > 0 ? String(ich!.id) : null;
}

/** Gilt die Sitzung noch, die das Verknüpfen bestätigt hat? Ihr Cookie kommt am Rückweg nicht mit. */
const SITZUNG_GILT =
	'EXISTS (SELECT 1 FROM sitzungen WHERE abdruck = ?5 AND zugang = ?3 AND gesehen > ?6 AND erstellt > ?7)';

async function verknuepfen(
	db: Env['DB'],
	a: Anbieter,
	kennung: string,
	fuer: NonNullable<Ablauf['fuer']>
): Promise<'ok' | 'vergeben' | 'abgelaufen'> {
	const jetzt = Date.now();
	const werte = [
		a,
		kennung,
		fuer.zugang,
		jetzt,
		fuer.sitzung,
		jetzt - RUHE_MS,
		jetzt - HOECHSTENS_MS
	] as const;
	const r = await db
		.prepare(
			`INSERT INTO anbieter_konten (anbieter, kennung, zugang, erstellt)
			SELECT ?1, ?2, ?3, ?4 WHERE ${SITZUNG_GILT} ON CONFLICT DO NOTHING RETURNING zugang`
		)
		.bind(...werte)
		.first();
	if (r) return 'ok';
	const da = await db
		.prepare('SELECT zugang FROM anbieter_konten WHERE anbieter = ?1 AND kennung = ?2')
		.bind(a, kennung)
		.first<{ zugang: string }>();
	if (da?.zugang === fuer.zugang) return 'ok';
	return da ? 'vergeben' : 'abgelaufen';
}

const anbieter = new Hono<MitPfeffer>();
anbieter.use('*', passkeyGross);
anbieter.use('*', mitPfeffer);

const welcher = (c: Context<MitPfeffer>): Anbieter | null =>
	ANBIETER.find((a) => a === c.req.param('anbieter')) ?? null;
const ungueltig = (c: Context) => c.json({ fehler: 'ungültig' }, 400);

type Verknuepft = { anbieter: Anbieter; erstellt: number; verwendet: number | null };
const verknuepftVon = async (db: Env['DB'], zugang: string): Promise<Verknuepft[]> =>
	(
		await db
			.prepare(
				'SELECT anbieter, erstellt, verwendet FROM anbieter_konten WHERE zugang = ?1 ORDER BY anbieter DESC'
			)
			.bind(zugang)
			.all<Verknuepft>()
	).results;

/** Was eingerichtet ist und, eingeloggt, was mit dem eigenen Konto verknüpft ist. */
anbieter.get('/', async (c) => {
	const z = await zugangAus(c as unknown as Context<App>);
	return c.json({
		moeglich: ANBIETER.filter((a) => zugangsdaten(c.env, a)),
		verknuepft: z ? await verknuepftVon(c.env.DB, z.id) : []
	});
});

anbieter.post('/:anbieter/einloggen', async (c) => {
	const a = welcher(c);
	return a ? beginnen(c, a) : ungueltig(c);
});

anbieter.post('/:anbieter/verknuepfen', async (c) => {
	const a = welcher(c);
	if (!a) return ungueltig(c);
	const r = await starkBestaetigt(c, 'anbieter-verknuepfen');
	if (r instanceof Response) return r;
	// Das Testkonto teilen sich mehrere.
	if (r.z.testkonto) return c.json({ fehler: 'kein-zutritt' }, 403);
	if ((await verknuepftVon(c.env.DB, r.z.id)).some((v) => v.anbieter === a))
		return c.json({ fehler: 'schon-verknuepft' }, 409);
	return beginnen(c, a, { zugang: r.z.id, sitzung: await hierAbdruck(c) });
});

/** Beendet wie beim Löschen eines Passkeys auch alle anderen Sitzungen. */
anbieter.post('/:anbieter/loesen', async (c) => {
	const a = welcher(c);
	if (!a) return ungueltig(c);
	const r = await starkBestaetigt(c, 'anbieter-loesen');
	if (r instanceof Response) return r;
	await c.env.DB.batch([
		c.env.DB.prepare('DELETE FROM anbieter_konten WHERE zugang = ?1 AND anbieter = ?2').bind(
			r.z.id,
			a
		),
		...(await andereBeenden(c, r.z.id))
	]);
	return c.json({ verknuepft: await verknuepftVon(c.env.DB, r.z.id) });
});

/** Hierher schickt der Anbieter den Browser zurück. Die App bekommt nur eines unserer festen Wörter. */
anbieter.get('/:anbieter/zurueck', async (c) => {
	const ablauf = await ablaufLesen(c.get('pfeffer'), getCookie(c, COOKIE, 'host'));
	deleteCookie(c, COOKIE, COOKIE_REGELN);
	const zur = (ergebnis: string, seite = ablauf?.fuer ? '/konto' : '/einloggen') =>
		c.redirect(`${seite}?anbieter=${welcher(c) ?? 'google'}&ergebnis=${ergebnis}`);
	const zustand = c.req.query('state') ?? '';
	if (
		!ablauf ||
		ablauf.anbieter !== welcher(c) ||
		!gleicheBytes(text.encode(zustand), text.encode(ablauf.zustand))
	)
		return zur('abgelaufen');
	const code = c.req.query('code');
	if (!code || code.length > 2_000)
		return zur(c.req.query('error') === 'access_denied' ? 'abgebrochen' : 'fehler');
	const kennung = await kennungHolen(c.env, ablauf, code);
	if (!kennung) return zur('fehler');
	const db = c.env.DB;
	if (ablauf.fuer) return zur(await verknuepfen(db, ablauf.anbieter, kennung, ablauf.fuer));
	const z = await db
		.prepare(
			'UPDATE anbieter_konten SET verwendet = ?3 WHERE anbieter = ?1 AND kennung = ?2 RETURNING zugang'
		)
		.bind(ablauf.anbieter, kennung, Date.now())
		.first<{ zugang: string }>();
	return zur(z ? await nachPasswort(c, z.zugang) : 'unbekannt');
});

export default anbieter;
