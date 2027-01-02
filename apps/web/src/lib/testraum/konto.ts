/**
 * Einloggen am Server (Entscheidung 0007). Das Passwort bleibt am Gerät:
 * Argon2id rechnet daraus einen Schlüssel, nur der geht an den Server.
 */
import type { GlRecht } from '../verwaltung/modell';
import { kontoMarke, lesen, MARKE, MITGENOMMEN, OHNE_TESTRAUM } from './art';
import { apiHolen } from './verbindung';
export { kontoMarke, ohneTestraum } from './art';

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
 * Marke (`art.ts`) sagt nur, dass es einen gibt: Ohne Konto fragt die App nie beim Server an.
 */
const ANSICHT = 'jungschar-hub:ansicht';
/** Bis wann der Code noch fehlt: Wer dafür in die Code-App wechselt, findet den Schritt wieder. */
const CODE_OFFEN = 'jungschar-hub:code-offen';
const CODE_OFFEN_MS = 10 * 60_000;

const merken = (k: string, wert: string | null): boolean => {
	try {
		if (wert === null) localStorage.removeItem(k);
		else localStorage.setItem(k, wert);
		return true;
	} catch {
		return false;
	}
};
export const kontoMerken = (email: string | null): boolean => {
	// Ausgeloggt oder ein anderes Konto: Mitgenommenes gehört nicht mehr hierher.
	if (email !== kontoMarke()) merken(MITGENOMMEN, null);
	if (email === null) {
		merken(ANSICHT, null);
		merken(OHNE_TESTRAUM, null);
	}
	return merken(MARKE, email);
};
export const ohneTestraumMerken = (ohne: boolean): void =>
	void merken(OHNE_TESTRAUM, ohne ? '1' : null);
export const codeOffen = (): boolean => {
	const bis = Number(lesen(CODE_OFFEN));
	return bis > Date.now() && bis <= Date.now() + CODE_OFFEN_MS;
};
export const codeMerken = (): void => void merken(CODE_OFFEN, String(Date.now() + CODE_OFFEN_MS));
export const codeVergessen = (): void => void merken(CODE_OFFEN, null);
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

type Absage =
	| 'falsch'
	| 'code-falsch'
	/** E-Mails (Entscheidung 0057). */
	| 'code-abgelaufen'
	| 'mail-aus'
	| 'mail-fehler'
	| 'code-verbraucht'
	| 'abgelaufen'
	| 'ausgeloggt'
	| 'schon-aktiv'
	/** Google oder GitHub, zum Beispiel gerade in einem anderen Tab. */
	| 'schon-verknuepft'
	| 'zu-viele'
	| 'email-vergeben'
	| 'vergeben'
	| 'einladung-ungueltig'
	| 'link-ungueltig'
	| 'schon-dabei'
	| 'anderer-bereich'
	| 'testkonto'
	| 'kein-zutritt'
	| 'zweiter-faktor'
	| 'zu-viele-einladungen'
	| 'nicht-gefunden'
	| 'inzwischen-geaendert'
	/** Gruppe löschen: Jemand wartet noch auf Antwort. */
	| 'anfrage-offen'
	/** Post: Der erste Versuch kam an, mit anderem Inhalt. */
	| 'schon-geschickt'
	| 'einwilligung-fehlt'
	/** Anmeldung zu einer Aktion nach dem Anmeldeschluss. */
	| 'geschlossen'
	| 'kind-waehlen'
	| 'zu-jung'
	| 'schon-verbunden'
	| 'konto-ungeschuetzt'
	| 'letzter-ursprung'
	/** Admin-Übergabe (Entscheidung 0056). */
	| 'uebergabe-offen'
	| 'uebergabe-vorbei'
	/** Elternansicht der Leitung: Dort ändert niemand etwas (Entscheidung 0031). */
	| 'nur-ansehen'
	/** Nur mit Passwort eingeloggt, obwohl es für die Leitung schon einen Passkey gibt. */
	| 'passkey-noetig'
	/** Vom Server abgelehnt: unbekannt, gelöscht oder abgelaufen. */
	| 'passkey-falsch'
	/** Beim Anlegen abgelehnt, meist nach zu langer Wartezeit. */
	| 'passkey-neu'
	| 'passkey-abgebrochen'
	| 'passkey-da'
	| 'passkey-geraet'
	/** Für eigene Bilder ist kein Platz mehr (Entscheidung 0028). */
	| 'speicher-voll'
	| 'voll'
	| 'netz'
	| 'geraet';
