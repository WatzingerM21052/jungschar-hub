import { wechsel } from './wechsel';
import type { D1Database, R2Bucket } from '@cloudflare/workers-types';
import { Hono, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { GL_LIEST } from '../../web/src/lib/echt/glInhalte';
import konto, { bremse, zugangAus, type Zugang } from './konto';
import { einladung, leitung } from './einladungen';
import { elternansicht } from './elternansicht';
import { einrichtung } from './einrichtung';
import { abzeichen } from './abzeichen';
import { aktionen } from './aktionen';
import { fahrten } from './fahrten';
import { alben } from './alben';
import { anwesenheit } from './anwesenheit';
import { anhaenge } from './anhaenge';
import anbieter from './anbieter';
import { bilder } from './bilder';
import { feedback } from './feedback';
import { erkennung } from './erkennung';
import { filme } from './film';
import { fotos } from './fotos';
import { fundbuero } from './fundbuero';
import { galerie } from './galerie';
import { GL_DARF, glDarfSchreiben } from './inhalteRechte';
import { kalenderAbo, kalenderDatei } from './kalenderAbo';
import { kinder } from './kinder';
import { kueche } from './kueche';
import { mailWege } from './mailWege';
import type { Verbinden } from './mail';
import { minis } from './minis';
import { rezeptSeite } from './rezeptSeite';
import { wochenordnung } from './wochenordnung';
import { neuesPasswort } from './neues-passwort';
import { papierkorb } from './papierkorb';
import { post } from './post';
import { protokollWege } from './protokoll';
import { BETRIEB, istVerwaltung, rollenVon } from './rollen';
import {
	formFehler,
	HOECHSTENS_ZEICHEN_JE_ANFRAGE,
	leeren,
	lesen,
	NUR_INHALTE,
	schreiben,
	type Aenderung
} from './testraum';
import { push } from './push';
import { sicherung } from './sicherung';
import { stammblatt } from './stammblatt';
import { termine } from './termine';
import { umfragen } from './umfragen';
import { zusagen } from './zusagen';

// Bewusst nur Hono-APIs verwenden: Das Backend soll auch außerhalb von
// Cloudflare laufen können (Entscheidung 0001, Plan B EU-Hoster).
// Die Datenbank kennt nur `testraum.ts`.
export type Env = {
	/** Erlaubte Herkunft des Frontends, mehrere mit Komma. */
	ALLOWED_ORIGIN: string;
	DB: D1Database;
	/** Eigene Bilder (Entscheidung 0028), privat und in der EU. */
	DATEIEN?: R2Bucket;
	/** Geheimnis für die Passwörter: 32 zufällige Bytes in Base64 (Entscheidung 0007). */
	PFEFFER?: string;
	/** Schlüsselpaar für Nachrichten aufs Handy (Entscheidung 0055). Der erste Teil ist nicht geheim. */
	PUSH_SCHLUESSEL?: string;
	PUSH_GEHEIMNIS?: string;
	/** Mailkonto und sein App-Passwort (Entscheidung 0057). Ohne sie gibt es keine E-Mails. */
	MAIL_KONTO?: string;
	MAIL_PASSWORT?: string;
	/** Nur für Tests: statt der Verbindung zum Mailserver. */
	MAIL_VERBINDEN?: Verbinden;
	/** Adresse der App für Links in E-Mails. */
	ADRESSE?: string;
	/** Einloggen mit Google und GitHub (Entscheidung 0041). Fehlt etwas, gibt es den Anbieter nicht. */
	GOOGLE_ID?: string;
	GOOGLE_GEHEIMNIS?: string;
	GITHUB_ID?: string;
	/** Seite der Pfarre mit den Wochenordnungen (0042). Leer: nur Hochladen. */
	WOCHENORDNUNG?: string;
	GITHUB_GEHEIMNIS?: string;
	/** Grobe Bremse je Anschluss, bevor die Datenbank gefragt wird. */
	BREMSE?: { limit(o: { key: string }): Promise<{ success: boolean }> };
};
export type App = {
	Bindings: Env;
	/** `ansicht`: Diese Anfrage läuft als Beispielfamilie (Entscheidung 0031). */
	/** `gl`: Gruppenleitung ohne Verwaltung, für sie gilt `inhalteRechte.ts`. */
	Variables: { raum: string; ansicht?: Zugang; gl?: Zugang };
};

const app = new Hono<App>();

app.use('/api/*', async (c, next) => {
	const erlaubt = c.env.ALLOWED_ORIGIN.split(',').map((x) => x.trim());
	// Ohne `credentials`: Sitzungen gelten nur unter der eigenen Adresse.
	const middleware = cors({
		origin: erlaubt,
		allowMethods: ['GET', 'POST'],
		allowHeaders: ['Content-Type'],
		maxAge: 86_400
	});
	return middleware(c, next);
});
app.use('/api/*', async (c, next) => {
	await next();
	if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'no-store');
	c.header('X-Content-Type-Options', 'nosniff');
});

