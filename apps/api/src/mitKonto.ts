import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { App } from './index';
import { daten as datenAus, mitPfeffer, zugangAus, type MitPfeffer, type Zugang } from './konto';

/* Gemeinsames Gerüst für alles, was mit Kindern zu tun hat: eingeloggt, klein, mit Protokoll. */
export type MitIch = MitPfeffer & { Variables: { ich: Zugang } };
export type C = Context<MitIch>;
export const daten = (c: C) => datenAus(c as unknown as Context<App>);
/** „Gibt es nicht“ und „darfst du nicht“ klingen gleich. */
export const weg = (c: C) => c.json({ fehler: 'nicht-gefunden' }, 404);
export const ungueltig = (c: C) => c.json({ fehler: 'ungültig' }, 400);

const KENNUNG_MAX = 300;
/** So viele Kinder passen in eine Anfrage. Dieselbe Zahl steht in der App (`KINDER_JE_ANFRAGE`). */
export const KINDER_JE_ANFRAGE = 150;
export const kennung = (x: unknown): string | null =>
	typeof x === 'string' && !!x && x.length <= KENNUNG_MAX ? x : null;
export const kennungen = (x: unknown): string[] | null =>
	Array.isArray(x) && x.length > 0 && x.length <= KINDER_JE_ANFRAGE && x.every(kennung)
		? (x as string[])
		: null;

/** Getrimmter Text, `null` wenn es keiner ist oder er zu lang ist. */
export const text = (x: unknown, max: number): string | null => {
	const t = typeof x === 'string' ? x.trim() : null;
	return t !== null && t.length <= max ? t : null;
};
/** Ein Tag, den es wirklich gibt, als JJJJ-MM-TT. */
export const istTag = (x: unknown): x is string =>
	typeof x === 'string' &&
	/^\d{4}-\d{2}-\d{2}$/.test(x) &&
	new Date(`${x}T12:00Z`).toJSON()?.slice(0, 10) === x;

/** Neue Wege, die nur mit Login gehen; das Konto steht in `c.get('ich')`. */
export function eingeloggt(maxBytes = 8_000) {
	const wege = new Hono<MitIch>();
	wege.use(
		'*',
		bodyLimit({
			maxSize: maxBytes,
			onError: (c) => c.json({ fehler: 'ungültig' }, 413)
		}),
		mitPfeffer,
		async (c, next) => {
			const ich = await zugangAus(c as unknown as Context<App>);
			if (!ich) return c.json({ fehler: 'ausgeloggt' }, 401);
			c.set('ich', ich);
			return next();
		}
	);
	return wege;
}

/** Eintrag ins Protokoll, sofern der Schritt davor im selben Zug etwas geändert hat. */
export const protokoll = (
	c: C,
	aktion: string,
	kind: string,
	{ nurNachAenderung = true, aktionId = '', gruppe = '' } = {}
) =>
	c.env.DB.prepare(
		`INSERT INTO zugriffe (id, raum, zugang, aktion, kind, am, aktion_id, gruppe)
		SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8 ${nurNachAenderung ? 'WHERE changes() > 0' : ''}`
	).bind(
		crypto.randomUUID(),
		c.get('ich').raum,
		c.get('ich').id,
		aktion,
		kind,
		Date.now(),
		aktionId,
		gruppe
	);
