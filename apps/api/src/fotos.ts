import type { D1Database, R2Bucket } from '@cloudflare/workers-types';
import { ANFRAGE_MS } from './aufraeumen';
import { GROSS_MAX, KLEIN_MAX, teil } from './bilder';
import { FILM_MAX, FILM_SEKUNDEN, filmAusliefern, filmSchluessel } from './film';
import { SIEHT } from './galerie';
import { jpegMasse } from './jpeg';
import { IST_LEITUNG, LEITET, wer } from './kindrechte';
import { ablegen, ABGEBROCHEN_MS, ausliefern, KENNUNG, passtNoch } from './lager';
import { daten, eingeloggt, kennung, protokoll, text, ungueltig, weg, type C } from './mitKonto';
import { BETRIEB } from './rollen';
import { FOTO_SICHTBAR, FOTOS_AN, IST_ADMIN, WIRKSAM, WIRKSAM_HIER } from './zustimmung';

/*
 * Fotos in Alben (Entscheidung 0029). Familien bekommen ein Foto nur, wenn der
 * Schalter an ist, es freigegeben wurde und jedes markierte Kind eine gültige
 * Zustimmung hat. Geprüft wird bei jedem Abruf, ein Widerruf wirkt also sofort.
 */
export const FOTO_TEXT_MAX = 120;
/** Reicht für ein Lager und hält eine Anfrage klein. */
export const JE_ALBUM = 500;
/** Mal drei Dateien: R2 löscht höchstens 1000 auf einmal. */
const JE_NACHT = 300;
const JE_ANFRAGE = 100;
const GROESSEN = ['klein', 'gross'] as const;
const schluessel = (id: string, g: string) => `fotos/${id}/${g}.jpg`;

/** Das Album zum Foto `f` gibt es, und dieses Konto sieht es. */
const IM_ALBUM = `EXISTS (SELECT 1 FROM alben al WHERE al.id = f.album AND al.raum = ?1
	AND al.weg_am IS NULL AND ${SIEHT})`;
const DARF_SEHEN = `(f.raum = ?1 AND f.fertig = 1 AND f.weg_am IS NULL AND ${IM_ALBUM}
	AND (${IST_LEITUNG} OR ${FOTO_SICHTBAR}))`;
/** Freigeben darf jede andere Leitung, ein Admin auch eigene Fotos. */
const DARF_FREIGEBEN = `(${IST_LEITUNG} AND (${IST_ADMIN} OR f.von IS NOT ?2))`;

export const fotos = eingeloggt(GROSS_MAX + KLEIN_MAX + 10_000);

const ids = (x: unknown): string | null =>
	Array.isArray(x) && x.length > 0 && x.length <= JE_ANFRAGE && x.every((i) => KENNUNG.test(i))
		? JSON.stringify(x)
		: null;

