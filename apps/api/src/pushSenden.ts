import type { D1Database } from '@cloudflare/workers-types';
import { alsBase64 } from './krypto';
import { ADRESSE } from './mail';

/*
 * Ein Gerät wecken (Entscheidung 0055). Die Nachricht ist leer: Google, Apple und
 * Mozilla erfahren nur, dass es etwas gibt. Den Text holt die App selbst bei uns.
 */
const AUSWEIS_MS = 12 * 60 * 60_000;
/** Danach wirft der Push-Dienst die Nachricht weg, wenn das Gerät aus ist. */
const TTL_SEKUNDEN = 12 * 60 * 60;

/** Nur echte Push-Dienste: Der Server ruft diese Adresse auf, und sie kommt vom Gerät. */
const DIENSTE = [
	/^fcm\.googleapis\.com$/,
	/^jmt17\.google\.com$/,
	/^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/,
	/^([a-z0-9-]+\.)*push\.apple\.com$/,
	/^([a-z0-9-]+\.)*notify\.windows\.com$/
];
export function pushAdresse(x: unknown): string | null {
	if (typeof x !== 'string' || x.length > 1000) return null;
	try {
		const u = new URL(x);
		const ok = u.protocol === 'https:' && !u.port && !u.username && !u.password;
		return ok && DIENSTE.some((d) => d.test(u.hostname)) ? u.href : null;
	} catch {
		return null;
	}
}

const url64 = (b: Uint8Array) =>
	alsBase64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const aus64 = (s: string) =>
	Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (z) => z.charCodeAt(0));
const text = new TextEncoder();

export type PushSchluessel = { oeffentlich: string; geheim: string };
export function pushSchluessel(env: {
	PUSH_SCHLUESSEL?: string;
	PUSH_GEHEIMNIS?: string;
}): PushSchluessel | null {
	const [oeffentlich, geheim] = [env.PUSH_SCHLUESSEL?.trim(), env.PUSH_GEHEIMNIS?.trim()];
	return oeffentlich && geheim ? { oeffentlich, geheim } : null;
}

/** Ausweis nach RFC 8292, je Push-Dienst einer, aufgehoben bis kurz vor dem Ablauf. */
export async function ausweis(
	db: D1Database,
	s: PushSchluessel,
	ziel: string,
	jetzt: number
): Promise<string> {
	const da = await db
		.prepare('SELECT wert FROM push_ausweis WHERE ziel = ?1 AND bis > ?2')
		.bind(ziel, jetzt + 60 * 60_000)
		.first<string>('wert');
	if (da?.endsWith(`k=${s.oeffentlich}`)) return da;
	// Der öffentliche Teil ist 0x04, dann x und y mit je 32 Bytes.
	const p = aus64(s.oeffentlich);
	const key = await crypto.subtle.importKey(
		'jwk',
		{
			...{ kty: 'EC', crv: 'P-256', d: s.geheim },
			...{ x: url64(p.slice(1, 33)), y: url64(p.slice(33, 65)) }
		},
		{ name: 'ECDSA', namedCurve: 'P-256' },
		false,
		['sign']
	);
	const teil = (x: object) => url64(text.encode(JSON.stringify(x)));
	const bis = jetzt + AUSWEIS_MS;
	const inhalt = `${teil({ typ: 'JWT', alg: 'ES256' })}.${teil({
		...{ aud: ziel, exp: Math.floor(bis / 1000) },
		sub: ADRESSE
	})}`;
	const zeichen = await crypto.subtle.sign(
		{ name: 'ECDSA', hash: 'SHA-256' },
		key,
		text.encode(inhalt)
	);
	const wert = `vapid t=${inhalt}.${url64(new Uint8Array(zeichen))}, k=${s.oeffentlich}`;
	await db
		.prepare('INSERT OR REPLACE INTO push_ausweis (ziel, wert, bis) VALUES (?1, ?2, ?3)')
		.bind(ziel, wert, bis)
		.run();
	return wert;
}

/** `weg`: Dieses Gerät gibt es nicht mehr. */
export async function wecken(adresse: string, auth: string): Promise<'ok' | 'weg' | 'fehler'> {
	try {
		const r = await fetch(adresse, {
			method: 'POST',
			redirect: 'manual',
			headers: { Authorization: auth, TTL: String(TTL_SEKUNDEN), Urgency: 'high' },
			signal: AbortSignal.timeout(8_000)
		});
		await r.body?.cancel();
		if (r.ok) return 'ok';
		if (r.status === 404 || r.status === 410) return 'weg';
		console.error('push', new URL(adresse).hostname, r.status);
	} catch {
		console.error('push', new URL(adresse).hostname, 'keine Antwort');
	}
	return 'fehler';
}
