import { jpegMasse, jpegPutzen } from './jpeg';
import { ERKENNUNG_KANTE } from '../../web/src/lib/verwaltung/erkennungsfoto';
import { PFEFFER_FASSUNG } from './konto';
import { FAMILIE, wer } from './kindrechte';
import { entschluesseln, verschluesseln } from './krypto';
import { daten, eingeloggt, kennung, protokoll, ungueltig, weg } from './mitKonto';
import { BETRIEB } from './rollen';
import { ELTERN_ZAEHLEN, IST_ADMIN, SELBST_ZAEHLT, zustimmungGilt } from './zustimmung';

/*
 * Foto zum Erkennen beim Abhaken (Prüfliste F5, Entscheidung 0037). Es kommt
 * nur von der Familie, gilt nur mit eigener Einwilligung, und nur die Leitung
 * einer Gruppe des Kindes sieht es. Admin und Verantwortliche sehen es nicht.
 */
export const ERKENNUNG_MAX = 150_000;

/** Der Schalter des Admins. Ohne ihn lässt sich nur löschen und widerrufen. */
export const ERKENNUNG_AN = `EXISTS (
	SELECT 1 FROM schalter WHERE raum = ?1 AND name = 'erkennung' AND an = 1)`;
const ERLAUBT = zustimmungGilt(
	(seite) =>
		`EXISTS (SELECT 1 FROM erkennung_zustimmungen ez WHERE ez.kind = k.id AND ez.seite = '${seite}')`
);
/** Bewusst nicht `LEITET`: Dort gehört die Verwaltung dazu. */
const LEITET_SELBST = `(?3 = 1 AND EXISTS (
	SELECT 1 FROM rollen r JOIN kind_gruppen kg ON kg.gruppe = r.gruppe
	WHERE r.zugang = ?2 AND r.art = 'gl' AND kg.kind = k.id))`;
const SICHTBAR = `(${ERKENNUNG_AN} AND k.raum = ?1 AND k.weg_am IS NULL AND k.status = 'aktiv'
	AND ${ERLAUBT} AND (${LEITET_SELBST} OR ${FAMILIE}))`;
/** SQL: Zeitpunkt des Fotos, wenn dieses Konto es sehen darf, sonst NULL. Ändert sich mit jedem neuen Foto. */
export const ERKENNUNG_FOTO = `(SELECT ef.am FROM erkennungsfotos ef WHERE ef.kind = k.id AND ${SICHTBAR})`;
/** SQL: wer schon eingeschaltet hat, nur für die Familie. */
export const ERKENNUNG_SEITEN = `(SELECT json_group_array(ez.seite) FROM erkennung_zustimmungen ez
	WHERE ez.kind = k.id AND ${FAMILIE})`;

export const erkennung = eingeloggt(ERKENNUNG_MAX + 5_000);

erkennung.post('/schalter', async (c) => {
	const d = await daten(c);
	if (typeof d.an !== 'boolean') return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`INSERT INTO schalter (raum, name, an) SELECT ?1, 'erkennung', ?5
			WHERE ?4 IS NOT NULL AND ?1 = '${BETRIEB}' AND ${IST_ADMIN}
			ON CONFLICT (raum, name) DO UPDATE SET an = excluded.an`
		).bind(...wer(c.get('ich')), d.an ? 1 : 0),
		protokoll(c, d.an ? 'erkennung-eingeschaltet' : 'erkennung-ausgeschaltet', '')
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** Jede Seite schaltet nur für sich, und nur wenn sie zählt. Ausschalten löscht das Foto (Auslöser in 0028). */
erkennung.post('/zustimmung', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	if (!id || typeof d.an !== 'boolean') return ungueltig(c);
	const db = c.env.DB;
	const darf = `k.id = ?5 AND ${FAMILIE} AND m.zugang = ?2
		AND CASE m.art WHEN 'selbst' THEN ${SELBST_ZAEHLT} ELSE ${ELTERN_ZAEHLEN} END`;
	const aus = `FROM kinder k JOIN kind_konten m ON m.kind = k.id WHERE ${darf}`;
	const werte = [...wer(c.get('ich')), id] as const;
	const [da] = await db.batch([
		db
			.prepare(`SELECT 1 ${aus} ${d.an ? `AND ${ERKENNUNG_AN}` : 'AND ?3 IS NOT NULL'}`)
			.bind(...werte),
		d.an
			? db
					.prepare(
						`INSERT OR IGNORE INTO erkennung_zustimmungen (kind, seite, am, von)
						SELECT k.id, m.art, ?6, ?2 ${aus} AND k.status = 'aktiv' AND ${ERKENNUNG_AN}`
					)
					.bind(...werte, Date.now())
			: db
					.prepare(
						`DELETE FROM erkennung_zustimmungen WHERE ?3 IS NOT NULL
							AND (kind, seite) IN (SELECT k.id, m.art ${aus})`
					)
					.bind(...werte),
		protokoll(c, 'foto-zustimmung', id)
	]);
	return da.results.length ? c.json({ ok: true }) : weg(c);
});

