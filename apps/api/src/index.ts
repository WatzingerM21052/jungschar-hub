import type { D1Database } from '@cloudflare/workers-types';
import { Hono, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import {
	formFehler,
	HOECHSTENS_ZEICHEN_JE_ANFRAGE,
	leeren,
	lesen,
	schreiben,
	type Aenderung
} from './testraum';

// Bewusst nur Hono-APIs verwenden: Das Backend soll auch außerhalb von
// Cloudflare laufen können (Entscheidung 0001, Plan B EU-Hoster).
// Die Datenbank kennt nur `testraum.ts`.
export type Env = {
	/** Erlaubte Herkunft des Frontends, mehrere mit Komma. */
	ALLOWED_ORIGIN: string;
	DB: D1Database;
	/** Geheimer Code für den Testraum (`wrangler secret put TESTCODE`). */
	TESTCODE?: string;
};
type App = { Bindings: Env; Variables: { raum: string } };

const CODE_MINDESTENS = 16;

const app = new Hono<App>();

app.use('/api/*', async (c, next) => {
	const erlaubt = c.env.ALLOWED_ORIGIN.split(',').map((x) => x.trim());
	// Kein Cookie: Der Code kommt als Kopfzeile, darum ohne `credentials`.
	const middleware = cors({
		origin: erlaubt,
		allowMethods: ['GET', 'POST'],
		allowHeaders: ['Authorization', 'Content-Type'],
		maxAge: 86_400
	});
	return middleware(c, next);
});
app.use('/api/*', async (c, next) => {
	await next();
	c.header('Cache-Control', 'no-store');
	c.header('X-Content-Type-Options', 'nosniff');
});

app.get('/api/status', (c) => c.json({ status: 'ok', version: '0.1.0' }));

const abdruck = async (text: string) =>
	new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));

/** Vergleicht über die Prüfsumme, damit die Dauer nichts über den Code verrät. */
async function gleich(a: string, b: string): Promise<boolean> {
	const [x, y] = await Promise.all([abdruck(a), abdruck(b)]);
	let anders = 0;
	for (let i = 0; i < x.length; i++) anders |= x[i] ^ y[i];
	return anders === 0;
}

/**
 * Wer darf in welchen Raum? Heute öffnet der Testcode den Raum `testdaten`.
 * Mit der Kontoverwaltung ergibt sich der Raum hier aus dem Konto.
 */
const zutritt: MiddlewareHandler<App> = async (c, next) => {
	const code = c.env.TESTCODE;
	if (!code || code.length < CODE_MINDESTENS) return c.json({ fehler: 'nicht-eingerichtet' }, 503);
	const kopfzeile = c.req.header('Authorization') ?? '';
	const eingabe = kopfzeile.startsWith('Bearer ') ? kopfzeile.slice(7) : '';
	if (!eingabe || !(await gleich(eingabe, code))) return c.json({ fehler: 'code-falsch' }, 401);
	c.set('raum', 'testdaten');
	return next();
};
app.use('/api/testraum', zutritt);
app.use('/api/testraum/*', zutritt);

const alsJson = (text: string, status = 200) =>
	new Response(text, { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

app.get('/api/testraum', async (c) => {
	const seit = Number(c.req.query('seit') ?? 0);
	if (!Number.isSafeInteger(seit) || seit < 0) return c.json({ fehler: 'seit ungültig' }, 400);
	const s = c.req.query('nachSammlung');
	const id = c.req.query('nachId');
	return alsJson(await lesen(c.env.DB, c.get('raum'), seit, s && id ? { s, id } : null));
});

app.post(
	'/api/testraum',
	bodyLimit({
		maxSize: HOECHSTENS_ZEICHEN_JE_ANFRAGE * 2,
		onError: (c) => c.json({ fehler: 'Anfrage zu groß' }, 413)
	}),
	async (c) => {
		const daten = await c.req
			.json<{ epoche?: unknown; aenderungen?: unknown }>()
			.catch(() => null);
		if (!daten || !Number.isSafeInteger(daten.epoche)) return c.json({ fehler: 'ungültig' }, 400);
		const fehler = formFehler(daten.aenderungen);
		if (fehler) return c.json({ fehler }, 400);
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

app.post('/api/testraum/zuruecksetzen', async (c) =>
	c.json(await leeren(c.env.DB, c.get('raum')))
);

app.onError((fehler, c) => {
	// Nur die Art ins Log, nie Inhalte.
	console.error(c.req.method, c.req.path, fehler.name);
	return c.json({ fehler: 'server' }, 500);
});

export default app;
