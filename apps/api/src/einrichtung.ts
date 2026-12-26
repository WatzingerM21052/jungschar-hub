import { Hono, type Context } from 'hono';
import { anschluss, EINLADUNG, versuchen, zuruecknehmen } from './bremse';
import { nameAus } from './einladungen';
import type { App } from './index';
import {
	daten as datenAus,
	emailForm,
	klein,
	mitPfeffer,
	PFEFFER_FASSUNG,
	pruefwert,
	SALZ_BYTES,
	SCHLUESSEL_BYTES,
	sitzungBeginnen,
	VERFAHREN,
	type MitPfeffer
} from './konto';
import { BETRIEB } from './rollen';
import { alsBase64, ausBase64 } from './krypto';

/*
 * Der erste Admin im echten Betrieb (Entscheidung 0014). Den Link erstellt
 * `werkzeuge/erster-admin.mjs` direkt in der Datenbank, die App kann das nicht.
 * Gibt es im echten Raum einen Admin, ist dieser Weg zu.
 */

/**
 * Ohne Pfeffer: Das Werkzeug kennt ihn nicht. Der Schlüssel hat 256 Bit Zufall,
 * aus dem Prüfwert lässt er sich nicht erraten. Gleich in `werkzeuge/erster-admin.mjs`.
 */
export async function einrichtungsWert(code: string): Promise<string> {
	const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`einrichtung\n${code}`));
	return alsBase64(new Uint8Array(b));
}
const GILT = `pruefwert = ?1 AND bis > ?2 AND NOT EXISTS (
	SELECT 1 FROM rollen r JOIN zugaenge z ON z.id = r.zugang WHERE z.raum = '${BETRIEB}' AND r.art = 'admin')`;

/** Sucht hinter der Bremse. Unbekannt, abgelaufen und „es gibt schon einen Admin“ klingen gleich. */
async function suchen(c: Context<MitPfeffer>, code: unknown): Promise<string | Response> {
	const db = c.env.DB;
	const jetzt = Date.now();
	const ort = anschluss(c.req.header('CF-Connecting-IP'));
	const k = alsBase64(await c.get('pfeffer')('bremse', `einrichtung\n${ort}`));
	const warten = await versuchen(db, k, EINLADUNG, jetzt);
	if (warten) {
		const sekunden = Math.ceil(warten / 1000);
		return c.json({ fehler: 'warten', sekunden }, 429, { 'Retry-After': String(sekunden) });
	}
	const wert =
		typeof code === 'string' && /^[\w-]{43}$/.test(code) ? await einrichtungsWert(code) : null;
	const da =
		wert && (await db.prepare(`SELECT 1 FROM einrichtung WHERE ${GILT}`).bind(wert, jetzt).first());
	if (!wert || !da) return c.json({ fehler: 'link-ungueltig' }, 404);
	await zuruecknehmen(db, k);
	return wert;
}
const daten = (c: Context<MitPfeffer>) => datenAus(c as unknown as Context<App>);

export const einrichtung = new Hono<MitPfeffer>();
einrichtung.use('*', klein, mitPfeffer);

einrichtung.post('/ansehen', async (c) => {
	const w = await suchen(c, (await daten(c)).code);
	return w instanceof Response ? w : c.json({ ok: true });
});

einrichtung.post('/anlegen', async (c) => {
	const d = await daten(c);
	const email = emailForm(d.email);
	const name = nameAus(d.name);
	const salz = ausBase64(d.salz, SALZ_BYTES);
	const schluessel = ausBase64(d.schluessel, SCHLUESSEL_BYTES);
	if (!email || !name || !salz || !schluessel) return c.json({ fehler: 'ungültig' }, 400);
	const w = await suchen(c, d.code);
	if (w instanceof Response) return w;
	const db = c.env.DB;
	const vergeben = () => db.prepare('SELECT 1 FROM zugaenge WHERE email = ?1').bind(email).first();
	if (await vergeben()) return c.json({ fehler: 'email-vergeben' }, 409);
	const jetzt = Date.now();
	const id = crypto.randomUUID();
	const wert = alsBase64(await pruefwert(c.get('pfeffer'), id, schluessel));
	try {
		// Ein Zug: Kommen zwei gleichzeitig, sieht der zweite schon den Admin.
		const [konto] = await db.batch([
			db
				.prepare(
					`INSERT INTO zugaenge (id, email, name, raum, salz, verfahren, pruefwert, pfeffer, erstellt)
					SELECT ?3, ?4, ?5, '${BETRIEB}', ?6, ?7, ?8, ?9, ?2 FROM einrichtung WHERE ${GILT}`
				)
				.bind(
					w,
					jetzt,
					id,
					email,
					name,
					alsBase64(salz),
					JSON.stringify(VERFAHREN),
					wert,
					PFEFFER_FASSUNG
				),
			db
				.prepare(
					"INSERT INTO rollen (zugang, art, erstellt, ursprung) SELECT id, 'admin', ?2, 1 FROM zugaenge WHERE id = ?1"
				)
				.bind(id, jetzt),
			// Auch ältere Links: Ab jetzt braucht sie niemand mehr.
			db
				.prepare('DELETE FROM einrichtung WHERE EXISTS (SELECT 1 FROM zugaenge WHERE id = ?1)')
				.bind(id)
		]);
		if (!konto.meta.changes) return c.json({ fehler: 'link-ungueltig' }, 404);
	} catch (fehler) {
		if (await vergeben()) return c.json({ fehler: 'email-vergeben' }, 409);
		throw fehler;
	}
	// Schwach: Adminrechte gelten erst mit Passkey oder zweitem Faktor.
	await sitzungBeginnen(c as unknown as Context<App>, id, false);
	return c.json({ email, testkonto: false });
});