/** Der Schalter: nur Admins. */
fotos.post('/schalter', async (c) => {
	const d = await daten(c);
	if (typeof d.an !== 'boolean') return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`INSERT INTO schalter (raum, name, an) SELECT ?1, 'fotos', ?5
			WHERE ?4 IS NOT NULL AND ?1 = '${BETRIEB}' AND ${IST_ADMIN}
			ON CONFLICT (raum, name) DO UPDATE SET an = excluded.an`
		).bind(...wer(c.get('ich')), d.an ? 1 : 0),
		protokoll(c, d.an ? 'fotos-eingeschaltet' : 'fotos-ausgeschaltet', '')
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** Alle Fotos eines Albums. Wer markiert ist und wer hochgeladen hat, erfährt nur die Leitung. */
fotos.get('/album/:id', async (c) => {
	const album = kennung(c.req.param('id'));
	if (!album) return weg(c);
	const werte = [...wer(c.get('ich')), album] as const;
	const db = c.env.DB;
	const [da, liste, markiert] = await db.batch<Record<string, unknown>>([
		db
			.prepare(
				`SELECT ${IST_LEITUNG} AS leitung FROM alben al
				WHERE al.id = ?5 AND al.raum = ?1 AND al.weg_am IS NULL AND ${SIEHT}`
			)
			.bind(...werte),
		db
			.prepare(
				`SELECT f.id, f.breite, f.hoehe, f.text, f.sekunden, f.frei_am IS NOT NULL AS frei,
					${FOTO_SICHTBAR} AS sichtbar, ${DARF_FREIGEBEN} AS darfFreigeben
				FROM fotos f WHERE f.album = ?5 AND ${DARF_SEHEN} ORDER BY f.erstellt, f.id`
			)
			.bind(...werte),
		// Namen nur von Kindern, die diese Leitung ohnehin sieht.
		db
			.prepare(
				`SELECT x.foto, k.id AS kind, k.vorname || ' ' || k.nachname AS name, ${WIRKSAM_HIER} AS erlaubt
				FROM foto_kinder x JOIN fotos f ON f.id = x.foto JOIN kinder k ON k.id = x.kind
				WHERE f.album = ?5 AND f.raum = ?1 AND ${IST_LEITUNG} AND ${LEITET} ORDER BY name`
			)
			.bind(...werte)
	]);
	if (!da.results[0]) return weg(c);
	const leitung = !!da.results[0].leitung;
	return c.json({
		fotos: liste.results.map(({ frei, sichtbar, darfFreigeben, ...f }) =>
			leitung
				? {
						...f,
						frei: !!frei,
						sichtbar: !!sichtbar,
						darfFreigeben: !!darfFreigeben,
						kinder: markiert.results
							.filter((m) => m.foto === f.id)
							.map((m) => ({ id: m.kind, name: m.name, erlaubt: !!m.erlaubt }))
					}
				: f
		)
	});
});

/** Wen diese Leitung markieren kann, mit Zustimmung und Anmerkung der Familie. */
fotos.get('/kinder', async (c) => {
	const r = await c.env.DB.prepare(
		`SELECT k.id, k.vorname || ' ' || k.nachname AS name, ${WIRKSAM} AS erlaubt,
			(SELECT group_concat(z.anmerkung, ' · ') FROM foto_zustimmungen z
				WHERE z.kind = k.id AND z.zugestimmt = 1 AND z.anmerkung <> '') AS anmerkung
		FROM kinder k WHERE k.status = 'aktiv' AND ${LEITET} ORDER BY k.vorname, k.nachname, k.id`
	)
		.bind(...wer(c.get('ich')))
		.all<Record<string, unknown>>();
	return c.json({
		kinder: r.results.map((k) => ({ ...k, erlaubt: !!k.erlaubt }))
	});
});

/** Ein Foto freigeben oder die Freigabe zurücknehmen, auch mehrere auf einmal. */
fotos.post('/freigeben', async (c) => {
	const d = await daten(c);
	const welche = ids(d.fotos);
	if (!welche || typeof d.frei !== 'boolean') return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`UPDATE fotos AS f SET frei_am = CASE WHEN ?6 = 1 THEN ?7 END, frei_von = CASE WHEN ?6 = 1 THEN ?2 END
			WHERE f.id IN (SELECT value FROM json_each(?5)) AND f.raum = ?1 AND f.fertig = 1
				AND f.weg_am IS NULL AND ?4 IS NOT NULL
				AND (f.frei_am IS NULL) = (?6 = 1)
				AND CASE WHEN ?6 = 1 THEN ${DARF_FREIGEBEN} ELSE ${IST_LEITUNG} END`
		).bind(...wer(c.get('ich')), welche, d.frei ? 1 : 0, Date.now()),
		protokoll(c, d.frei ? 'fotos-freigegeben' : 'fotos-freigabe-zurueck', '')
	]);
	return r.meta.changes ? c.json({ ok: true, anzahl: r.meta.changes }) : weg(c);
});

/**
 * Bildunterschrift und wer zu erkennen ist. Markierungen von Kindern, die
 * diese Leitung nicht sieht, bleiben stehen.
 */
