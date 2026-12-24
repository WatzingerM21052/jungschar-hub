/** Anfragen an den Testraum (Entscheidung 0005). Kennt weder Zustand noch Oberfläche. */

/**
 * Adresse der API: beim Bauen über `VITE_API_URL` (`/`: dieselbe Adresse wie die
 * App). Mit `npm run dev` leitet Vite `/api` an `npm run dev:api` weiter.
 */
const LOKAL = import.meta.env.MODE === 'development' ? '/' : '';
const ADRESSE: string = import.meta.env.VITE_API_URL || LOKAL;
/** `false`: Diese Fassung der App hat keinen Server. */
export const hatServer = ADRESSE !== '';
export const API = ADRESSE.replace(/\/+$/, '');

const SCHLUESSEL = 'jungschar-hub:testcode';

export function codeLesen(): string | null {
	try {
		return localStorage.getItem(SCHLUESSEL);
	} catch {
		return null;
	}
}
/** `false`: Der Browser lässt kein Speichern zu (z. B. privates Fenster). */
export function codeMerken(code: string | null): boolean {
	try {
		if (code === null) localStorage.removeItem(SCHLUESSEL);
		else localStorage.setItem(SCHLUESSEL, code);
		return true;
	} catch {
		return false;
	}
}

/** `[sammlung, id, pos, stand, geloescht, datensatz]` */
export type Zeile = [string, string, number, number, 0 | 1, unknown];
export type Seite = { stand: number; epoche: number; voll: boolean; saetze: Zeile[] };
export type Aenderung = { s: string; id: string; pos: number; j: string | null; basis: number };
export type Antwort = { stand: number; epoche: number; abgelehnt: Zeile[] };

export type Grund = 'netz' | 'code' | 'kein-zutritt' | 'zurueckgesetzt' | 'server' | 'abgelehnt';
export class ServerFehler extends Error {
	constructor(readonly grund: Grund) {
		super(grund);
	}
}

const WARTEN_MS = 12_000;

/** `code` leer: Es zählt die Sitzung des Kontos (Cookie). */
async function anfrage<T>(code: string, pfad: string, init: RequestInit = {}): Promise<T> {
	let r: Response;
	try {
		r = await fetch(`${API}/api/testraum${pfad}`, {
			...init,
			headers: {
				...(code ? { Authorization: `Bearer ${code}` } : {}),
				'Content-Type': 'application/json'
			},
			credentials: 'same-origin',
			cache: 'no-store',
			signal: AbortSignal.timeout(WARTEN_MS)
		});
		if (r.ok) return (await r.json()) as T;
	} catch {
		// Kein Netz, Zeit abgelaufen oder ein Code, der nicht in eine Kopfzeile passt.
		throw new ServerFehler('netz');
	}
	if (r.status === 401) throw new ServerFehler('code');
	if (r.status === 403) {
		// Nur die Absage unserer API zählt. Eine Sperrseite davor ist eine Störung wie jede andere.
		const d = (await r.json().catch(() => null)) as { fehler?: string } | null;
		throw new ServerFehler(d?.fehler === 'kein-zutritt' ? 'kein-zutritt' : 'server');
	}
	if (r.status === 409) throw new ServerFehler('zurueckgesetzt');
	throw new ServerFehler(r.status === 400 || r.status === 413 ? 'abgelehnt' : 'server');
}

/** Alles, was nach `seit` geändert wurde, über alle Seiten. */
export async function holen(code: string, seit: number): Promise<Omit<Seite, 'voll'>> {
	const zeilen: Zeile[] = [];
	let erste: Seite | null = null;
	let nach = '';
	for (;;) {
		const seite = await anfrage<Seite>(code, `?seit=${seit}${nach}`);
		// Der Stand der ersten Seite zählt: Was währenddessen dazukommt, holt die nächste Abfrage.
		erste ??= seite;
		if (seite.epoche !== erste.epoche) throw new ServerFehler('zurueckgesetzt');
		zeilen.push(...seite.saetze);
		const letzte = seite.saetze.at(-1);
		if (!seite.voll || !letzte) break;
		nach = `&nachSammlung=${encodeURIComponent(letzte[0])}&nachId=${encodeURIComponent(letzte[1])}`;
	}
	return { stand: erste.stand, epoche: erste.epoche, saetze: zeilen };
}

export const senden = (code: string, epoche: number, aenderungen: Aenderung[], eilig = false) =>
	anfrage<Antwort>(code, '', {
		method: 'POST',
		body: JSON.stringify({ epoche, aenderungen }),
		keepalive: eilig
	});

export const leeren = (code: string) =>
	anfrage<{ stand: number; epoche: number }>(code, '/zuruecksetzen', { method: 'POST' });

const ZEICHEN = 200_000;
const ANZAHL = 200;

/** Teilt Änderungen in Pakete, die die API annimmt. */
export function pakete(aenderungen: readonly Aenderung[]): Aenderung[][] {
	const alle: Aenderung[][] = [];
	let paket: Aenderung[] = [];
	let zeichen = 0;
	for (const a of aenderungen) {
		const g = (a.j?.length ?? 0) + a.id.length + 80;
		if (paket.length && (paket.length >= ANZAHL || zeichen + g > ZEICHEN)) {
			alle.push(paket);
			paket = [];
			zeichen = 0;
		}
		paket.push(a);
		zeichen += g;
	}
	if (paket.length) alle.push(paket);
	return alle;
}