const VOM_SERVER: readonly string[] = [
	'code-falsch',
	'code-abgelaufen',
	'mail-aus',
	'mail-fehler',
	'code-verbraucht',
	'abgelaufen',
	'ausgeloggt',
	'schon-aktiv',
	'schon-verknuepft',
	'zu-viele',
	'email-vergeben',
	'vergeben',
	'einladung-ungueltig',
	'link-ungueltig',
	'schon-dabei',
	'anderer-bereich',
	'testkonto',
	'kein-zutritt',
	'zweiter-faktor',
	'zu-viele-einladungen',
	'nicht-gefunden',
	'inzwischen-geaendert',
	'anfrage-offen',
	'schon-geschickt',
	'einwilligung-fehlt',
	'geschlossen',
	'kind-waehlen',
	'zu-jung',
	'schon-verbunden',
	'konto-ungeschuetzt',
	'letzter-ursprung',
	'uebergabe-offen',
	'uebergabe-vorbei',
	'passkey-noetig',
	'passkey-falsch',
	'speicher-voll',
	'voll',
	'nur-ansehen'
] satisfies Absage[];
export type Ergebnis =
	| { art: 'ok'; email: string }
	/** Passwort stimmt, jetzt fehlt noch der Code des zweiten Faktors. */
	| { art: 'code' }
	| { art: Absage }
	| { art: 'warten'; sekunden: number };