fotos.post('/bearbeiten', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	const t = text(d.text, FOTO_TEXT_MAX);
	const kinder = d.kinder as unknown[];
	if (!id || t === null || !Array.isArray(kinder) || kinder.length > 60 || !kinder.every(kennung))
		return ungueltig(c);
	const werte = [...wer(c.get('ich')), id] as const;
	const db = c.env.DB;
	const da = `EXISTS (SELECT 1 FROM fotos f WHERE f.id = ?5 AND f.raum = ?1 AND f.weg_am IS NULL)
		AND ${IST_LEITUNG}`;
	const [r] = await db.batch([
		db
			.prepare(`UPDATE fotos SET text = ?6 WHERE id = ?5 AND ?4 IS NOT NULL AND ${da}`)
			.bind(...werte, t),
		db
			.prepare(
				`DELETE FROM foto_kinder WHERE foto = ?5 AND ${da}
					AND kind NOT IN (SELECT value FROM json_each(?6))
					AND EXISTS (SELECT 1 FROM kinder k WHERE k.id = foto_kinder.kind AND ${LEITET})`
			)
			.bind(...werte, JSON.stringify(kinder)),
		db
			.prepare(
				`INSERT INTO foto_kinder (foto, kind) SELECT ?5, k.id FROM kinder k
				WHERE k.id IN (SELECT value FROM json_each(?6)) AND ${LEITET} AND ${da}
				ON CONFLICT DO NOTHING`
			)
			.bind(...werte, JSON.stringify(kinder))
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** Löschen und zurückholen. */
fotos.post('/weg', async (c) => {
	const d = await daten(c);
	const welche = ids(d.fotos);
	if (!welche || typeof d.weg !== 'boolean') return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`UPDATE fotos SET weg_am = CASE WHEN ?6 = 1 THEN ?7 END
			WHERE id IN (SELECT value FROM json_each(?5)) AND raum = ?1
				AND (weg_am IS NULL) = (?6 = 1) AND ?4 IS NOT NULL AND ${IST_LEITUNG}`
		).bind(...wer(c.get('ich')), welche, d.weg ? 1 : 0, Date.now()),
		protokoll(c, d.weg ? 'fotos-geloescht' : 'fotos-zurueckgeholt', '')
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

const DARF_LADEN = `(${IST_LEITUNG} AND ${FOTOS_AN} AND EXISTS (
	SELECT 1 FROM alben al WHERE al.id = ?5 AND al.raum = ?1 AND al.weg_am IS NULL))`;

fotos.post('/:id', async (c: C) => {
	const ich = c.get('ich');
	const id = String(c.req.param('id'));
	const album = kennung(c.req.query('album'));
	const lager = c.env.DATEIEN;
	// Ein Video kündigt seinen Film an, der kommt gleich danach (`film.ts`).
	const film = Number(c.req.query('film') ?? 0);
	const sekunden = Number(c.req.query('sekunden') ?? 0);
	const passt = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max;
	if (!passt(film, FILM_MAX) || !passt(sekunden, FILM_SEKUNDEN) || film > 0 !== sekunden > 0)
		return ungueltig(c);
	if (!KENNUNG.test(id) || !album) return ungueltig(c);
	if (ich.raum !== BETRIEB) return weg(c);
	if (!lager) return c.json({ fehler: 'nicht-eingerichtet' }, 503);
	const db = c.env.DB;
	// Zuerst das Recht, dann erst die Datei lesen.
	const darf = await db
		.prepare(
			`SELECT (SELECT count(*) FROM fotos WHERE album = ?5 AND id <> ?6) AS n
			WHERE ?4 IS NOT NULL AND ${DARF_LADEN}`
		)
		.bind(...wer(ich), album, id)
		.first<{ n: number }>();
	if (!darf) return weg(c);
	if (darf.n >= JE_ALBUM) return c.json({ fehler: 'voll' }, 409);
	const form = await c.req.formData().catch(() => null);
	const unterschrift = text(form?.get('text') ?? '', FOTO_TEXT_MAX);
	const gross = await teil(form?.get('gross'), GROSS_MAX);
	const klein = await teil(form?.get('klein'), KLEIN_MAX);
	const masse = gross && jpegMasse(gross);
	if (!gross || !klein || !masse || unterschrift === null) return ungueltig(c);
	return ablegen(
		c,
		lager,
		'fotos',
		id,
		db
			.prepare(
				`INSERT INTO fotos (id, raum, album, von, bytes, breite, hoehe, text, erstellt, film, sekunden)
				SELECT ?6, ?1, ?5, ?2, ?7, ?8, ?9, ?10, ?11, ?12, ?13
				WHERE ?4 IS NOT NULL AND ${DARF_LADEN} AND ${passtNoch('?7')}
				ON CONFLICT (id) DO NOTHING`
			)
			.bind(
				...wer(ich),
				album,
				id,
				gross.length + klein.length + film,
				masse.breite,
				masse.hoehe,
				unterschrift,
				Date.now(),
				film,
				sekunden
			),
		[
			{ schluessel: schluessel(id, 'gross'), inhalt: gross, typ: 'image/jpeg' },
			{ schluessel: schluessel(id, 'klein'), inhalt: klein, typ: 'image/jpeg' }
		],
		film
	);
});

fotos.get('/:id/:groesse', async (c) => {
	const { id, groesse } = c.req.param();
	const bild = (GROESSEN as readonly string[]).includes(groesse);
	if (!KENNUNG.test(id) || (!bild && groesse !== 'film')) return weg(c);
	const da = await c.env.DB.prepare(`SELECT f.film FROM fotos f WHERE f.id = ?5 AND ${DARF_SEHEN}`)
		.bind(...wer(c.get('ich')), id)
		.first<{ film: number }>();
	if (da?.film && !bild) return filmAusliefern(c, id, da.film);
	return da && bild ? ausliefern(c, schluessel(id, groesse), { typ: 'image/jpeg' }) : weg(c);
});

/** Gelöschtes nach 30 Tagen, auch mit dem Album, und Abgebrochenes. Zuerst die Dateien, dann die Zeilen. */
export async function alteFotosLoeschen(
	db: D1Database,
	lager: Pick<R2Bucket, 'delete'> | undefined,
	jetzt = Date.now()
): Promise<void> {
	if (!lager) return;
	const alt = await db
		.prepare(
			`SELECT f.id FROM fotos f JOIN alben al ON al.id = f.album
			WHERE f.weg_am <= ?1 OR al.weg_am <= ?1 OR (f.fertig = 0 AND f.erstellt <= ?2)
			LIMIT ${JE_NACHT}`
		)
		.bind(jetzt - ANFRAGE_MS, jetzt - ABGEBROCHEN_MS)
		.all<{ id: string }>();
	if (!alt.results.length) return;
	const liste = alt.results.map((x) => x.id);
	await lager.delete(
		liste.flatMap((id) => [...GROESSEN.map((g) => schluessel(id, g)), filmSchluessel(id)])
	);
	await db
		.prepare('DELETE FROM fotos WHERE id IN (SELECT value FROM json_each(?1))')
		.bind(JSON.stringify(liste))
		.run();
}
