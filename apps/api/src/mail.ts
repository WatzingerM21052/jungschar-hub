import type { Context } from 'hono';
import type { Env } from './index';
import { alsBase64 } from './krypto';
import { alsHtml, alsText, logo, type Mail } from './mailVorlage';

/*
 * E-Mails über ein normales Mailkonto (Entscheidung 0057), verschlüsselt auf
 * Port 465. Ohne Nachverfolgung, das Aussehen steht in `mailVorlage.ts`.
 */
type Leitung = {
	readable: ReadableStream<Uint8Array>;
	writable: WritableStream<Uint8Array>;
	close(): Promise<void>;
};
export type Verbinden = () => Promise<Leitung>;

const SERVER = 'smtp.gmail.com';
const FRIST_MS = 15_000;
/** Gmail erlaubt 500 am Tag. Der Rest bleibt für Antworten von Hand. */
export const MAILS_JE_TAG = 300;

const verbinden: Verbinden = async () => {
	const { connect } = await import('cloudflare:sockets');
	return connect(
		{ hostname: SERVER, port: 465 },
		{ secureTransport: 'on', allowHalfOpen: false }
	) as unknown as Leitung;
};

export const mailAn = (env: Env): boolean => !!(env.MAIL_KONTO && env.MAIL_PASSWORT);

