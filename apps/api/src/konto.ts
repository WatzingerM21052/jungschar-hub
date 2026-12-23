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
import type { App } from './index';
import {
	abdruck,
	alsBase64,
	ausBase64,
	gleicheBytes,
	pfefferAus,
	zufall,
	type Pfeffer
} from './krypto';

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
const PFEFFER_FASSUNG = 1;
const SALZ_BYTES = 16;
const SCHLUESSEL_BYTES = 32;

const TAG = 24 * 60 * 60_000;
/** Ohne Verwendung läuft eine Sitzung nach 14 Tagen ab, spätestens aber nach 90. */
export const RUHE_MS = 14 * TAG;
export const HOECHSTENS_MS = 90 * TAG;
const GESEHEN_MS = 60 * 60_000;
const COOKIE = 'sitzung';
const COOKIE_REGELN = {
	path: '/',
	secure: true,
	httpOnly: true,
	sameSite: 'Strict',
	prefix: 'host'
} as const;

export type Zugang = { id: string; email: string; raum: string };

/** Gleiche Schreibweise wie in der App (`lib/testraum/konto.ts`). `null`: keine E-Mail-Adresse. */
export function emailForm(e: unknown): string | null {
	if (typeof e !== 'string' || e.length > 254) return null;
	const email = e.normalize('NFKC').trim().toLowerCase();
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 ? email : null;
}

/** Wer ist eingeloggt? Abgelaufene Sitzungen gelten nicht. */
export async function zugangAus(c: Context<App>): Promise<Zugang | null> {
	const token = getCookie(c, COOKIE, 'host');
	if (!token) return null;
	const db = c.env.DB;
	const id = alsBase64(await abdruck(token));
	const jetzt = Date.now();
	const z = await db
		.prepare(
			`SELECT z.id, z.email, z.raum, s.gesehen FROM sitzungen s JOIN zugaenge z ON z.id = s.zugang
			WHERE s.abdruck = ?1 AND s.gesehen > ?2 AND s.erstellt > ?3`
		)
		.bind(id, jetzt - RUHE_MS, jetzt - HOECHSTENS_MS)
		.first<Zugang & { gesehen: number }>();
	if (!z) return null;
	// Höchstens einmal je Stunde schreiben: Die App fragt alle 45 Sekunden nach.
	if (z.gesehen < jetzt - GESEHEN_MS)
		await db.prepare('UPDATE sitzungen SET gesehen = ?2 WHERE abdruck = ?1').bind(id, jetzt).run();
	return { id: z.id, email: z.email, raum: z.raum };
}