/**
 * Alles, was etwas ändert, muss von der eigenen App kommen. Browser schicken
 * `Origin` bei jedem POST mit, fremde Seiten können ihn nicht fälschen.
 */
app.use('/api/*', async (c, next) => {
	if (c.req.method === 'GET' || c.req.method === 'HEAD') return next();
	const von = c.req.header('Origin');
	const eigene = [new URL(c.req.url).origin, ...c.env.ALLOWED_ORIGIN.split(',')];
	if (!von || !eigene.map((x) => x.trim()).includes(von))
		return c.json({ fehler: 'herkunft' }, 403);
	return next();
});

// Vor allen Wegen: Kein Weg kann vergessen, danach zu fragen.
app.use('/api/*', elternansicht);

app.get('/api/status', (c) => c.json({ status: 'ok', version: '0.1.0' }));

/** Wer darf in welchen Raum? Das ergibt sich nur aus dem Konto der Sitzung (Entscheidung 0013). */
const zutritt: MiddlewareHandler<App> = async (c, next) => {
	const zugang = await zugangAus(c);
	if (!zugang) return c.json({ fehler: 'ausgeloggt' }, 401);
	// Der Testraum kennt keine Rechte: Alle anderen Konten bleiben draußen (Entscheidung 0010).
	if (!zugang.testkonto) return c.json({ fehler: 'kein-zutritt' }, 403);
	c.set('raum', zugang.raum);
	return next();
};
app.use('/api/konto/*', bremse);
app.route('/api/konto', konto);
app.use('/api/anbieter/*', bremse);
app.route('/api/anbieter', anbieter);
app.use('/api/einladung/*', bremse);
app.route('/api/einladung', einladung);
app.use('/api/neues-passwort/*', bremse);
app.route('/api/neues-passwort', neuesPasswort);
app.use('/api/mail/*', bremse);
app.route('/api/mail', mailWege);
app.use('/api/einrichtung/*', bremse);
app.route('/api/einrichtung', einrichtung);
app.use('/api/leitung/*', bremse);
app.route('/api/leitung', leitung);
app.use('/api/kinder/*', bremse);
app.route('/api/kinder', kinder);
app.use('/api/stammblatt/*', bremse);
app.route('/api/stammblatt', stammblatt);
app.use('/api/wechsel/*', bremse);
app.route('/api/wechsel', wechsel);
app.use('/api/aktionen/*', bremse);
app.route('/api/aktionen', aktionen);
app.use('/api/fahrten/*', bremse);
app.route('/api/fahrten', fahrten);
app.use('/api/umfragen/*', bremse);
app.route('/api/umfragen', umfragen);
app.use('/api/termine/*', bremse);
app.route('/api/termine', termine);
// Ohne Login: Kalender-Programme holen die Datei selbst, der Link ist das Geheimnis (0048).
app.get('/api/kalender-abo/datei/:datei', kalenderDatei);
app.use('/api/kalender-abo/*', bremse);
app.route('/api/kalender-abo', kalenderAbo);
app.use('/api/kueche/*', bremse);
app.route('/api/kueche', kueche);
app.use('/api/anwesenheit/*', bremse);
app.route('/api/anwesenheit', anwesenheit);
app.use('/api/abzeichen/*', bremse);
app.route('/api/abzeichen', abzeichen);

app.use('/api/feedback/*', bremse);
app.route('/api/feedback', feedback);
app.use('/api/protokoll/*', bremse);
app.route('/api/protokoll', protokollWege);
app.use('/api/papierkorb/*', bremse);
app.route('/api/papierkorb', papierkorb);
app.route('/api/push', push);
app.route('/api/sicherung', sicherung);
app.use('/api/post/*', bremse);
app.route('/api/post', post);
app.use('/api/zusagen/*', bremse);
app.route('/api/zusagen', zusagen);

app.use('/api/minis/*', bremse);
app.use('/api/wochenordnung/*', bremse);
app.use('/api/rezept-seite/*', bremse);
app.route('/api/minis', minis);
app.route('/api/wochenordnung', wochenordnung);
app.route('/api/rezept-seite', rezeptSeite);

