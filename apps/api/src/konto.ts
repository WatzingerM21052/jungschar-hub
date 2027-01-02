import type { D1Database } from '@cloudflare/workers-types';
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import {
	ANSCHLUSS,
	anschluss,
	KONTO,
	KONTO_UND_ANSCHLUSS,
	VERGESSEN_MS,
	versuchen,
	wartezeit
} from './bremse';
import {
	appCodePruefen,
	CODE_REGEL,
	codeForm,
	faktorStand,
	neueNotfallcodes,
	NOTFALL_REGEL,
	notfallcodeVerbrauchen,
	vorbereiten
} from './faktor';
import { geraetAus } from './geraet';
import type { App } from './index';
import { BETRIEB, entzogenVon, istLeitung, rollenVon } from './rollen';
import {
	anlegen,
	anlegenBeginnen,
	bestaetigenBeginnen,
	einloggenBeginnen,
	nameForm,
	passkeyPruefen,
	passkeysVon
} from './passkeys';
import {
	abdruck,
	alsBase64,
	ausBase64,
	gleicheBytes,
	pfefferAus,
	zufall,
	type Pfeffer
} from './krypto';
import { mailAn } from './mail';

/*
 * Einloggen (Entscheidung 0007). Das Passwort verlässt das Gerät nie: Dort
 * rechnet Argon2id daraus einen Schlüssel. Der Server speichert davon nur einen
 * HMAC mit einem Geheimnis, das nicht in der Datenbank steht.
 */

/** Einstellungen für neue Passwörter. Bestehende Zugänge behalten ihre. */
export const VERFAHREN = {
	art: 'argon2id',
	speicherKiB: 65_536,
	runden: 3,
	parallel: 1
} as const;
export const PFEFFER_FASSUNG = 1;
export const SALZ_BYTES = 16;
export const SCHLUESSEL_BYTES = 32;

const TAG = 24 * 60 * 60_000;
/** Ohne Verwendung läuft eine Sitzung nach 14 Tagen ab, spätestens aber nach 90. */
export const RUHE_MS = 14 * TAG;
export const HOECHSTENS_MS = 90 * TAG;
const GESEHEN_MS = 60 * 60_000;
const COOKIE = 'sitzung';
/** Zwischen Passwort und Code: eigenes Cookie, das nirgends als Sitzung gilt. */
const COOKIE_HALB = 'halb';
export const HALB_MS = 10 * 60_000;
const COOKIE_REGELN = {
	path: '/',
	secure: true,
	httpOnly: true,
	sameSite: 'Strict',
	prefix: 'host'
} as const;

export type Zugang = {
	id: string;
	email: string;
	name: string;
	raum: string;
	/** Nur das Testkonto darf in den Testraum (Entscheidung 0010). */
	testkonto: boolean;
	/** Mit Code oder Passkey eingeloggt. Nur dann gelten Leitungsrechte. */
	stark: boolean;
};

/** Gleiche Schreibweise wie in der App (`lib/testraum/konto.ts`). `null`: keine E-Mail-Adresse. */
export function emailForm(e: unknown): string | null {
	if (typeof e !== 'string' || e.length > 254) return null;
	const email = e.normalize('NFKC').trim().toLowerCase();
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 ? email : null;
}

/** Wer ist eingeloggt? Abgelaufene Sitzungen gelten nicht. */
export async function zugangAus(c: Context<App>): Promise<Zugang | null> {
	const ansicht = c.get('ansicht');
	if (ansicht) return ansicht;
	const token = getCookie(c, COOKIE, 'host');
	if (!token) return null;
	const db = c.env.DB;
	const id = alsBase64(await abdruck(token));
	const jetzt = Date.now();
	const z = await db
		.prepare(
			`SELECT z.id, z.email, z.name, z.raum, z.testkonto, s.stark, s.gesehen FROM sitzungen s JOIN zugaenge z ON z.id = s.zugang
			WHERE s.abdruck = ?1 AND s.gesehen > ?2 AND s.erstellt > ?3`
		)
		.bind(id, jetzt - RUHE_MS, jetzt - HOECHSTENS_MS)
		.first<{
			id: string;
			email: string;
			name: string;
			raum: string;
			testkonto: number;
			stark: number;
			gesehen: number;
		}>();
	if (!z) return null;
	// Höchstens einmal je Stunde schreiben: Die App fragt alle 45 Sekunden nach.
	if (z.gesehen < jetzt - GESEHEN_MS)
		await db.prepare('UPDATE sitzungen SET gesehen = ?2 WHERE abdruck = ?1').bind(id, jetzt).run();
	const { id: zugang, email, name, raum } = z;
	return { id: zugang, email, name, raum, testkonto: !!z.testkonto, stark: !!z.stark };
}