/** Hochladen, nur mit gültiger Einwilligung. Ein altes Foto wird ersetzt. */
erkennung.post('/foto/:id', async (c) => {
	const id = kennung(c.req.param('id'));
	if (!id) return ungueltig(c);
	const db = c.env.DB;
	const darf = `k.id = ?5 AND k.status = 'aktiv' AND ?3 IS NOT NULL AND ${FAMILIE}
		AND ${ERKENNUNG_AN} AND ${ERLAUBT}`;
	const werte = [...wer(c.get('ich')), id] as const;
	// Zuerst das Recht, dann erst die Datei lesen.
	if (
		!(await db
			.prepare(`SELECT 1 FROM kinder k WHERE ${darf}`)
			.bind(...werte)
			.first())
	)
		return weg(c);
	const datei = (await c.req.formData().catch(() => null))?.get('bild');
	const bild =
		datei instanceof File && datei.size <= ERKENNUNG_MAX
			? jpegPutzen(new Uint8Array(await datei.arrayBuffer()))
			: null;
	const masse = bild && jpegMasse(bild);
	if (!bild || !masse || masse.breite !== masse.hoehe || masse.breite > ERKENNUNG_KANTE)
		return ungueltig(c);
	const inhalt = await verschluesseln(c.get('pfeffer'), 'erkennungsfoto', id, bild);
	const [r] = await db.batch([
		db
			.prepare(
				`INSERT INTO erkennungsfotos (kind, inhalt, pfeffer, am, von)
				SELECT k.id, ?6, ?7, ?8, ?2 FROM kinder k WHERE ${darf}
				ON CONFLICT (kind) DO UPDATE SET inhalt = excluded.inhalt, pfeffer = excluded.pfeffer,
					am = excluded.am, von = excluded.von`
			)
			.bind(...werte, inhalt, PFEFFER_FASSUNG, Date.now()),
		protokoll(c, 'kind-bearbeitet', id)
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** Nur das Foto löschen, die Einwilligung bleibt. Geht auch, wenn der Schalter aus ist. */
erkennung.post('/loeschen', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`DELETE FROM erkennungsfotos WHERE kind = ?5 AND ?3 IS NOT NULL
				AND EXISTS (SELECT 1 FROM kinder k WHERE k.id = ?5 AND ${FAMILIE})`
		).bind(...wer(c.get('ich')), id),
		protokoll(c, 'kind-bearbeitet', id)
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

erkennung.get('/foto/:id', async (c) => {
	const id = kennung(c.req.param('id'));
	const f =
		id &&
		(await c.env.DB.prepare(
			`SELECT ef.inhalt FROM erkennungsfotos ef JOIN kinder k ON k.id = ef.kind
			WHERE k.id = ?5 AND ${SICHTBAR}`
		)
			.bind(...wer(c.get('ich')), id)
			.first<{ inhalt: string }>());
	if (!f) return weg(c);
	return c.body(await entschluesseln(c.get('pfeffer'), 'erkennungsfoto', id, f.inhalt), 200, {
		'Content-Type': 'image/jpeg',
		'Cache-Control': 'no-store',
		'Content-Security-Policy': "default-src 'none'; sandbox",
		'X-Content-Type-Options': 'nosniff'
	});
});
