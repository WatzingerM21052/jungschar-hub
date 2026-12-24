import type { D1Database } from '@cloudflare/workers-types';
import type { Regel } from './bremse';
import { alsBase64, ausBase64, zufall, type Pfeffer } from './krypto';

/*
 * Zweiter Faktor (Entscheidung 0008): Code-App nach RFC 6238 (SHA-1, 6 Stellen,
 * 30 Sekunden, das können alle Apps) und Notfallcodes. Das Geheimnis der App
 * muss lesbar bleiben, darum ist es verschlüsselt und nicht nur ein Prüfwert.
 */
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const GEHEIMNIS_BYTES = 20;
const IV_BYTES = 12;
const SCHRITT_MS = 30_000;
const NOTFALLCODES = 10;
const NOTFALL_ZEICHEN = 12;
const FASSUNG = 1;

/** Sechs Stellen sind schnell durchprobiert: Hier zählt jedes Konto für sich, egal von wo. */
export const CODE_REGEL: Regel = { frei: 5, ersteMs: 30_000, hoechstensMs: 15 * 60_000 };
/** Eigene Zählung: Wer die Code-App bremst, versperrt nicht den Weg über den Notfallcode. */
export const NOTFALL_REGEL: Regel = { frei: 20, ersteMs: 1_000, hoechstensMs: 60_000 };

export function base32(b: Uint8Array): string {
	let bits = 0;
	let wert = 0;
	let aus = '';
	for (const x of b) {
		wert = (wert << 8) | x;
		bits += 8;
		while (bits >= 5) {
			aus += ALPHABET[(wert >>> (bits - 5)) & 31];
			bits -= 5;
		}
		wert &= (1 << bits) - 1;
	}
	return bits ? aus + ALPHABET[(wert << (5 - bits)) & 31] : aus;
}

export async function totp(geheimnis: Uint8Array<ArrayBuffer>, schritt: number): Promise<string> {
	const k = await crypto.subtle.importKey(
		'raw',
		geheimnis,
		{ name: 'HMAC', hash: 'SHA-1' },
		false,
		['sign']
	);
	const zaehler = new DataView(new ArrayBuffer(8));
	zaehler.setBigUint64(0, BigInt(schritt));
	const h = new DataView(await crypto.subtle.sign('HMAC', k, zaehler.buffer));
	const zahl = h.getUint32(h.getUint8(19) & 15) & 0x7fffffff;
	return String(zahl % 1_000_000).padStart(6, '0');
}
export const schrittVon = (ms: number): number => Math.floor(ms / SCHRITT_MS);

const aesKey = async (pfeffer: Pfeffer, zugang: string) =>
	crypto.subtle.importKey(
		'raw',
		new Uint8Array(await pfeffer('faktor', zugang)),
		'AES-GCM',
		false,
		['encrypt', 'decrypt']
	);
const gebunden = (iv: Uint8Array<ArrayBuffer>, zugang: string) => ({
	name: 'AES-GCM',
	iv,
	additionalData: new TextEncoder().encode(zugang)
});
async function verschluesseln(pfeffer: Pfeffer, zugang: string, klar: Uint8Array<ArrayBuffer>) {
	const iv = zufall(IV_BYTES);
	const zu = await crypto.subtle.encrypt(gebunden(iv, zugang), await aesKey(pfeffer, zugang), klar);
	return `${alsBase64(iv)}.${alsBase64(new Uint8Array(zu))}`;
}
async function entschluesseln(pfeffer: Pfeffer, zugang: string, wert: string) {
	const [a, b] = wert.split('.');
	const iv = ausBase64(a, IV_BYTES);
	const zu = ausBase64(b, GEHEIMNIS_BYTES + 16);
	if (!iv || !zu) throw new Error('Geheimnis unlesbar');
	return new Uint8Array(
		await crypto.subtle.decrypt(gebunden(iv, zugang), await aesKey(pfeffer, zugang), zu)
	);
}

/** Neues Geheimnis hinterlegen; gilt erst nach `aktivieren`. `null`: Es gibt schon einen Faktor. */
export async function vorbereiten(
	db: D1Database,
	pfeffer: Pfeffer,
	zugang: string
): Promise<string | null> {
	const geheimnis = zufall(GEHEIMNIS_BYTES);
	const r = await db
		.prepare(
			`INSERT INTO zweite_faktoren (zugang, geheimnis, pfeffer, erstellt) VALUES (?1, ?2, ?3, ?4)
			ON CONFLICT (zugang) DO UPDATE SET
				geheimnis = ?2, pfeffer = ?3, erstellt = ?4, letzter_schritt = 0
			WHERE aktiv_seit IS NULL RETURNING zugang`
		)
		.bind(zugang, await verschluesseln(pfeffer, zugang, geheimnis), FASSUNG, Date.now())
		.first();
	return r ? base32(geheimnis) : null;
}