const neuerToken = () =>
	alsBase64(zufall(32)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function sitzungBeginnen(
	c: Context<App>,
	zugang: string,
	stark: boolean
): Promise<void> {
	const token = neuerToken();
	const jetzt = Date.now();
	await c.env.DB.batch([
		c.env.DB.prepare(
			'INSERT INTO sitzungen (abdruck, zugang, erstellt, gesehen, stark, geraet) VALUES (?1, ?2, ?3, ?3, ?4, ?5)'
		).bind(
			alsBase64(await abdruck(token)),
			zugang,
			jetzt,
			stark ? 1 : 0,
			geraetAus(c.req.header('User-Agent'))
		),
		// Bei der Gelegenheit aufräumen: Abgelaufenes bleibt nicht liegen.
		c.env.DB.prepare('DELETE FROM sitzungen WHERE gesehen <= ?1 OR erstellt <= ?2').bind(
			jetzt - RUHE_MS,
			jetzt - HOECHSTENS_MS
		),
		c.env.DB.prepare('DELETE FROM halbe_anmeldungen WHERE erstellt <= ?1').bind(jetzt - HALB_MS),
		c.env.DB.prepare('DELETE FROM fehlversuche WHERE zuletzt < ?1').bind(jetzt - VERGESSEN_MS)
	]);
	setCookie(c, COOKIE, token, {
		...COOKIE_REGELN,
		maxAge: HOECHSTENS_MS / 1000
	});
}

/** Was die App nach dem Einloggen wissen muss. */
const wer = async (db: D1Database, zugang: string) => {
	const z = await db
		.prepare('SELECT email, testkonto FROM zugaenge WHERE id = ?1')
		.bind(zugang)
		.first<{ email: string; testkonto: number }>();
	return { email: z?.email, testkonto: !!z?.testkonto };
};

export const daten = async (c: Context<App>): Promise<Record<string, unknown>> => {
	const d: unknown = await c.req.json().catch(() => null);
	return d && typeof d === 'object' ? (d as Record<string, unknown>) : {};
};
export const pruefwert = (pfeffer: Pfeffer, id: string, schluessel: Uint8Array) =>
	pfeffer('passwort', `${id}\n${alsBase64(schluessel)}`);

/** Grobe Bremse je Anschluss: hält eine Flut ab, bevor sie die Datenbank erreicht. */
export const bremse: MiddlewareHandler<App> = async (c, next) => {
	if (c.req.method === 'POST' && c.env.BREMSE) {
		const key = anschluss(c.req.header('CF-Connecting-IP'));
		if (!(await c.env.BREMSE.limit({ key })).success)
			return c.json({ fehler: 'warten', sekunden: 60 }, 429, {
				'Retry-After': '60'
			});
	}
	return next();
};

export type MitPfeffer = App & { Variables: { pfeffer: Pfeffer } };
const konto = new Hono<MitPfeffer>();

const zuGross = (c: Context) => c.json({ fehler: 'ungültig' }, 413);
export const klein = bodyLimit({ maxSize: 2_000, onError: zuGross });
/** Die Antwort eines Geräts enthält Schlüssel und Nachweise, Windows Hello braucht am meisten. */
export const passkeyGross = bodyLimit({ maxSize: 16_000, onError: zuGross });
const MIT_PASSKEY = /^\/api\/konto\/(passkeys|faktor|passwort|email)(\/|$)/;
konto.use('*', (c, next) => (MIT_PASSKEY.test(c.req.path) ? passkeyGross : klein)(c, next));
export const mitPfeffer: MiddlewareHandler<MitPfeffer> = async (c, next) => {
	const pfeffer = await pfefferAus(c.env.PFEFFER);
	if (!pfeffer) return c.json({ fehler: 'nicht-eingerichtet' }, 503);
	c.set('pfeffer', pfeffer);
	return next();
};
konto.use('*', mitPfeffer);

konto.get('/', async (c) => {
	const z = await zugangAus(c as unknown as Context<App>);
	if (!z) return c.json({ fehler: 'ausgeloggt' }, 401);
	const db = c.env.DB;
	const [faktor, passkeys, rollen, entzogen, anfragen, kinder, bestaetigt] = await Promise.all([
		faktorStand(db, z.id),
		passkeysVon(db, z.id),
		db
			.prepare(
				`SELECT r.art, r.gruppe, coalesce(g.name, '') AS gruppenname FROM rollen r
				LEFT JOIN gruppen g ON g.id = r.gruppe WHERE r.zugang = ?1 ORDER BY r.art, g.name`
			)
			.bind(z.id)
			.all<{ art: string; gruppe: string; gruppenname: string }>(),
		entzogenVon(db, z.id),
		db
			.prepare(
				`SELECT a.id, a.art, a.vorname, g.name AS gruppenname FROM anfragen a JOIN gruppen g ON g.id = a.gruppe
				WHERE a.zugang = ?1 ORDER BY g.name, a.vorname, a.id`
			)
			.bind(z.id)
			.all<{ id: string; art: string; vorname: string; gruppenname: string }>(),
		db
			.prepare(
				`SELECT k.id, k.vorname, kk.art FROM kind_konten kk JOIN kinder k ON k.id = kk.kind
				WHERE kk.zugang = ?1 AND k.weg_am IS NULL ORDER BY k.vorname, k.id`
			)
			.bind(z.id)
			.all<{ id: string; vorname: string; art: string }>(),
		db
			.prepare('SELECT email_bestaetigt FROM zugaenge WHERE id = ?1')
			.bind(z.id)
			.first<number>('email_bestaetigt')
	]);
	const { id, email, name, raum, testkonto, stark } = z;
	return c.json({
		id,
		email,
		name,
		testkonto,
		testbereich: raum !== BETRIEB,
		stark,
		faktor,
		passkeys: passkeys.length,
		rollen: rollen.results,
		entzogen,
		anfragen: anfragen.results,
		kinder: kinder.results,
		mail: !z.testkonto && mailAn(c.env),
		emailBestaetigt: !!bestaetigt
	});
});

/**
 * Salz zum Rechnen. Zu einer unbekannten E-Mail gibt es ein erfundenes, das
 * immer gleich bleibt: So verrät die Antwort nicht, wer ein Konto hat.
 */
konto.post('/salz', async (c) => {
	const email = emailForm((await daten(c as unknown as Context<App>)).email);
	if (!email) return c.json({ fehler: 'ungültig' }, 400);
	const [z, erfunden] = await Promise.all([
		c.env.DB.prepare('SELECT salz, verfahren FROM zugaenge WHERE email = ?1')
			.bind(email)
			.first<{ salz: string; verfahren: string }>(),
		c.get('pfeffer')('salz', email)
	]);
	return c.json({
		salz: z?.salz ?? alsBase64(erfunden.slice(0, SALZ_BYTES)),
		verfahren: z ? JSON.parse(z.verfahren) : VERFAHREN
	});
});

const gebremst = (c: Context, ms: number) => {
	const sekunden = Math.ceil(ms / 1000);
	return c.json({ fehler: 'warten', sekunden }, 429, { 'Retry-After': String(sekunden) });
};

/** Unter diesen Schlüsseln zählt die Bremse. Sie verraten weder E-Mail noch Anschluss. */
export async function bremsSchluessel(c: Context<MitPfeffer>, email: string) {
	const pfeffer = c.get('pfeffer');
	const ort = anschluss(c.req.header('CF-Connecting-IP'));
	const [kontoOrt, nurOrt, konto] = (
		await Promise.all([
			pfeffer('bremse', `konto-anschluss\n${email}\n${ort}`),
			pfeffer('bremse', `anschluss\n${ort}`),
			pfeffer('bremse', `konto\n${email}`)
		])
	).map(alsBase64);
	return { kontoOrt, nurOrt, konto };
}

/** Prüft das Passwort hinter der Bremse. Ergebnis: Kennung des Zugangs oder die fertige Absage. */
async function passwortPruefen(
	c: Context<MitPfeffer>,
	email: string,
	schluessel: Uint8Array
): Promise<string | Response> {
	const db: D1Database = c.env.DB;
	const pfeffer = c.get('pfeffer');
	const { kontoOrt: kKontoOrt, nurOrt: kOrt, konto: kKonto } = await bremsSchluessel(c, email);
	const jetzt = Date.now();
	const schon = await wartezeit(db, [kKontoOrt, kOrt, kKonto], jetzt);
	if (schon) return gebremst(c, schon);
	// Danach zählt jeder Schritt für sich, damit gleichzeitige Anfragen nicht durchrutschen.
	for (const [k, regel] of [
		[kKontoOrt, KONTO_UND_ANSCHLUSS],
		[kOrt, ANSCHLUSS],
		[kKonto, KONTO]
	] as const) {
		const warten = await versuchen(db, k, regel, jetzt);
		if (warten) return gebremst(c, warten);
	}

	const z = await db
		.prepare('SELECT id, pruefwert FROM zugaenge WHERE email = ?1')
		.bind(email)
		.first<{ id: string; pruefwert: string }>();
	// Auch ohne Konto wird gerechnet und verglichen: gleiche Dauer, gleiche Antwort.
	const ist = await pruefwert(pfeffer, z?.id ?? 'niemand', schluessel);
	const soll = (z && ausBase64(z.pruefwert, 32)) || new Uint8Array(32);
	const stimmt = gleicheBytes(ist, soll);
	if (!z || !stimmt) return c.json({ fehler: 'falsch' }, 401);

	await db.batch([
		db.prepare('DELETE FROM fehlversuche WHERE schluessel IN (?1, ?2)').bind(kKontoOrt, kKonto),
		db
			.prepare('UPDATE fehlversuche SET anzahl = max(0, anzahl - 1) WHERE schluessel = ?1')
			.bind(kOrt)
	]);
	return z.id;
}

/**
 * Prüft den zweiten Faktor. Die Zählung gilt für das Konto von überall und
 * beginnt nur nach einem richtigen Code neu, nie durch das richtige Passwort.
 */
async function codePruefen(
	c: Context<MitPfeffer>,
	zugang: string,
	eingabe: unknown,
	aktiv = true
): Promise<Response | null> {
	const e = codeForm(eingabe);
	if (!e || (!aktiv && e.art === 'notfall')) return c.json({ fehler: 'code-falsch' }, 401);
	const db = c.env.DB;
	const pfeffer = c.get('pfeffer');
	const k = alsBase64(await pfeffer('bremse', `code-${e.art}\n${zugang}`));
	const jetzt = Date.now();
	const warten =
		(await wartezeit(db, [k], jetzt)) ||
		(await versuchen(db, k, e.art === 'app' ? CODE_REGEL : NOTFALL_REGEL, jetzt));
	if (warten) return gebremst(c, warten);
	const ergebnis =
		e.art === 'app'
			? await appCodePruefen(db, pfeffer, zugang, e.code, aktiv)
			: await notfallcodeVerbrauchen(db, pfeffer, zugang, e.code);
	if (ergebnis !== 'ok') return c.json({ fehler: ergebnis }, 401);
	await db.prepare('DELETE FROM fehlversuche WHERE schluessel = ?1').bind(k).run();
	return null;
}

/**
 * Das Passwort stimmt, oder Google oder GitHub kennt die Person: Mit zweitem
 * Faktor fehlt jetzt noch der Code, sonst beginnt eine Sitzung ohne Leitungsrechte.
 */
export async function nachPasswort(c: Context<MitPfeffer>, id: string): Promise<'code' | 'ok'> {
	if (!(await faktorStand(c.env.DB, id)).aktiv) {
		await sitzungBeginnen(c as unknown as Context<App>, id, false);
		return 'ok';
	}
	const token = neuerToken();
	await c.env.DB.prepare(
		'INSERT INTO halbe_anmeldungen (abdruck, zugang, erstellt) VALUES (?1, ?2, ?3)'
	)
		.bind(alsBase64(await abdruck(token)), id, Date.now())
		.run();
	setCookie(c, COOKIE_HALB, token, { ...COOKIE_REGELN, maxAge: HALB_MS / 1000 });
	return 'code';
}

konto.post('/einloggen', async (c) => {
	const d = await daten(c as unknown as Context<App>);
	const email = emailForm(d.email);
	const schluessel = ausBase64(d.schluessel, SCHLUESSEL_BYTES);
	if (!email || !schluessel) return c.json({ fehler: 'ungültig' }, 400);
	const id = await passwortPruefen(c, email, schluessel);
	if (typeof id !== 'string') return id;
	return c.json(
		(await nachPasswort(c, id)) === 'code' ? { weiter: 'code' } : await wer(c.env.DB, id)
	);
});

/** Zweiter Schritt beim Einloggen. Erst hier entsteht die Sitzung. */
konto.post('/einloggen/code', async (c) => {
	const db = c.env.DB;
	const token = getCookie(c, COOKIE_HALB, 'host');
	const halb = token ? alsBase64(await abdruck(token)) : '';
	const z = await db
		.prepare(
			`SELECT z.id FROM halbe_anmeldungen h JOIN zugaenge z ON z.id = h.zugang
			WHERE h.abdruck = ?1 AND h.erstellt > ?2`
		)
		.bind(halb, Date.now() - HALB_MS)
		.first<{ id: string }>();
	if (!z) return c.json({ fehler: 'abgelaufen' }, 401);
	const absage = await codePruefen(c, z.id, (await daten(c as unknown as Context<App>)).code);
	if (absage) return absage;
	// Zwischendurch überall ausgeloggt? Dann gilt auch dieser Schritt nicht mehr.
	const noch = await db
		.prepare('DELETE FROM halbe_anmeldungen WHERE abdruck = ?1 RETURNING zugang')
		.bind(halb)
		.first();
	deleteCookie(c, COOKIE_HALB, COOKIE_REGELN);
	if (!noch) return c.json({ fehler: 'abgelaufen' }, 401);
	await sitzungBeginnen(c as unknown as Context<App>, z.id, true);
	return c.json(await wer(db, z.id));
});

/** Alles, was eine eigene Bestätigung braucht. Welche gilt, sagt immer der Endpunkt, nie das Gerät. */
const AKTIONEN = [
	'passwort',
	'passkey-anlegen',
	'passkey-loeschen',
	'faktor-einrichten',
	'faktor-notfallcodes',
	'faktor-ausschalten',
	'konto-loeschen',
	'passwort-link',
	'email',
	'admin-rolle',
	'rollen-setzen',
	'rechte-setzen',
	'ursprung',
	'uebergabe',
	'anbieter-verknuepfen',
	'anbieter-loesen'
] as const;
export type Aktion = (typeof AKTIONEN)[number];

konto.post('/passkeys/bestaetigen', async (c) => {
	const z = await zugangAus(c as unknown as Context<App>);
	if (!z) return c.json({ fehler: 'ausgeloggt' }, 401);
	const { aktion } = await daten(c as unknown as Context<App>);
	if (!AKTIONEN.includes(aktion as Aktion)) return c.json({ fehler: 'ungültig' }, 400);
	const optionen = await bestaetigenBeginnen(
		c.env.DB,
		c.get('pfeffer'),
		herkunft(c),
		z.id,
		aktion as Aktion
	);
	return optionen ? c.json({ optionen }) : c.json({ fehler: 'passkey-falsch' }, 409);
});

type Bestaetigt = { z: Zugang; d: Record<string, unknown>; mitPasskey: boolean };
/**
 * Eingeloggt und eben noch einmal bestätigt: mit dem Passwort oder mit einem
 * Passkey. Eine offene Sitzung allein reicht nie.
 */
async function bestaetigt(c: Context<MitPfeffer>, aktion: Aktion): Promise<Bestaetigt | Response> {
	const d = await daten(c as unknown as Context<App>);
	const z = await zugangAus(c as unknown as Context<App>);
	if (!z) return c.json({ fehler: 'ausgeloggt' }, 401);
	if (d.antwort !== undefined) {
		const zweck = `bestaetigen:${aktion}:${z.id}` as const;
		const db = c.env.DB;
		const p = await passkeyPruefen(db, c.get('pfeffer'), herkunft(c), d.antwort, zweck);
		if (p?.id !== z.id) return c.json({ fehler: 'passkey-falsch' }, 401);
		// Wie beim Einloggen mit Passkey: Das Gerät hat die Person eben geprüft.
		await db
			.prepare('UPDATE sitzungen SET stark = 1 WHERE abdruck = ?1')
			.bind(await hierAbdruck(c))
			.run();
		return { z: { ...z, stark: true }, d, mitPasskey: true };
	}
	const schluessel = ausBase64(d.schluessel, SCHLUESSEL_BYTES);
	if (!schluessel) return c.json({ fehler: 'ungültig' }, 400);
	const id = await passwortPruefen(c, z.email, schluessel);
	return typeof id === 'string' ? { z, d, mitPasskey: false } : id;
}

/**
 * Wer nur das Passwort einer Leitungsperson kennt, darf sich damit keinen eigenen
 * Passkey oder Code einrichten: Gibt es schon einen Passkey, braucht es ihn.
 */
async function nurSchwach(db: D1Database, z: Zugang): Promise<boolean> {
	if (z.stark || !istLeitung(await rollenVon(db, z.id))) return false;
	return (await passkeysVon(db, z.id)).length > 0;
}
const passkeyNoetig = (c: Context) => c.json({ fehler: 'passkey-noetig' }, 403);

konto.post('/faktor/beginnen', async (c) => {
	const r = await bestaetigt(c, 'faktor-einrichten');
	if (r instanceof Response) return r;
	const { z } = r;
	if (await nurSchwach(c.env.DB, z)) return passkeyNoetig(c);
	const geheimnis = await vorbereiten(c.env.DB, c.get('pfeffer'), z.id);
	return geheimnis ? c.json({ geheimnis }) : c.json({ fehler: 'schon-aktiv' }, 409);
});

/** Erst ein richtiger Code schaltet ein: So sperrt sich niemand mit einer falsch eingerichteten App aus. */
konto.post('/faktor/einschalten', async (c) => {
	const z = await zugangAus(c as unknown as Context<App>);
	if (!z) return c.json({ fehler: 'ausgeloggt' }, 401);
	if (await nurSchwach(c.env.DB, z)) return passkeyNoetig(c);
	const { code } = await daten(c as unknown as Context<App>);
	const absage = await codePruefen(c, z.id, code, false);
	if (absage) return absage;
	const db = c.env.DB;
	const { codes, schritte } = await neueNotfallcodes(c.get('pfeffer'), db, z.id);
	const hier = alsBase64(await abdruck(getCookie(c, COOKIE, 'host')!));
	await db.batch([
		db
			.prepare('UPDATE zweite_faktoren SET aktiv_seit = ?2 WHERE zugang = ?1')
			.bind(z.id, Date.now()),
		...schritte,
		db.prepare('UPDATE sitzungen SET stark = 1 WHERE abdruck = ?1').bind(hier),
		// Andere Geräte haben den zweiten Faktor nie gezeigt.
		db.prepare('DELETE FROM sitzungen WHERE zugang = ?1 AND abdruck <> ?2').bind(z.id, hier)
	]);
	return c.json({ notfallcodes: codes });
});

konto.post('/faktor/notfallcodes', async (c) => {
	const r = await bestaetigt(c, 'faktor-notfallcodes');
	if (r instanceof Response) return r;
	const { z } = r;
	if (!(await faktorStand(c.env.DB, z.id)).aktiv) return c.json({ fehler: 'code-falsch' }, 401);
	const absage = !r.mitPasskey && (await codePruefen(c, z.id, r.d.code));
	if (absage) return absage;
	const { codes, schritte } = await neueNotfallcodes(c.get('pfeffer'), c.env.DB, z.id);
	await c.env.DB.batch(schritte);
	return c.json({ notfallcodes: codes });
});

/** Ohne Code-App und ohne Passkey schützt nur noch das Passwort: Leitungsrechte gelten dann nicht mehr. */
const schwaechen = (db: D1Database, id: string) =>
	db
		.prepare(
			`UPDATE sitzungen SET stark = 0 WHERE zugang = ?1
				AND NOT EXISTS (SELECT 1 FROM zweite_faktoren WHERE zugang = ?1 AND aktiv_seit IS NOT NULL)
				AND NOT EXISTS (SELECT 1 FROM passkeys WHERE zugang = ?1)`
		)
		.bind(id);

konto.post('/faktor/ausschalten', async (c) => {
	const r = await bestaetigt(c, 'faktor-ausschalten');
	if (r instanceof Response) return r;
	const { z } = r;
	if (!(await faktorStand(c.env.DB, z.id)).aktiv) return c.json({ fehler: 'code-falsch' }, 401);
	const absage = !r.mitPasskey && (await codePruefen(c, z.id, r.d.code));
	if (absage) return absage;
	await c.env.DB.batch([
		...['zweite_faktoren', 'notfallcodes', 'halbe_anmeldungen'].map((t) =>
			c.env.DB.prepare(`DELETE FROM ${t} WHERE zugang = ?1`).bind(z.id)
		),
		schwaechen(c.env.DB, z.id)
	]);
	return c.json({ ok: true });
});

/** Passkey, oder Passwort und (wenn eingeschaltet) Code: für alles, was neue Wege ins Konto öffnet. */
export async function starkBestaetigt(
	c: Context<MitPfeffer>,
	aktion: Aktion
): Promise<Bestaetigt | Response> {
	const r = await bestaetigt(c, aktion);
	if (r instanceof Response || r.mitPasskey) return r;
	if (await nurSchwach(c.env.DB, r.z)) return passkeyNoetig(c);
	const aktiv = (await faktorStand(c.env.DB, r.z.id)).aktiv;
	return (aktiv && (await codePruefen(c, r.z.id, r.d.code))) || r;
}

/**
 * Neues Passwort. Danach gilt nur noch diese Sitzung: Vielleicht kannte jemand
 * das alte. Mit einem Passkey geht es auch, wenn man es vergessen hat (0012).
 */
konto.post('/passwort', async (c) => {
	const r = await starkBestaetigt(c, 'passwort');
	return r instanceof Response ? r : neuSetzen(c, r.z.id, r.d);
});

/**
 * Neue E-Mail, vorerst nur fürs Testkonto: Eine Adresse, die niemand bestätigt
 * hat, darf an einem echten Konto nicht stehen (Entscheidung 0014).
 */
konto.post('/email', async (c) => {
	const r = await starkBestaetigt(c, 'email');
	if (r instanceof Response) return r;
	if (!r.z.testkonto) return c.json({ fehler: 'kein-zutritt' }, 403);
	const email = emailForm(r.d.neueEmail);
	if (!email) return c.json({ fehler: 'ungültig' }, 400);
	const db = c.env.DB;
	const vergeben = () =>
		db.prepare('SELECT 1 FROM zugaenge WHERE email = ?1 AND id <> ?2').bind(email, r.z.id).first();
	if (await vergeben()) return c.json({ fehler: 'email-vergeben' }, 409);
	try {
		await db.batch([
			db
				.prepare('UPDATE zugaenge SET email = ?2 WHERE id = ?1 AND testkonto = 1')
				.bind(r.z.id, email),
			// Andere Geräte kennen nur die alte Adresse und könnten nichts mehr bestätigen.
			...(await andereBeenden(c, r.z.id))
		]);
	} catch (fehler) {
		if (await vergeben()) return c.json({ fehler: 'email-vergeben' }, 409);
		throw fehler;
	}
	return c.json({ email });
});

/** Speichert das neue Passwort und beendet alles andere. Wer das darf, ist hier schon geprüft. */
async function neuSetzen(
	c: Context<MitPfeffer>,
	zugang: string,
	d: Record<string, unknown>
): Promise<Response> {
	const salz = ausBase64(d.neuSalz, SALZ_BYTES);
	const neu = ausBase64(d.neuSchluessel, SCHLUESSEL_BYTES);
	if (!salz || !neu) return c.json({ fehler: 'ungültig' }, 400);
	const db = c.env.DB;
	const wert = alsBase64(await pruefwert(c.get('pfeffer'), zugang, neu));
	await db.batch([
		db
			.prepare(
				'UPDATE zugaenge SET salz = ?2, verfahren = ?3, pruefwert = ?4, pfeffer = ?5 WHERE id = ?1'
			)
			.bind(zugang, alsBase64(salz), JSON.stringify(VERFAHREN), wert, PFEFFER_FASSUNG),
		db.prepare('DELETE FROM passwort_links WHERE zugang = ?1').bind(zugang),
		...(await andereBeenden(c, zugang))
	]);
	return c.json({ ok: true });
}

export const hierAbdruck = async (c: Context<MitPfeffer>) =>
	alsBase64(await abdruck(getCookie(c, COOKIE, 'host')!));
/** Alles außer dieser Sitzung, auch angefangene Anmeldungen. */
export const andereBeenden = async (c: Context<MitPfeffer>, zugang: string) => [
	c.env.DB.prepare('DELETE FROM halbe_anmeldungen WHERE zugang = ?1').bind(zugang),
	c.env.DB.prepare('DELETE FROM sitzungen WHERE zugang = ?1 AND abdruck <> ?2').bind(
		zugang,
		await hierAbdruck(c)
	)
];
const sitzungenVon = async (c: Context<MitPfeffer>, zugang: string) => {
	const jetzt = Date.now();
	const r = await c.env.DB.prepare(
		`SELECT abdruck AS id, geraet, erstellt, gesehen, abdruck = ?2 AS hier FROM sitzungen
		WHERE zugang = ?1 AND gesehen > ?3 AND erstellt > ?4 ORDER BY hier DESC, gesehen DESC LIMIT 100`
	)
		.bind(zugang, await hierAbdruck(c), jetzt - RUHE_MS, jetzt - HOECHSTENS_MS)
		.all<{ id: string; geraet: string; erstellt: number; gesehen: number; hier: number }>();
	return r.results.map((s) => ({ ...s, hier: !!s.hier }));
};

/** `id` ist nur der Abdruck: Damit kann sich niemand einloggen. */
konto.get('/sitzungen', async (c) => {
	const z = await zugangAus(c as unknown as Context<App>);
	if (!z) return c.json({ fehler: 'ausgeloggt' }, 401);
	return c.json({ sitzungen: await sitzungenVon(c, z.id) });
});

/** Ein anderes Gerät ausloggen, ohne `id` alle anderen. Nimmt nur Zugang weg, darum ohne Passwort. */
konto.post('/sitzungen/beenden', async (c) => {
	const z = await zugangAus(c as unknown as Context<App>);
	if (!z) return c.json({ fehler: 'ausgeloggt' }, 401);
	const { id } = await daten(c as unknown as Context<App>);
	await c.env.DB.batch(
		id === undefined
			? await andereBeenden(c, z.id)
			: [
					c.env.DB.prepare(
						'DELETE FROM sitzungen WHERE abdruck = ?1 AND zugang = ?2 AND abdruck <> ?3'
					).bind(String(id), z.id, await hierAbdruck(c))
				]
	);
	return c.json({ sitzungen: await sitzungenVon(c, z.id) });
});

/** Die eigene Adresse, von `index.ts` schon geprüft. Passkeys gelten nur für sie. */
const herkunft = (c: Context<MitPfeffer>) => c.req.header('Origin')!;

konto.get('/passkeys', async (c) => {
	const z = await zugangAus(c as unknown as Context<App>);
	if (!z) return c.json({ fehler: 'ausgeloggt' }, 401);
	return c.json({ passkeys: await passkeysVon(c.env.DB, z.id) });
});

konto.post('/passkeys/beginnen', async (c) => {
	const r = await starkBestaetigt(c, 'passkey-anlegen');
	if (r instanceof Response) return r;
	const optionen = await anlegenBeginnen(c.env.DB, c.get('pfeffer'), herkunft(c), r.z);
	return optionen ? c.json({ optionen }) : c.json({ fehler: 'zu-viele' }, 409);
});

/** Die Aufgabe ist an das Konto gebunden, das sich eben bestätigt hat. */
konto.post('/passkeys/anlegen', async (c) => {
	const z = await zugangAus(c as unknown as Context<App>);
	if (!z) return c.json({ fehler: 'ausgeloggt' }, 401);
	if (await nurSchwach(c.env.DB, z)) return passkeyNoetig(c);
	const d = await daten(c as unknown as Context<App>);
	const name = nameForm(d.name);
	if (!(await anlegen(c.env.DB, c.get('pfeffer'), herkunft(c), z.id, d.antwort, name)))
		return c.json({ fehler: 'passkey-falsch' }, 401);
	// Das Gerät hat die Person eben geprüft: Diese Sitzung zählt ab jetzt als stark.
	await c.env.DB.prepare('UPDATE sitzungen SET stark = 1 WHERE abdruck = ?1')
		.bind(alsBase64(await abdruck(getCookie(c, COOKIE, 'host')!)))
		.run();
	return c.json({ passkeys: await passkeysVon(c.env.DB, z.id) });
});

/** Beendet auch alle anderen Sitzungen: Meist geht es um ein verlorenes Gerät. */
konto.post('/passkeys/loeschen', async (c) => {
	const r = await starkBestaetigt(c, 'passkey-loeschen');
	if (r instanceof Response) return r;
	const db = c.env.DB;
	const hier = alsBase64(await abdruck(getCookie(c, COOKIE, 'host')!));
	await db.batch([
		db.prepare('DELETE FROM passkeys WHERE id = ?1 AND zugang = ?2').bind(String(r.d.id), r.z.id),
		db.prepare('DELETE FROM halbe_anmeldungen WHERE zugang = ?1').bind(r.z.id),
		db.prepare('DELETE FROM sitzungen WHERE zugang = ?1 AND abdruck <> ?2').bind(r.z.id, hier),
		schwaechen(db, r.z.id)
	]);
	return c.json({ passkeys: await passkeysVon(db, r.z.id) });
});

konto.post('/passkeys/einloggen/beginnen', async (c) =>
	c.json({ optionen: await einloggenBeginnen(c.get('pfeffer'), herkunft(c)) })
);

/** Ein Passkey ersetzt Passwort und Code: Das Gerät hat die Person selbst geprüft. */
konto.post('/passkeys/einloggen', async (c) => {
	const { antwort } = await daten(c as unknown as Context<App>);
	const z = await passkeyPruefen(c.env.DB, c.get('pfeffer'), herkunft(c), antwort);
	if (!z) return c.json({ fehler: 'passkey-falsch' }, 401);
	await sitzungBeginnen(c as unknown as Context<App>, z.id, true);
	return c.json(await wer(c.env.DB, z.id));
});

konto.post('/ausloggen', async (c) => {
	const token = getCookie(c, COOKIE, 'host');
	const { ueberall } = await daten(c as unknown as Context<App>);
	if (token) {
		const id = alsBase64(await abdruck(token));
		const db = c.env.DB;
		const meins = '(SELECT zugang FROM sitzungen WHERE abdruck = ?1)';
		await (ueberall === true
			? db.batch([
					db.prepare(`DELETE FROM halbe_anmeldungen WHERE zugang = ${meins}`).bind(id),
					db.prepare(`DELETE FROM sitzungen WHERE zugang = ${meins}`).bind(id)
				])
			: db.prepare('DELETE FROM sitzungen WHERE abdruck = ?1').bind(id).run());
	}
	deleteCookie(c, COOKIE, COOKIE_REGELN);
	return c.json({ ok: true });
});

export default konto;
