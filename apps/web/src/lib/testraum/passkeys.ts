/**
 * Passkeys (Entscheidung 0009): Fingerabdruck, Gesicht, PIN oder Muster prüft
 * das Gerät selbst. Der Server bekommt nur eine Unterschrift.
 */
import {
	browserSupportsWebAuthn,
	startAuthentication,
	startRegistration
} from '@simplewebauthn/browser';
import {
	absage,
	auswerten,
	mitBeweis,
	post,
	ruf,
	type Antwort,
	type Beweis,
	type Ergebnis
} from './konto';
import { apiHolen } from './verbindung';

export type Passkey = { id: string; name: string; erstellt: number; verwendet: number | null };
export type Optionen = Parameters<typeof startRegistration>[0]['optionsJSON'];

export const passkeysMoeglich = (): boolean => browserSupportsWebAuthn();

/** `null`: ausgeloggt oder nicht erreichbar. */
export async function passkeysHolen(): Promise<Passkey[] | null> {
	try {
		const r = await apiHolen('/konto/passkeys', { signal: AbortSignal.timeout(15_000) });
		return r.ok ? ((await r.json()) as { passkeys: Passkey[] }).passkeys : null;
	} catch {
		return null;
	}
}

/** Abgebrochen und „Zeit abgelaufen“ meldet der Browser absichtlich gleich. */
function geraetFehler(e: unknown): 'passkey-abgebrochen' | 'passkey-da' | 'passkey-geraet' {
	const name = e instanceof Error ? e.name : '';
	if (name === 'InvalidStateError') return 'passkey-da';
	return name === 'NotAllowedError' || name === 'AbortError'
		? 'passkey-abgebrochen'
		: 'passkey-geraet';
}

export const passkeyBeginnen = (email: string, beweis: Beweis) =>
	mitBeweis<{ optionen: Optionen }>('/passkeys/beginnen', email, beweis);

/** Gleich wie `AKTIONEN` in `apps/api/src/konto.ts`. Der Server nimmt eine Bestätigung nur für ihre Aktion. */
export type Aktion =
	| 'passwort'
	| 'passkey-anlegen'
	| 'passkey-loeschen'
	| 'faktor-einrichten'
	| 'faktor-notfallcodes'
	| 'faktor-ausschalten'
	| 'konto-loeschen'
	| 'passwort-link'
	| 'email'
	| 'admin-rolle'
	| 'rollen-setzen'
	| 'rechte-setzen'
	| 'ursprung'
	| 'uebergabe'
	| 'anbieter-verknuepfen'
	| 'anbieter-loesen';
type AnmeldeOptionen = Parameters<typeof startAuthentication>[0]['optionsJSON'];
/** Eingeloggt noch einmal zeigen, dass man es ist. */
export async function mitPasskeyBestaetigen(aktion: Aktion): Promise<Antwort<unknown>> {
	const r = await ruf<{ optionen: AnmeldeOptionen }>('/passkeys/bestaetigen', { aktion });
	if (r.art !== 'ok') return r;
	try {
		return { art: 'ok', daten: await startAuthentication({ optionsJSON: r.daten.optionen }) };
	} catch (e) {
		return { art: geraetFehler(e) };
	}
}

/** Fragt das Gerät und meldet den neuen Passkey. Nach einem Abbruch gehen dieselben Optionen noch einmal. */
export async function passkeyAnlegen(
	optionen: Optionen,
	name: string
): Promise<Antwort<{ passkeys: Passkey[] }>> {
	let antwort;
	try {
		antwort = await startRegistration({ optionsJSON: optionen });
	} catch (e) {
		return { art: geraetFehler(e) };
	}
	const r = await ruf<{ passkeys: Passkey[] }>('/passkeys/anlegen', { antwort, name });
	return r.art === 'passkey-falsch' ? { art: 'passkey-neu' } : r;
}

export const passkeyLoeschen = (id: string, email: string, beweis: Beweis) =>
	mitBeweis<{ passkeys: Passkey[] }>('/passkeys/loeschen', email, beweis, { id });

export async function mitPasskeyEinloggen(): Promise<Ergebnis> {
	try {
		const r = await post('/passkeys/einloggen/beginnen', {});
		const d = await r.json().catch(() => ({}));
		if (!r.ok) return absage(r.status, d);
		let antwort;
		try {
			antwort = await startAuthentication({ optionsJSON: d.optionen });
		} catch (e) {
			return { art: geraetFehler(e) };
		}
		return await auswerten(await post('/passkeys/einloggen', { antwort }));
	} catch {
		return { art: 'netz' };
	}
}

/** Vorschlag für den Namen, damit man seine Geräte später auseinanderhält. */
export function geraeteName(ua: string): string {
	if (/iPhone/.test(ua)) return 'iPhone';
	if (/iPad/.test(ua)) return 'iPad';
	if (/Android/.test(ua)) return 'Android-Handy';
	if (/Windows/.test(ua)) return 'Windows-PC';
	if (/Macintosh/.test(ua)) return 'Mac';
	return 'Mein Gerät';
}