export async function faktorStand(
	db: D1Database,
	zugang: string
): Promise<{ aktiv: boolean; notfallcodes: number }> {
	const r = await db
		.prepare(
			`SELECT EXISTS (SELECT 1 FROM zweite_faktoren WHERE zugang = ?1 AND aktiv_seit IS NOT NULL) AS aktiv,
			(SELECT count(*) FROM notfallcodes WHERE zugang = ?1) AS notfallcodes`
		)
		.bind(zugang)
		.first<{ aktiv: number; notfallcodes: number }>();
	return { aktiv: !!r?.aktiv, notfallcodes: r?.notfallcodes ?? 0 };
}

export type CodeErgebnis = 'ok' | 'code-falsch' | 'code-verbraucht';

/** Code aus der App. Jeder gilt nur einmal, auch wenn zwei Anfragen gleichzeitig kommen. */
export async function appCodePruefen(
	db: D1Database,
	pfeffer: Pfeffer,
	zugang: string,
	code: string,
	aktiv: boolean
): Promise<CodeErgebnis> {
	const f = await db
		.prepare('SELECT geheimnis, aktiv_seit FROM zweite_faktoren WHERE zugang = ?1')
		.bind(zugang)
		.first<{ geheimnis: string; aktiv_seit: number | null }>();
	if (!f || (f.aktiv_seit !== null) !== aktiv) return 'code-falsch';
	const geheimnis = await entschluesseln(pfeffer, zugang, f.geheimnis);
	const jetzt = schrittVon(Date.now());
	let treffer = 0;
	// Uhren gehen nie ganz gleich: Der Code davor und danach gilt auch.
	for (const s of [jetzt - 1, jetzt, jetzt + 1])
		if ((await totp(geheimnis, s)) === code) treffer = s;
	if (!treffer) return 'code-falsch';
	const neu = await db
		.prepare(
			`UPDATE zweite_faktoren SET letzter_schritt = ?2
			WHERE zugang = ?1 AND letzter_schritt < ?2 AND geheimnis = ?3 RETURNING zugang`
		)
		.bind(zugang, treffer, f.geheimnis)
		.first();
	return neu ? 'ok' : 'code-verbraucht';
}

const notfallWert = async (pfeffer: Pfeffer, zugang: string, code: string) =>
	alsBase64(await pfeffer('notfall', `${zugang}\n${code}`));

/** Neue Notfallcodes; die alten gelten danach nicht mehr. Zu sehen sind sie nur dieses eine Mal. */
export async function neueNotfallcodes(pfeffer: Pfeffer, db: D1Database, zugang: string) {
	const codes = Array.from({ length: NOTFALLCODES }, () =>
		Array.from(zufall(NOTFALL_ZEICHEN), (x) => ALPHABET[x & 31]).join('')
	);
	const werte = await Promise.all(codes.map((c) => notfallWert(pfeffer, zugang, c)));
	return {
		codes: codes.map((c) => c.match(/.{4}/g)!.join('-')),
		schritte: [
			db.prepare('DELETE FROM notfallcodes WHERE zugang = ?1').bind(zugang),
			...werte.map((w) =>
				db.prepare('INSERT INTO notfallcodes (pruefwert, zugang) VALUES (?1, ?2)').bind(w, zugang)
			)
		]
	};
}

export async function notfallcodeVerbrauchen(
	db: D1Database,
	pfeffer: Pfeffer,
	zugang: string,
	code: string
): Promise<CodeErgebnis> {
	const weg = await db
		.prepare('DELETE FROM notfallcodes WHERE pruefwert = ?1 AND zugang = ?2 RETURNING zugang')
		.bind(await notfallWert(pfeffer, zugang, code), zugang)
		.first();
	return weg ? 'ok' : 'code-falsch';
}

/** Leerzeichen, Striche und Kleinschreibung sind egal. `null`: weder App-Code noch Notfallcode. */
export function codeForm(e: unknown): { art: 'app' | 'notfall'; code: string } | null {
	if (typeof e !== 'string' || e.length > 40) return null;
	const code = e.replace(/[\s-]/g, '').toUpperCase();
	if (/^\d{6}$/.test(code)) return { art: 'app', code };
	return /^[A-Z2-7]{12}$/.test(code) ? { art: 'notfall', code } : null;
}
