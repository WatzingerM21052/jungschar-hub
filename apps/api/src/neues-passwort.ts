import { Hono, type Context } from 'hono';
import { anschluss, EINLADUNG, versuchen, zuruecknehmen } from './bremse';
import type { App } from './index';
import {
	bremsSchluessel,
	daten as datenAus,
	klein,
	mitPfeffer,
	PFEFFER_FASSUNG,
	pruefwert,
	SALZ_BYTES,
	SCHLUESSEL_BYTES,
	VERFAHREN,
	type MitPfeffer
} from './konto';
import { alsBase64, ausBase64, type Pfeffer } from './krypto';
import { mailen, nebenbei, zurApp } from './mail';

/*
 * Vergessenes Passwort (Entscheidung 0012): Der Admin erstellt einen Link, die
 * Person setzt damit selbst ein neues Passwort. Der Link loggt nicht ein, ein
 * eingeschalteter zweiter Faktor bleibt also nötig.
 */
export const LINK_MS = 24 * 60 * 60_000;

export const linkWert = async (pfeffer: Pfeffer, code: string) =>
	alsBase64(await pfeffer('passwort-link', code));

type Gefunden = { pruefwert: string; zugang: string; email: string };

/** Sucht hinter der Bremse. Unbekannt, abgelaufen und schon verwendet klingen gleich. */
async function suchen(c: Context<MitPfeffer>, code: unknown): Promise<Gefunden | Response> {
	const db = c.env.DB;
	const jetzt = Date.now();
	const ort = anschluss(c.req.header('CF-Connecting-IP'));
	const k = alsBase64(await c.get('pfeffer')('bremse', `passwort-link\n${ort}`));
	const warten = await versuchen(db, k, EINLADUNG, jetzt);
	if (warten) {
		const sekunden = Math.ceil(warten / 1000);
		return c.json({ fehler: 'warten', sekunden }, 429, { 'Retry-After': String(sekunden) });
	}
	const l =
		typeof code === 'string' && /^[\w-]{43}$/.test(code)
			? await db
					.prepare(
						`SELECT l.pruefwert, l.zugang, z.email FROM passwort_links l JOIN zugaenge z ON z.id = l.zugang
						WHERE l.pruefwert = ?1 AND l.bis > ?2`
					)
					.bind(await linkWert(c.get('pfeffer'), code), jetzt)
					.first<Gefunden>()
			: null;
	if (!l) return c.json({ fehler: 'link-ungueltig' }, 404);
	await zuruecknehmen(db, k);
	return l;
}

const daten = (c: Context<MitPfeffer>) => datenAus(c as unknown as Context<App>);

export const neuesPasswort = new Hono<MitPfeffer>();
neuesPasswort.use('*', klein, mitPfeffer);

/** Die E-Mail gehört dazu, damit der Passwortmanager das neue Passwort beim richtigen Konto speichert. */
neuesPasswort.post('/ansehen', async (c) => {
	const l = await suchen(c, (await daten(c)).code);
	return l instanceof Response ? l : c.json({ email: l.email });
});

neuesPasswort.post('/setzen', async (c) => {
	const d = await daten(c);
	const salz = ausBase64(d.salz, SALZ_BYTES);
	const schluessel = ausBase64(d.schluessel, SCHLUESSEL_BYTES);
	if (!salz || !schluessel) return c.json({ fehler: 'ungültig' }, 400);
	const l = await suchen(c, d.code);
	if (l instanceof Response) return l;
	const db = c.env.DB;
	const pfeffer = c.get('pfeffer');
	const wert = alsBase64(await pruefwert(pfeffer, l.zugang, schluessel));
	const { kontoOrt, konto } = await bremsSchluessel(c, l.email);
	// Alles hängt am Link: Kommen zwei gleichzeitig, setzt nur einer das Passwort.
	const gilt = 'EXISTS (SELECT 1 FROM passwort_links WHERE pruefwert = ?2 AND zugang = ?1)';
	const weg = (tabelle: string) =>
		db.prepare(`DELETE FROM ${tabelle} WHERE zugang = ?1 AND ${gilt}`).bind(l.zugang, l.pruefwert);
	const [gesetzt] = await db.batch([
		db
			.prepare(
				`UPDATE zugaenge SET salz = ?3, verfahren = ?4, pruefwert = ?5, pfeffer = ?6 WHERE id = ?1 AND ${gilt}`
			)
			.bind(
				l.zugang,
				l.pruefwert,
				alsBase64(salz),
				JSON.stringify(VERFAHREN),
				wert,
				PFEFFER_FASSUNG
			),
		weg('sitzungen'),
		weg('halbe_anmeldungen'),
		// Wer das Passwort vergessen hat, hat sich davor meist ausgebremst.
		db
			.prepare(`DELETE FROM fehlversuche WHERE schluessel IN (?3, ?4) AND ${gilt}`)
			.bind(l.zugang, l.pruefwert, kontoOrt, konto),
		db
			.prepare(
				`INSERT INTO konto_protokoll (id, raum, zugang, von, aktion, am)
				SELECT ?3, z.raum, z.id, l.von, 'link-verwendet', ?4
				FROM passwort_links l JOIN zugaenge z ON z.id = l.zugang WHERE l.pruefwert = ?2 AND z.id = ?1`
			)
			.bind(l.zugang, l.pruefwert, crypto.randomUUID(), Date.now()),
		db.prepare('DELETE FROM passwort_links WHERE pruefwert = ?1').bind(l.pruefwert)
	]);
	if (!gesetzt.meta.changes) return c.json({ fehler: 'link-ungueltig' }, 404);
	nebenbei(
		c,
		mailen(c.env, {
			an: l.email,
			betreff: 'Dein Passwort wurde geändert',
			text: 'Für dein Konto im Jungschar-Hub gilt ab jetzt ein neues Passwort. Alle Geräte wurden ausgeloggt.',
			knopf: { text: 'Einloggen', link: zurApp(c.env, '/einloggen') },
			fremd:
				'Warst du das nicht? Dann sag bitte gleich dem Admin eurer Jungschar Bescheid und vergib beim Einloggen über „Passwort vergessen?“ ein neues.'
		})
	);
	return c.json({ ok: true });
});
