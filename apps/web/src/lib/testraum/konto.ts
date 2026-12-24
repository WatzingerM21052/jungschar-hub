/**
 * Einloggen am Server (Entscheidung 0007). Das Passwort bleibt am Gerät:
 * Argon2id rechnet daraus einen Schlüssel, nur der geht an den Server.
 */
import { API } from './verbindung';

export type Verfahren = { art: string; speicherKiB: number; runden: number; parallel: number };
export type Rechnung = { passwort: string; salz: Uint8Array; verfahren: Verfahren };

/** Für neue Passwörter, gleich wie `VERFAHREN` in `apps/api/src/konto.ts` (Test vergleicht). */
export const VERFAHREN: Verfahren = {
	art: 'argon2id',
	speicherKiB: 65_536,
	runden: 3,
	parallel: 1
};
export const PASSWORT_MINDESTENS = 12;

/*
 * Der Sitzungsschlüssel liegt in einem Cookie, das kein Skript lesen kann. Diese
 * Marke sagt nur, dass es einen gibt: Ohne Konto fragt die App nie beim Server an.
 */
const MARKE = 'jungschar-hub:konto';
const ANSICHT = 'jungschar-hub:ansicht';

const lesen = (k: string): string | null => {
	try {
		return localStorage.getItem(k);
	} catch {
		return null;
	}
};
const merken = (k: string, wert: string | null): boolean => {
	try {
		if (wert === null) localStorage.removeItem(k);
		else localStorage.setItem(k, wert);
		return true;
	} catch {
		return false;
	}
};
/** E-Mail des Kontos, mit dem dieses Gerät eingeloggt ist. */
export const kontoMarke = (): string | null => lesen(MARKE);
export const kontoMerken = (email: string | null): boolean => {
	if (email === null) merken(ANSICHT, null);
	return merken(MARKE, email);
};
/** Zuletzt gewählte Ansicht: gilt mit Konto auch in neuen Tabs und in der installierten App. */
export const letzteAnsicht = (): string | null => (kontoMarke() ? lesen(ANSICHT) : null);
export const ansichtMerken = (ansicht: string): void => {
	if (kontoMarke()) merken(ANSICHT, ansicht);
};

/** Gleiche Schreibweise wie am Server. */
export const emailForm = (e: string): string => e.normalize('NFKC').trim().toLowerCase();
/**
 * Umlaute gibt es in zwei Schreibweisen, je nach Gerät. NFKC macht sie gleich.
 * Nie ändern: Bestehende Passwörter würden nicht mehr stimmen.
 */
export const passwortForm = (p: string): string => p.normalize('NFKC');

export const alsBase64 = (b: Uint8Array): string => btoa(String.fromCharCode(...b));
const ausBase64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (z) => z.charCodeAt(0));

function rechnen(r: Rechnung): Promise<string> {
	const arbeiter = new Worker(new URL('./argon.worker.ts', import.meta.url), { type: 'module' });
	return new Promise<string>((ja, nein) => {
		arbeiter.onmessage = (e: MessageEvent<Uint8Array | null>) =>
			e.data ? ja(alsBase64(e.data)) : nein(new Error('argon2'));
		arbeiter.onerror = () => nein(new Error('argon2'));
		arbeiter.postMessage(r);
	}).finally(() => arbeiter.terminate());
}

export type Ergebnis =
	| { art: 'ok'; email: string }
	| { art: 'falsch' | 'netz' | 'geraet' }
	| { art: 'warten'; sekunden: number };

async function post(pfad: string, daten: unknown, code?: string): Promise<Response> {
	return fetch(`${API}/api/konto${pfad}`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			...(code ? { Authorization: `Bearer ${code}` } : {})
		},
		body: JSON.stringify(daten),
		credentials: 'same-origin',
		cache: 'no-store',
		signal: AbortSignal.timeout(15_000)
	});
}
async function auswerten(r: Response): Promise<Ergebnis> {
	const d = (await r.json().catch(() => ({}))) as { email?: string; sekunden?: number };
	if (r.ok && d.email) return { art: 'ok', email: d.email };
	if (r.status === 429) return { art: 'warten', sekunden: d.sekunden ?? 60 };
	return { art: r.status === 401 || r.status === 400 ? 'falsch' : 'netz' };
}

export async function einloggen(email: string, passwort: string): Promise<Ergebnis> {
	try {
		const adresse = emailForm(email);
		const r = await post('/salz', { email: adresse });
		if (!r.ok) return auswerten(r);
		const { salz, verfahren } = (await r.json()) as { salz: string; verfahren: Verfahren };
		const schluessel = await rechnen({
			passwort: passwortForm(passwort),
			salz: ausBase64(salz),
			verfahren
		}).catch(() => null);
		if (!schluessel) return { art: 'geraet' };
		return auswerten(await post('/einloggen', { email: adresse, schluessel }));
	} catch {
		return { art: 'netz' };
	}
}

/** Testkonto anlegen oder sein Passwort neu setzen. Dafür braucht es den Test-Code. */
export async function einrichten(email: string, passwort: string, code: string): Promise<Ergebnis> {
	try {
		const salz = crypto.getRandomValues(new Uint8Array(16));
		const schluessel = await rechnen({
			passwort: passwortForm(passwort),
			salz,
			verfahren: VERFAHREN
		}).catch(() => null);
		if (!schluessel) return { art: 'geraet' };
		const daten = { email: emailForm(email), salz: alsBase64(salz), schluessel };
		return auswerten(await post('/einrichten', daten, code));
	} catch {
		return { art: 'netz' };
	}
}

/** `false`: Der Server war nicht erreichbar, die Sitzung gilt noch. */
export async function ausloggenAmServer(ueberall: boolean): Promise<boolean> {
	try {
		return (await post('/ausloggen', { ueberall })).ok;
	} catch {
		return false;
	}
}

/** Text zu einem Ergebnis, das nicht geklappt hat. */
export function fehlerText(e: Exclude<Ergebnis, { art: 'ok' }>): string {
	if (e.art === 'warten') {
		const minuten = Math.ceil(e.sekunden / 60);
		const dauer =
			e.sekunden < 60
				? `${e.sekunden} Sekunden`
				: minuten === 1
					? 'einer Minute'
					: `${minuten} Minuten`;
		return `Zu viele Versuche. In ${dauer} kannst du es wieder versuchen.`;
	}
	return {
		falsch: 'E-Mail oder Passwort stimmt nicht.',
		netz: 'Der Server ist gerade nicht erreichbar. Versuche es später noch einmal.',
		geraet: 'Dein Browser kann das Passwort nicht prüfen. Versuche es mit einem anderen Browser.'
	}[e.art];
}
