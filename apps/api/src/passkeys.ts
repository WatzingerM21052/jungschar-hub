import type { D1Database } from '@cloudflare/workers-types';
import {
	generateAuthenticationOptions,
	generateRegistrationOptions,
	verifyAuthenticationResponse,
	verifyRegistrationResponse,
	type AuthenticationResponseJSON,
	type RegistrationResponseJSON
} from '@simplewebauthn/server';
import { abdruck, alsBase64, gleicheBytes, zufall, type Pfeffer } from './krypto';

/*
 * Passkeys (Entscheidung 0009). Das Gerät prüft Fingerabdruck, Gesicht, PIN oder
 * Muster selbst und unterschreibt dann eine Aufgabe des Servers. Weil es beides
 * braucht, Gerät und Person, zählt ein Passkey als Passwort und zweiter Faktor.
 */
/** ES256 können alle Handys und Passwortmanager, RS256 braucht Windows Hello auf älteren PCs. */
const VERFAHREN = [-7, -257];
export const AUFGABE_MS = 5 * 60_000;
const HOECHSTENS = 20;

export type Zweck = 'einloggen' | `anlegen:${string}` | `bestaetigen:${string}`;

export const alsUrl = (b: Uint8Array): string =>
	alsBase64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function ausUrl(s: string): Uint8Array<ArrayBuffer> | null {
	try {
		return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (z) => z.charCodeAt(0));
	} catch {
		return null;
	}
}

/*
 * Eine Aufgabe trägt Ablauf und Unterschrift in sich: 16 Bytes Zufall, 8 Bytes
 * Ablauf, 32 Bytes HMAC. So schreibt das Anfordern nichts in die Datenbank, und
 * niemand kann ohne Konto ihr Tageslimit aufbrauchen.
 */
const siegel = (pfeffer: Pfeffer, zweck: Zweck, kopf: Uint8Array) =>
	pfeffer('aufgabe', `${zweck}\n${alsBase64(kopf)}`);

export async function aufgabe(pfeffer: Pfeffer, zweck: Zweck): Promise<Uint8Array<ArrayBuffer>> {
	const alles = new Uint8Array(56);
	alles.set(zufall(16));
	new DataView(alles.buffer).setBigUint64(16, BigInt(Date.now() + AUFGABE_MS));
	alles.set(await siegel(pfeffer, zweck, alles.slice(0, 24)), 24);
	return alles;
}
/** Ablauf in Millisekunden, `null`: nicht von uns, für etwas anderes oder abgelaufen. */
async function aufgabePruefen(pfeffer: Pfeffer, zweck: Zweck, s: string): Promise<number | null> {
	const b = ausUrl(s);
	if (b?.length !== 56) return null;
	if (!gleicheBytes(await siegel(pfeffer, zweck, b.slice(0, 24)), b.slice(24))) return null;
	const bis = Number(new DataView(b.buffer).getBigUint64(16));
	return bis > Date.now() ? bis : null;
}
/** Löst die Aufgabe ein. `false`: Das ist schon passiert. */
async function einloesen(db: D1Database, s: string, bis: number): Promise<boolean> {
	const [neu] = await db.batch([
		db
			.prepare(
				'INSERT INTO verbrauchte_aufgaben (abdruck, bis) VALUES (?1, ?2) ON CONFLICT DO NOTHING RETURNING bis'
			)
			.bind(alsBase64(await abdruck(s)), bis),
		db.prepare('DELETE FROM verbrauchte_aufgaben WHERE bis < ?1').bind(Date.now())
	]);
	return neu.results.length > 0;
}

export type Passkey = { id: string; name: string; erstellt: number; verwendet: number | null };
export const passkeysVon = async (db: D1Database, zugang: string): Promise<Passkey[]> =>
	(
		await db
			.prepare(
				'SELECT id, name, erstellt, verwendet FROM passkeys WHERE zugang = ?1 ORDER BY erstellt'
			)
			.bind(zugang)
			.all<Passkey>()
	).results;

/** Was der Browser zum Anlegen braucht. `null`: schon zu viele. */
export async function anlegenBeginnen(
	db: D1Database,
	pfeffer: Pfeffer,
	herkunft: string,
	zugang: { id: string; email: string }
) {
	const da = await db
		.prepare('SELECT id, wege FROM passkeys WHERE zugang = ?1')
		.bind(zugang.id)
		.all<{ id: string; wege: string }>();
	if (da.results.length >= HOECHSTENS) return null;
	return generateRegistrationOptions({
		rpName: 'Jungschar-Hub',
		rpID: new URL(herkunft).hostname,
		userName: zugang.email,
		userDisplayName: zugang.email,
		userID: Uint8Array.from(new TextEncoder().encode(zugang.id)),
		challenge: await aufgabe(pfeffer, `anlegen:${zugang.id}`),
		timeout: AUFGABE_MS,
		attestationType: 'none',
		excludeCredentials: da.results.map((p) => ({ id: p.id, transports: JSON.parse(p.wege) })),
		authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
		supportedAlgorithmIDs: VERFAHREN
	});
}