async function sitzungBeginnen(c: Context<App>, zugang: string): Promise<void> {
	const token = alsBase64(zufall(32)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
	const jetzt = Date.now();
	await c.env.DB.batch([
		c.env.DB.prepare(
			'INSERT INTO sitzungen (abdruck, zugang, erstellt, gesehen) VALUES (?1, ?2, ?3, ?3)'
		).bind(alsBase64(await abdruck(token)), zugang, jetzt),
		// Bei der Gelegenheit aufräumen: Abgelaufenes bleibt nicht liegen.
		c.env.DB.prepare('DELETE FROM sitzungen WHERE gesehen <= ?1 OR erstellt <= ?2').bind(
			jetzt - RUHE_MS,
			jetzt - HOECHSTENS_MS
		),
		c.env.DB.prepare('DELETE FROM fehlversuche WHERE zuletzt < ?1').bind(jetzt - VERGESSEN_MS)
	]);
	setCookie(c, COOKIE, token, {
		...COOKIE_REGELN,
		maxAge: HOECHSTENS_MS / 1000
	});
}

const daten = async (c: Context<App>): Promise<Record<string, unknown>> => {
	const d: unknown = await c.req.json().catch(() => null);
	return d && typeof d === 'object' ? (d as Record<string, unknown>) : {};
};
const pruefwert = (pfeffer: Pfeffer, id: string, schluessel: Uint8Array) =>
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

type MitPfeffer = App & { Variables: { pfeffer: Pfeffer } };
const konto = new Hono<MitPfeffer>();

konto.use(
	'*',
	bodyLimit({
		maxSize: 2_000,
		onError: (c) => c.json({ fehler: 'ungültig' }, 413)
	})
);
konto.use('*', async (c, next) => {
	const pfeffer = await pfefferAus(c.env.PFEFFER);
	if (!pfeffer) return c.json({ fehler: 'nicht-eingerichtet' }, 503);
	c.set('pfeffer', pfeffer);
	return next();
});

konto.get('/', async (c) => {
	const z = await zugangAus(c as unknown as Context<App>);
	return z ? c.json({ email: z.email }) : c.json({ fehler: 'ausgeloggt' }, 401);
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

konto.post('/einloggen', async (c) => {
	const d = await daten(c as unknown as Context<App>);
	const email = emailForm(d.email);
	const schluessel = ausBase64(d.schluessel, SCHLUESSEL_BYTES);
	if (!email || !schluessel) return c.json({ fehler: 'ungültig' }, 400);

	const db: D1Database = c.env.DB;
	const pfeffer = c.get('pfeffer');
	const ort = anschluss(c.req.header('CF-Connecting-IP'));
	const [kKontoOrt, kOrt, kKonto] = (
		await Promise.all([
			pfeffer('bremse', `konto-anschluss\n${email}\n${ort}`),
			pfeffer('bremse', `anschluss\n${ort}`),
			pfeffer('bremse', `konto\n${email}`)
		])
	).map(alsBase64);
	const jetzt = Date.now();
	const gebremst = (ms: number) => {
		const sekunden = Math.ceil(ms / 1000);
		return c.json({ fehler: 'warten', sekunden }, 429, { 'Retry-After': String(sekunden) });
	};
	const schon = await wartezeit(db, [kKontoOrt, kOrt, kKonto], jetzt);
	if (schon) return gebremst(schon);
	// Danach zählt jeder Schritt für sich, damit gleichzeitige Anfragen nicht durchrutschen.
	for (const [k, regel] of [
		[kKontoOrt, KONTO_UND_ANSCHLUSS],
		[kOrt, ANSCHLUSS],
		[kKonto, KONTO]
	] as const) {
		const warten = await versuchen(db, k, regel, jetzt);
		if (warten) return gebremst(warten);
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
	await sitzungBeginnen(c as unknown as Context<App>, z.id);
	return c.json({ email });
});

konto.post('/ausloggen', async (c) => {
	const token = getCookie(c, COOKIE, 'host');
	const { ueberall } = await daten(c as unknown as Context<App>);
	if (token) {
		const id = alsBase64(await abdruck(token));
		await c.env.DB.prepare(
			ueberall === true
				? 'DELETE FROM sitzungen WHERE zugang = (SELECT zugang FROM sitzungen WHERE abdruck = ?1)'
				: 'DELETE FROM sitzungen WHERE abdruck = ?1'
		)
			.bind(id)
			.run();
	}
	deleteCookie(c, COOKIE, COOKIE_REGELN);
	return c.json({ ok: true });
});

/** Testkonto anlegen oder sein Passwort neu setzen. Den Test-Code prüft `index.ts`. */
export async function einrichten(c: Context<App>): Promise<Response> {
	const pfeffer = await pfefferAus(c.env.PFEFFER);
	if (!pfeffer) return c.json({ fehler: 'nicht-eingerichtet' }, 503);
	const d = await daten(c);
	const email = emailForm(d.email);
	const salz = ausBase64(d.salz, SALZ_BYTES);
	const schluessel = ausBase64(d.schluessel, SCHLUESSEL_BYTES);
	if (!email || !salz || !schluessel) return c.json({ fehler: 'ungültig' }, 400);
	const db = c.env.DB;
	const raum = c.get('raum');
	// Neue Kennung bei jedem Mal: Alte Sitzungen enden dadurch auf allen Geräten.
	const id = crypto.randomUUID();
	const wert = alsBase64(await pruefwert(pfeffer, id, schluessel));
	await db.batch([
		db
			.prepare('DELETE FROM sitzungen WHERE zugang IN (SELECT id FROM zugaenge WHERE raum = ?1)')
			.bind(raum),
		db.prepare('DELETE FROM zugaenge WHERE raum = ?1').bind(raum),
		db
			.prepare(
				`INSERT INTO zugaenge (id, email, raum, salz, verfahren, pruefwert, pfeffer, erstellt)
				VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`
			)
			.bind(
				id,
				email,
				raum,
				alsBase64(salz),
				JSON.stringify(VERFAHREN),
				wert,
				PFEFFER_FASSUNG,
				Date.now()
			)
	]);
	await sitzungBeginnen(c, id);
	return c.json({ email });
}

export default konto;