app.use('/api/fundbuero/*', bremse);
app.route('/api/fundbuero', fundbuero);

app.use('/api/bilder/*', bremse);
app.route('/api/bilder', bilder);

app.use('/api/galerie/*', bremse);
app.route('/api/galerie', galerie);

// Ohne Konto: nur öffentliche Alben.
app.use('/api/alben/*', bremse);
app.route('/api/alben', alben);

app.use('/api/fotos/*', bremse);
app.route('/api/fotos', fotos);
app.use('/api/filme/*', bremse);
app.route('/api/filme', filme);
/** Foto zum Erkennen beim Abhaken (Entscheidung 0037). */
app.route('/api/erkennung', erkennung);

app.use('/api/anhaenge/*', bremse);
app.route('/api/anhaenge', anhaenge);

app.use('/api/testraum', zutritt);
app.use('/api/testraum/*', zutritt);

/** Inhalte des echten Betriebs: für die Verwaltung ganz (0015), für Gruppenleitungen zum Teil (0036). */
app.use('/api/inhalte', async (c, next) => {
	const zugang = await zugangAus(c);
	if (!zugang) return c.json({ fehler: 'ausgeloggt' }, 401);
	if (zugang.raum !== BETRIEB || zugang.testkonto || !zugang.stark)
		return c.json({ fehler: 'kein-zutritt' }, 403);
	const rollen = await rollenVon(c.env.DB, zugang.id);
	if (!istVerwaltung(rollen)) {
		if (!rollen.some((r) => r.art === 'gl')) return c.json({ fehler: 'kein-zutritt' }, 403);
		c.set('gl', zugang);
	}
	c.set('raum', zugang.raum);
	return next();
});

const alsJson = (text: string, status = 200) =>
	new Response(text, {
		status,
		headers: { 'Content-Type': 'application/json; charset=utf-8' }
	});

app.on('GET', ['/api/testraum', '/api/inhalte'], async (c) => {
	const seit = Number(c.req.query('seit') ?? 0);
	if (!Number.isSafeInteger(seit) || seit < 0) return c.json({ fehler: 'seit ungültig' }, 400);
	const s = c.req.query('nachSammlung');
	const id = c.req.query('nachId');
	return alsJson(
		await lesen(
			c.env.DB,
			c.get('raum'),
			seit,
			s && id ? { s, id } : null,
			c.get('gl') ? GL_LIEST : null
		)
	);
});

app.on(
	'POST',
	['/api/testraum', '/api/inhalte'],
	bodyLimit({
		maxSize: HOECHSTENS_ZEICHEN_JE_ANFRAGE * 2,
		onError: (c) => c.json({ fehler: 'Anfrage zu groß' }, 413)
	}),
	async (c) => {
		const daten = await c.req.json<{ epoche?: unknown; aenderungen?: unknown }>().catch(() => null);
		if (!daten || !Number.isSafeInteger(daten.epoche)) return c.json({ fehler: 'ungültig' }, 400);
		const gl = c.get('gl');
		const erlaubt = gl ? GL_DARF : c.get('raum') === BETRIEB ? NUR_INHALTE : undefined;
		const fehler = formFehler(daten.aenderungen, erlaubt);
		if (fehler) return c.json({ fehler }, 400);
		// 400 wie bei einem falschen Datensatz: Die App teilt das Paket und schickt den Rest trotzdem.
		if (gl && !(await glDarfSchreiben(c.env.DB, gl, daten.aenderungen as Aenderung[])))
			return c.json({ fehler: 'nicht erlaubt' }, 400);
		const e = await schreiben(
			c.env.DB,
			c.get('raum'),
			daten.epoche as number,
			daten.aenderungen as Aenderung[]
		);
		if (e.art === 'epoche') return c.json({ fehler: 'zurueckgesetzt', epoche: e.epoche }, 409);
		return alsJson(`{"stand":${e.stand},"epoche":${e.epoche},"abgelehnt":${e.abgelehnt}}`);
	}
);

app.post('/api/testraum/zuruecksetzen', async (c) => c.json(await leeren(c.env.DB, c.get('raum'))));

app.onError((fehler, c) => {
	// Nur die Art ins Log, nie Inhalte und nie den Link eines Kalender-Abos.
	console.error(c.req.method, c.req.path.replace(/(\/datei\/).+/, '$1…'), fehler.name);
	return c.json({ fehler: 'server' }, 500);
});

export default app;