export async function post(pfad: string, daten: unknown, bereich = 'konto'): Promise<Response> {
	return apiHolen(`/${bereich}${pfad}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(daten),
		signal: AbortSignal.timeout(15_000)
	});
}
export type Nein = Exclude<Ergebnis, { art: 'ok' | 'code' }>;
export function absage(status: number, d: { fehler?: string; sekunden?: number }): Nein {
	if (status === 429) return { art: 'warten', sekunden: d.sekunden ?? 60 };
	if (d.fehler && VOM_SERVER.includes(d.fehler)) return { art: d.fehler as Absage };
	return { art: status === 401 || status === 400 ? 'falsch' : 'netz' };
}
export async function auswerten(r: Response): Promise<Ergebnis> {
	const d = (await r.json().catch(() => ({}))) as {
		email?: string;
		testkonto?: boolean;
		weiter?: string;
		fehler?: string;
		sekunden?: number;
	};
	if (r.ok && d.email) {
		codeVergessen();
		ohneTestraumMerken(d.testkonto === false);
		return { art: 'ok', email: d.email };
	}
	if (r.ok && d.weiter === 'code') {
		codeMerken();
		return { art: 'code' };
	}
	return absage(r.status, d);
}

/** Zweiter Schritt beim Einloggen: Code aus der App oder ein Notfallcode. */
export async function codeSenden(code: string): Promise<Ergebnis> {
	try {
		const e = await auswerten(await post('/einloggen/code', { code }));
		if (e.art === 'abgelaufen') codeVergessen();
		return e;
	} catch {
		return { art: 'netz' };
	}
}

export type FaktorStand = { aktiv: boolean; notfallcodes: number };
export type RollenArt = 'admin' | 'verantwortlich' | 'gl' | 'minis' | 'eltern' | 'jugend';
export type KontoStand = {
	id: string;
	email: string;
	name: string;
	testkonto: boolean;
	/** Das Konto gehört zum Testbereich, nicht zum echten Betrieb. */
	testbereich: boolean;
	/** Mit Code oder Passkey eingeloggt: Nur dann gelten Leitungsrechte. */
	stark: boolean;
	faktor: FaktorStand;
	/** Wie viele Passkeys das Konto hat. */
	passkeys: number;
	rollen: { art: RollenArt; gruppe: string; gruppenname: string }[];
	/** Was der Admin dieser Gruppenleitung weggenommen hat (Entscheidung 0035). */
	entzogen?: GlRecht[];
	anfragen: { id: string; art: 'eltern' | 'jugend'; vorname: string; gruppenname: string }[];
	/** Mit diesem Konto verbunden: eigene Kinder oder man selbst als Mitglied. */
	kinder: { id: string; vorname: string; art: 'eltern' | 'selbst' }[];
	/** Der Server kann E-Mails schicken, und die Adresse ist schon bestätigt (Entscheidung 0057). */
	mail?: boolean;
	emailBestaetigt?: boolean;
};
/** Liest vom Server. `null`: ausgeloggt oder nicht erreichbar. */
export async function holen<T>(pfad: string): Promise<T | null> {
	try {
		const r = await apiHolen(pfad, { signal: AbortSignal.timeout(15_000) });
		return r.ok ? ((await r.json()) as T) : null;
	} catch {
		return null;
	}
}
export const kontoHolen = () => holen<KontoStand>('/konto');
/** Womit man sich bestätigen kann, siehe `Bestaetigen.svelte`. */
export type Nachweise = FaktorStand & { passkeys: number };
export async function nachweiseHolen(): Promise<Nachweise | null> {
	const k = await kontoHolen();
	return k && { ...k.faktor, passkeys: k.passkeys ?? 0 };
}

export type Antwort<T> = { art: 'ok'; daten: T } | Nein;
async function antwortAus<T>(anfrage: Promise<Response>): Promise<Antwort<T>> {
	try {
		const r = await anfrage;
		const d = (await r.json().catch(() => ({}))) as T & { fehler?: string; sekunden?: number };
		return r.ok ? { art: 'ok', daten: d } : absage(r.status, d);
	} catch {
		return { art: 'netz' };
	}
}
export const ruf = <T>(pfad: string, daten: unknown, bereich?: string): Promise<Antwort<T>> =>
	antwortAus(post(pfad, daten, bereich));
/** Schickt Dateien. Am Handy mit schwachem Netz dauert das länger. */
export const formularSenden = (pfad: string, form: FormData) =>
	antwortAus<unknown>(
		apiHolen(pfad, { method: 'POST', body: form, signal: AbortSignal.timeout(60_000) })
	);
/** Schickt eine einzelne große Datei, so wie sie ist. */
export const dateiSenden = (pfad: string, datei: Blob) =>
	antwortAus<unknown>(
		apiHolen(pfad, {
			method: 'POST',
			headers: { 'Content-Type': datei.type },
			body: datei,
			signal: AbortSignal.timeout(10 * 60_000)
		})
	);
/** Passwort (und Code) oder die Unterschrift eines Passkeys (Entscheidung 0012). */
export type Beweis = { passwort: string; code?: string } | { antwort: unknown };
/** Heikle Änderungen brauchen eine frische Bestätigung, auch wenn man eingeloggt ist. */
export async function mitBeweis<T>(
	pfad: string,
	email: string,
	beweis: Beweis,
	mehr: Record<string, unknown> = {},
	bereich?: string
): Promise<Antwort<T>> {
	if ('antwort' in beweis) return ruf<T>(pfad, { ...mehr, antwort: beweis.antwort }, bereich);
	const s = await schluesselZu(email, beweis.passwort);
	return typeof s === 'string'
		? ruf<T>(pfad, { ...mehr, schluessel: s, code: beweis.code }, bereich)
		: s;
}
export const faktorBeginnen = (email: string, beweis: Beweis) =>
	mitBeweis<{ geheimnis: string }>('/faktor/beginnen', email, beweis);
export const faktorEinschalten = (code: string) =>
	ruf<{ notfallcodes: string[] }>('/faktor/einschalten', { code });
export const faktorNotfallcodes = (email: string, beweis: Beweis) =>
	mitBeweis<{ notfallcodes: string[] }>('/faktor/notfallcodes', email, beweis);
export const faktorAusschalten = (email: string, beweis: Beweis) =>
	mitBeweis<{ ok: true }>('/faktor/ausschalten', email, beweis);

export async function passwortAendern(
	email: string,
	beweis: Beweis,
	neu: string
): Promise<Antwort<{ ok: true }>> {
	const n = await neuesPasswort(neu);
	if (!n) return { art: 'geraet' };
	return mitBeweis('/passwort', email, beweis, { neuSalz: n.salz, neuSchluessel: n.schluessel });
}
/** Neue E-Mail, vorerst nur fürs Testkonto (Entscheidung 0014). */
export const emailAendern = (email: string, beweis: Beweis, neueEmail: string) =>
	mitBeweis<{ email: string }>('/email', email, beweis, { neueEmail: emailForm(neueEmail) });
/** Link vom Admin für ein vergessenes Passwort: zu welchem Konto er gehört. */
export const linkAnsehen = (code: string) =>
	ruf<{ email: string }>('/ansehen', { code }, 'neues-passwort');
export async function linkPasswortSetzen(
	code: string,
	passwort: string
): Promise<Antwort<{ ok: true }>> {
	const n = await neuesPasswort(passwort);
	return n ? ruf('/setzen', { code, ...n }, 'neues-passwort') : { art: 'geraet' };
}

export type Sitzung = {
	id: string;
	/** Zum Beispiel „Firefox auf Windows“, leer bei älteren Anmeldungen. */
	geraet: string;
	erstellt: number;
	gesehen: number;
	hier: boolean;
};
/** `null`: ausgeloggt oder nicht erreichbar. */
export async function sitzungenHolen(): Promise<Sitzung[] | null> {
	try {
		const r = await apiHolen('/konto/sitzungen', { signal: AbortSignal.timeout(15_000) });
		return r.ok ? ((await r.json()) as { sitzungen: Sitzung[] }).sitzungen : null;
	} catch {
		return null;
	}
}
/** Ohne `id` alle anderen Geräte. */
export const sitzungBeenden = (id?: string) =>
	ruf<{ sitzungen: Sitzung[] }>('/sitzungen/beenden', { id });

/** Öffnet die Code-App am selben Gerät. */
export const otpLink = (geheimnis: string, email: string): string =>
	`otpauth://totp/${encodeURIComponent('Jungschar-Hub')}:${encodeURIComponent(email)}?secret=${geheimnis}&issuer=${encodeURIComponent('Jungschar-Hub')}`;

/** Holt das Salz und rechnet den Schlüssel. Kein Text: die fertige Absage. */
async function schluesselZu(email: string, passwort: string): Promise<string | Nein> {
	try {
		const r = await post('/salz', { email: emailForm(email) });
		const d = await r.json().catch(() => ({}));
		if (!r.ok) return absage(r.status, d as { fehler?: string; sekunden?: number });
		const { salz, verfahren } = d as { salz: string; verfahren: Verfahren };
		return await rechnen({
			passwort: passwortForm(passwort),
			salz: ausBase64(salz),
			verfahren
		}).catch((): Nein => ({ art: 'geraet' }));
	} catch {
		return { art: 'netz' };
	}
}

export async function einloggen(email: string, passwort: string): Promise<Ergebnis> {
	try {
		const schluessel = await schluesselZu(email, passwort);
		if (typeof schluessel !== 'string') return schluessel;
		return auswerten(await post('/einloggen', { email: emailForm(email), schluessel }));
	} catch {
		return { art: 'netz' };
	}
}

/** Salz und Schlüssel zu einem neuen Passwort. `null`: Der Browser kann es nicht rechnen. */
export async function neuesPasswort(
	passwort: string
): Promise<{ salz: string; schluessel: string } | null> {
	const salz = crypto.getRandomValues(new Uint8Array(16));
	const schluessel = await rechnen({
		passwort: passwortForm(passwort),
		salz,
		verfahren: VERFAHREN
	}).catch(() => null);
	return schluessel ? { salz: alsBase64(salz), schluessel } : null;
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
export function fehlerText(e: Exclude<Ergebnis, { art: 'ok' | 'code' }>): string {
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
		'nur-ansehen': 'In der Elternansicht kannst du nur schauen. Gespeichert wird hier nichts.',
		'speicher-voll': 'Der Speicher für Bilder ist voll. Nimm vorerst eine Vorlage.',
		voll: 'Hier ist kein Platz mehr.',
		falsch: 'E-Mail oder Passwort stimmt nicht.',
		'code-falsch': 'Dieser Code stimmt nicht.',
		'code-abgelaufen': 'Dieser Code gilt nicht mehr. Lass dir einen neuen schicken.',
		'mail-aus': 'E-Mails gibt es hier noch nicht.',
		'mail-fehler': 'Die E-Mail ging nicht hinaus. Prüfe die Adresse oder versuche es später.',
		'code-verbraucht': 'Dieser Code wurde schon verwendet. Warte auf den nächsten in deiner App.',
		abgelaufen: 'Das hat zu lange gedauert. Bitte logg dich noch einmal ein.',
		ausgeloggt: 'Deine Sitzung ist abgelaufen. Bitte logg dich neu ein.',
		'schon-aktiv': 'Der zweite Faktor ist schon eingeschaltet. Lade die Seite neu.',
		'schon-verknuepft': 'Das ist schon verknüpft. Lade die Seite neu.',
		'zu-viele': 'Mehr Passkeys gehen nicht. Lösch zuerst einen, den du nicht mehr brauchst.',
		vergeben: 'Da war jemand schneller. Schau, was noch gebraucht wird.',
		'email-vergeben':
			'Zu dieser E-Mail gibt es schon ein Konto. Logg dich damit ein und öffne die Einladung noch einmal.',
		'einladung-ungueltig':
			'Diese Einladung gilt nicht (mehr). Prüfe die Schreibweise oder bitte um eine neue.',
		'link-ungueltig': 'Dieser Link gilt nicht (mehr). Bitte um einen neuen.',
		'schon-dabei':
			'Das hast du schon: Es ist schon mit deinem Konto verbunden oder wartet auf Bestätigung.',
		'anderer-bereich':
			'Diese Einladung gehört zu einem anderen Bereich als dein Konto. Logg dich aus und leg dafür ein eigenes Konto an.',
		testkonto: 'Das Testkonto darf schon alles. Öffne die Einladung in einem anderen Browser.',
		'kein-zutritt': 'Dafür fehlt deinem Konto die Berechtigung.',
		'zweiter-faktor': 'Dafür musst du mit Passkey oder zweitem Faktor eingeloggt sein.',
		'zu-viele-einladungen': 'Du hast zu viele offene Einladungen. Zieh zuerst alte zurück.',
		'nicht-gefunden': 'Das gibt es nicht mehr, oder dein Konto darf es nicht. Lade die Seite neu.',
		'inzwischen-geaendert':
			'Jemand anderes hat das gerade geändert. Schließ das Fenster und schau dir den neuen Stand an.',
		'anfrage-offen':
			'Für diese Gruppe gibt es noch eine offene Anfrage. Beantworte sie zuerst unter „Anfragen“.',
		'schon-geschickt':
			'Das ist schon beim ersten Versuch angekommen, aber mit dem früheren Text. Zieh es zurück, wenn du es ändern willst.',
		geschlossen: 'Die Anmeldung ist schon beendet. Frag bitte die Leitung.',
		'einwilligung-fehlt': 'Ohne deine Einwilligung wird nichts gespeichert.',
		'kind-waehlen': 'Bitte wähle, um welches Kind es geht.',
		'zu-jung': 'Ein eigenes Konto gibt es erst ab 14 Jahren. Bis dahin machen das die Eltern.',
		'schon-verbunden': 'Dieses Mitglied hat schon ein eigenes Konto.',
		'letzter-ursprung':
			'Du bist der einzige Ursprungs-Admin. Gib die Rolle zuerst an jemand anderen weiter.',
		'uebergabe-offen': 'Es gibt schon einen offenen Antrag. Du findest ihn unter „Anfragen“.',
		'uebergabe-vorbei':
			'Dieser Antrag ist nicht mehr offen, oder du darfst das gerade nicht. Lade die Seite neu.',
		'konto-ungeschuetzt':
			'Diese Person braucht zuerst einen Passkey oder den zweiten Faktor. Das richtet sie selbst unter „Konto & Sicherheit“ ein.',
		'passkey-noetig':
			'Für dieses Konto gibt es schon einen Passkey. Bestätige damit statt mit dem Passwort.',
		'passkey-falsch': 'Dieser Passkey gilt hier nicht. Nimm einen anderen oder dein Passwort.',
		'passkey-neu': 'Das hat nicht geklappt. Bitte bestätige noch einmal, dass du es bist.',
		'passkey-abgebrochen':
			'Abgebrochen oder zu lange gewartet. Du kannst es gleich noch einmal versuchen.',
		'passkey-da': 'Für dieses Gerät gibt es schon einen Passkey.',
		'passkey-geraet':
			'Dein Gerät kann hier keinen Passkey verwenden. Schalte eine Bildschirmsperre ein oder nimm einen anderen Browser.',
		netz: 'Der Server ist gerade nicht erreichbar. Versuche es später noch einmal.',
		geraet: 'Dein Browser kann das Passwort nicht prüfen. Versuche es mit einem anderen Browser.'
	}[e.art];
}