const bytes = (s: string) => new Uint8Array(new TextEncoder().encode(s));
const b64 = (s: string) => alsBase64(bytes(s));
/** Was hier durchgeht, kann weder einen Befehl noch eine Kopfzeile dazuschreiben. */
const sicher = (adresse: string) => /^[\w.!#$%&'*+/=?^`{|}~-]+@[a-z\d.-]+$/i.test(adresse);

/** Abgelehnt wird nur diese eine Adresse, der Versand selbst geht. */
class Empfaenger extends Error {}

const zeilen = (base64: string) => base64.match(/.{1,76}/g)!;
const textTeil = (art: string, inhalt: string) => [
	`Content-Type: text/${art}; charset=utf-8`,
	'Content-Transfer-Encoding: base64',
	'',
	...zeilen(b64(inhalt.replaceAll('\n', '\r\n')))
];

export function alsNachricht(von: string, m: Mail, app: string): string {
	const aussen = `a-${crypto.randomUUID()}`;
	const innen = `i-${crypto.randomUUID()}`;
	return [
		`From: Jungschar-Hub <${von}>`,
		`To: <${m.an}>`,
		`Subject: =?UTF-8?B?${b64(m.betreff)}?=`,
		`Date: ${new Date().toUTCString().replace('GMT', '+0000')}`,
		`Message-ID: <${crypto.randomUUID()}@${von.split('@')[1]}>`,
		'Auto-Submitted: auto-generated',
		'MIME-Version: 1.0',
		`Content-Type: multipart/related; type="multipart/alternative"; boundary="${aussen}"`,
		'',
		`--${aussen}`,
		`Content-Type: multipart/alternative; boundary="${innen}"`,
		'',
		`--${innen}`,
		...textTeil('plain', alsText(m, app)),
		`--${innen}`,
		...textTeil('html', alsHtml(m, app)),
		`--${innen}--`,
		`--${aussen}`,
		'Content-Type: image/png',
		'Content-Transfer-Encoding: base64',
		'Content-ID: <logo>',
		'Content-Disposition: inline; filename="logo.png"',
		'',
		...zeilen(logo),
		`--${aussen}--`,
		''
	].join('\r\n');
}

async function zustellen(env: Env, m: Mail): Promise<void> {
	const von = env.MAIL_KONTO!.trim();
	const leitung = await (env.MAIL_VERBINDEN ?? verbinden)();
	const lesen = leitung.readable.getReader();
	const schreiben = leitung.writable.getWriter();
	const text = new TextDecoder();
	let da = '';
	/** Liest eine Antwort. Mehrzeilige haben bis zur letzten Zeile einen Strich nach der Zahl. */
	async function antwort(erwartet: number, was: string): Promise<void> {
		for (;;) {
			const zeile = /^(?:\d{3}-[^\n]*\n)*(\d{3})(?: [^\n]*)?\r?\n/.exec(da);
			if (zeile) {
				da = da.slice(zeile[0].length);
				if (Number(zeile[1]) === erwartet) return;
				// Nur die Zahl: In der Antwort könnte die Adresse stehen.
				throw new (was === 'an' ? Empfaenger : Error)(`Mail ${was}: ${zeile[1]}`);
			}
			const { value, done } = await lesen.read();
			if (done) throw new Error(`Mail ${was}: Verbindung zu`);
			da += text.decode(value, { stream: true });
		}
	}
	const sag = (zeile: string) => schreiben.write(bytes(`${zeile}\r\n`));
	try {
		await antwort(220, 'Gruß');
		await sag('EHLO jungschar-hub');
		await antwort(250, 'EHLO');
		// Google zeigt das App-Passwort in Vierergruppen an.
		await sag(`AUTH PLAIN ${b64(`\0${von}\0${env.MAIL_PASSWORT!.replaceAll(/\s/g, '')}`)}`);
		await antwort(235, 'Anmeldung');
		await sag(`MAIL FROM:<${von}>`);
		await antwort(250, 'von');
		await sag(`RCPT TO:<${m.an}>`);
		await antwort(250, 'an');
		await sag('DATA');
		await antwort(354, 'DATA');
		await sag(`${alsNachricht(von, m, zurApp(env, ''))}\r\n.`);
		await antwort(250, 'Inhalt');
		await sag('QUIT').catch(() => {});
	} finally {
		await leitung.close().catch(() => {});
	}
}

const PLATZ = `INSERT INTO mail_tage (tag, anzahl) VALUES (?1, 1)
	ON CONFLICT (tag) DO UPDATE SET anzahl = anzahl + 1 WHERE anzahl < ${MAILS_JE_TAG}`;

/** Schickt eine E-Mail. Wirft nie: Scheitert sie, geht alles andere trotzdem weiter. */
export async function mailen(env: Env, m: Mail): Promise<boolean> {
	if (!mailAn(env) || !sicher(m.an) || !sicher(env.MAIL_KONTO!.trim())) return false;
	const db = env.DB;
	const tag = new Date().toISOString().slice(0, 10);
	let uhr: ReturnType<typeof setTimeout> | undefined;
	try {
		if (!(await db.prepare(PLATZ).bind(tag).run()).meta.changes) return false;
		await Promise.race([
			zustellen(env, m),
			new Promise((_, nein) => (uhr = setTimeout(() => nein(new Error('Mail: Frist')), FRIST_MS)))
		]);
		await db.prepare('DELETE FROM mail_stand').run();
		return true;
	} catch (fehler) {
		if (fehler instanceof Empfaenger) return false;
		console.error(String(fehler));
		await db
			.prepare('INSERT OR IGNORE INTO mail_stand (einzig, fehler_seit) VALUES (1, ?1)')
			.bind(Date.now())
			.run()
			.catch(() => {});
		return false;
	} finally {
		clearTimeout(uhr);
	}
}

/** Nach der Antwort weiterarbeiten. So verrät auch die Dauer nichts. Ohne Cloudflare läuft es einfach weiter. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function nebenbei(c: Context<any>, arbeit: Promise<unknown>): void {
	const still = arbeit.catch((e: unknown) => console.error(String(e)));
	try {
		c.executionCtx.waitUntil(still);
	} catch {
		// Tests und andere Server haben keinen `executionCtx`.
	}
}
export const ADRESSE = 'https://app.jungschar-hub.workers.dev';
/** Nie aus der Anfrage: Sonst könnte jemand einen Link auf eine fremde Seite verschicken lassen. */
export const zurApp = (env: Env, pfad: string): string => `${env.ADRESSE || ADRESSE}${pfad}`;