const WEGE = ['ble', 'cable', 'hybrid', 'internal', 'nfc', 'smart-card', 'usb'];

export async function anlegen(
	db: D1Database,
	pfeffer: Pfeffer,
	herkunft: string,
	zugang: string,
	antwort: unknown,
	name: string
): Promise<boolean> {
	let genutzt = '';
	let bis: number | null = null;
	// Die Bibliothek wirft bei allem, was nicht passt.
	const e = await verifyRegistrationResponse({
		response: antwort as RegistrationResponseJSON,
		expectedChallenge: async (s) => {
			genutzt = s;
			bis = await aufgabePruefen(pfeffer, `anlegen:${zugang}`, s);
			return bis !== null;
		},
		expectedOrigin: herkunft,
		expectedRPID: new URL(herkunft).hostname,
		requireUserVerification: true,
		supportedAlgorithmIDs: VERFAHREN
	}).catch(() => null);
	if (!e?.verified || bis === null || !(await einloesen(db, genutzt, bis))) return false;
	const c = e.registrationInfo.credential;
	const wege = (c.transports ?? []).filter((w) => WEGE.includes(w));
	const neu = await db
		.prepare(
			`INSERT INTO passkeys (id, zugang, schluessel, zaehler, wege, name, erstellt)
			VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT DO NOTHING RETURNING id`
		)
		.bind(c.id, zugang, alsUrl(c.publicKey), c.counter, JSON.stringify(wege), name, Date.now())
		.first();
	return !!neu;
}

/** Eingeloggt noch einmal bestätigen. Gilt nur für diese eine Aktion und nur für dieses Konto. */
export async function bestaetigenBeginnen(
	db: D1Database,
	pfeffer: Pfeffer,
	herkunft: string,
	zugang: string,
	aktion: string
) {
	const da = await db
		.prepare('SELECT id, wege FROM passkeys WHERE zugang = ?1')
		.bind(zugang)
		.all<{ id: string; wege: string }>();
	if (!da.results.length) return null;
	return generateAuthenticationOptions({
		rpID: new URL(herkunft).hostname,
		challenge: await aufgabe(pfeffer, `bestaetigen:${aktion}:${zugang}`),
		timeout: AUFGABE_MS,
		allowCredentials: da.results.map((p) => ({ id: p.id, transports: JSON.parse(p.wege) })),
		userVerification: 'required'
	});
}

/** Ohne Liste der Passkeys: Das Gerät zeigt selbst, welche es kennt, und niemand erfährt etwas über Konten. */
export const einloggenBeginnen = async (pfeffer: Pfeffer, herkunft: string) =>
	generateAuthenticationOptions({
		rpID: new URL(herkunft).hostname,
		challenge: await aufgabe(pfeffer, 'einloggen'),
		timeout: AUFGABE_MS,
		userVerification: 'required'
	});

/** Ergebnis: der Zugang, zu dem der Passkey gehört, sonst `null`. */
export async function passkeyPruefen(
	db: D1Database,
	pfeffer: Pfeffer,
	herkunft: string,
	antwort: unknown,
	zweck: Zweck = 'einloggen'
): Promise<{ id: string; email: string } | null> {
	const a = antwort as AuthenticationResponseJSON | null;
	if (typeof a?.id !== 'string') return null;
	const p = await db
		.prepare(
			`SELECT p.id, p.schluessel, p.zaehler, z.id AS zugang, z.email FROM passkeys p
			JOIN zugaenge z ON z.id = p.zugang WHERE p.id = ?1`
		)
		.bind(a.id)
		.first<{ id: string; schluessel: string; zaehler: number; zugang: string; email: string }>();
	const publicKey = p && ausUrl(p.schluessel);
	if (!p || !publicKey) return null;
	if (a.response?.userHandle !== alsUrl(new TextEncoder().encode(p.zugang))) return null;
	let genutzt = '';
	let bis: number | null = null;
	const e = await verifyAuthenticationResponse({
		response: a,
		expectedChallenge: async (s) => {
			genutzt = s;
			bis = await aufgabePruefen(pfeffer, zweck, s);
			return bis !== null;
		},
		expectedOrigin: herkunft,
		expectedRPID: new URL(herkunft).hostname,
		credential: { id: p.id, publicKey, counter: p.zaehler },
		requireUserVerification: true
	}).catch(() => null);
	if (!e?.verified || bis === null || !(await einloesen(db, genutzt, bis))) return null;
	const noch = await db
		.prepare('UPDATE passkeys SET zaehler = ?2, verwendet = ?3 WHERE id = ?1 RETURNING id')
		.bind(p.id, e.authenticationInfo.newCounter, Date.now())
		.first();
	return noch ? { id: p.zugang, email: p.email } : null;
}

/** Name fürs Wiedererkennen, ohne Steuerzeichen. */
export const nameForm = (n: unknown): string =>
	(typeof n === 'string' ? n : '')
		.normalize('NFC')
		.replace(/[\p{C}\p{Z}]+/gu, ' ')
		.trim()
		.slice(0, 40) || 'Passkey';
