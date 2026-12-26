import { FAMILIE, LEITET, leitetGruppe, VERWALTUNG, wer } from './kindrechte';
import { daten, eingeloggt, kennung, kennungen, protokoll, ungueltig, weg } from './mitKonto';

/*
 * Elternbriefe und Infos (Entscheidung 0019). Sie gehen immer an ganze Gruppen,
 * nie an einzelne Kinder. Wer sie bekommt, bestimmt nur der Server über die
 * verbundenen Kinder. Verschickt ist verschickt: Man kann nur noch zurückziehen.
 */
export const TITEL_MAX = 200;
/** Ein Brief kommt mit allem, was er zum Anzeigen braucht (Packliste, Termine …). */
export const INHALT_MAX = 60_000;

/** `p` ist die Post. Familien lesen, was an eine Gruppe ihrer aktiven Kinder ging. Briefe nur Eltern. */
const BEKOMMT = `(p.raum = ?1 AND p.zurueck_am IS NULL AND EXISTS (
	SELECT 1 FROM post_gruppen pg JOIN kind_gruppen kg ON kg.gruppe = pg.gruppe
	JOIN kinder k ON k.id = kg.kind AND k.status = 'aktiv'
	JOIN kind_konten e ON e.kind = k.id AND e.zugang = ?2
	WHERE pg.post = p.id AND (p.art = 'info' OR e.art = 'eltern') AND ${FAMILIE}))`;
/** Leitet mindestens eine Empfängergruppe: darf mitlesen. */
const LIEST_MIT = `(p.raum = ?1 AND EXISTS (
	SELECT 1 FROM post_gruppen pg WHERE pg.post = p.id AND ${leitetGruppe('pg.gruppe')}))`;
/** Leitet jede Empfängergruppe: darf zurückziehen. */
const LEITET_ALLE = `(${LIEST_MIT} AND NOT EXISTS (
	SELECT 1 FROM post_gruppen pg WHERE pg.post = p.id AND NOT ${leitetGruppe('pg.gruppe')}))`;

export const post = eingeloggt(INHALT_MAX * 2 + 8_000);

/** Alles, was dieses Konto lesen darf, neueste zuerst. Briefe ohne Inhalt, den holt `/lesen`. */
post.get('/', async (c) => {
	const r = await c.env.DB.prepare(
		`SELECT * FROM (
			SELECT p.id, p.art, p.titel, p.von, p.am, p.zurueck_am AS zurueck, p.zurueck_von AS zurueckVon,
				CASE p.art WHEN 'info' THEN p.inhalt END AS inhalt,
				(SELECT json_group_array(pg.gruppe) FROM post_gruppen pg WHERE pg.post = p.id) AS gruppen,
				p.zugang = ?2 AS eigene, ${BEKOMMT} AS bekommt, ${LIEST_MIT} AS leitung,
				EXISTS (SELECT 1 FROM post_gelesen l WHERE l.post = p.id AND l.zugang = ?2) AS gelesen
			FROM post p WHERE p.raum = ?1
		) WHERE bekommt OR leitung ORDER BY am DESC, id`
	)
		.bind(...wer(c.get('ich')))
		.all<Record<string, unknown>>();
	return c.json({
		post: r.results.map(({ inhalt, ...p }) => ({
			...p,
			...(inhalt ? { inhalt: JSON.parse(inhalt as string) as object } : {}),
			gruppen: JSON.parse(p.gruppen as string) as string[],
			eigene: !!p.eigene,
			bekommt: !!p.bekommt,
			leitung: !!p.leitung,
			gelesen: !!p.gelesen
		}))
	});
});

post.post('/lesen', async (c) => {
	const id = kennung((await daten(c)).post);
	if (!id) return ungueltig(c);
	const p = await c.env.DB.prepare(
		`SELECT p.inhalt FROM post p WHERE p.id = ?5 AND (${BEKOMMT} OR ${LIEST_MIT})`
	)
		.bind(...wer(c.get('ich')), id)
		.first<string>('inhalt');
	return p ? c.json({ inhalt: JSON.parse(p) as object }) : weg(c);
});

/**
 * Schickt an Gruppen, die man alle leitet. Briefe schreibt nur die Verwaltung.
 * Die Kennung kommt von der App: Ein zweiter Versuch nach einem Netzfehler
 * schickt nichts doppelt.
 */
post.post('/schicken', async (c) => {
	const d = await daten(c);
	const [id, gruppen] = [kennung(d.id), kennungen(d.gruppen)];
	const titel = typeof d.titel === 'string' ? d.titel.trim() : '';
	const inhalt =
		d.inhalt && typeof d.inhalt === 'object' && !Array.isArray(d.inhalt)
			? JSON.stringify(d.inhalt)
			: '';
	if (!id || !gruppen || !titel || titel.length > TITEL_MAX) return ungueltig(c);
	if (!inhalt || inhalt.length > INHALT_MAX) return ungueltig(c);
	if (d.art !== 'info' && d.art !== 'brief') return ungueltig(c);
	const ich = c.get('ich');
	const db = c.env.DB;
	await db.batch([
		db
			.prepare(
				`INSERT INTO post (id, raum, art, titel, inhalt, zugang, von, am)
				SELECT ?5, ?1, ?6, ?7, ?8, ?2, (SELECT name FROM zugaenge WHERE id = ?2), ?9
				WHERE ?4 IS NOT NULL AND (?6 = 'info' OR ${VERWALTUNG})
					AND NOT EXISTS (SELECT 1 FROM json_each(?10) j WHERE NOT ${leitetGruppe('j.value')})
				ON CONFLICT (id) DO NOTHING`
			)
			.bind(...wer(ich), id, d.art, titel, inhalt, Date.now(), JSON.stringify(gruppen)),
		// Nur wenn der Schritt davor wirklich etwas angelegt hat, sonst kämen Gruppen nachträglich dazu.
		db
			.prepare(
				`INSERT INTO post_gruppen (post, gruppe)
				SELECT DISTINCT ?1, j.value FROM json_each(?2) j WHERE changes() > 0`
			)
			.bind(id, JSON.stringify(gruppen)),
		protokoll(c, `${d.art}-geschickt`, '', { aktionId: id })
	]);
	const da = await db
		.prepare('SELECT am FROM post WHERE id = ?1 AND raum = ?2 AND zugang = ?3')
		.bind(id, ich.raum, ich.id)
		.first<number>('am');
	return da ? c.json({ am: da }) : weg(c);
});

post.post('/zurueckziehen', async (c) => {
	const id = kennung((await daten(c)).post);
	if (!id) return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`UPDATE post AS p SET zurueck_am = ?6, zurueck_von = (SELECT name FROM zugaenge WHERE id = ?2)
			WHERE p.id = ?5 AND p.zurueck_am IS NULL AND ?4 IS NOT NULL AND ${LEITET_ALLE}
				AND (p.art = 'info' OR ${VERWALTUNG})`
		).bind(...wer(c.get('ich')), id, Date.now()),
		protokoll(c, 'post-zurueckgezogen', '', { aktionId: id })
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** „Gelesen“ antippen oder zurücknehmen, nur bei Post, die man wirklich bekommen hat. */
post.post('/gelesen', async (c) => {
	const d = await daten(c);
	const id = kennung(d.post);
	if (!id || typeof d.ja !== 'boolean') return ungueltig(c);
	const werte = [...wer(c.get('ich')), id] as const;
	const db = c.env.DB;
	const darf = `SELECT 1 FROM post p WHERE p.id = ?5 AND ${BEKOMMT}`;
	const [ok] = await db.batch([
		db.prepare(darf).bind(...werte),
		d.ja
			? db
					.prepare(
						`INSERT INTO post_gelesen (post, zugang, am) SELECT ?5, ?2, ?6 WHERE EXISTS (${darf})
						ON CONFLICT DO NOTHING`
					)
					.bind(...werte, Date.now())
			: db
					.prepare(`DELETE FROM post_gelesen WHERE post = ?5 AND zugang = ?2 AND EXISTS (${darf})`)
					.bind(...werte)
	]);
	return ok.results.length ? c.json({ ok: true }) : weg(c);
});

/** Welche Eltern haben es gelesen, welche nicht? Nur Familien von Kindern, die man leitet. */
post.post('/lesestand', async (c) => {
	const id = kennung((await daten(c)).post);
	if (!id) return ungueltig(c);
	const werte = [...wer(c.get('ich')), id] as const;
	const db = c.env.DB;
	const [darf, familien] = await db.batch<Record<string, unknown>>([
		db.prepare(`SELECT 1 FROM post p WHERE p.id = ?5 AND ${LIEST_MIT}`).bind(...werte),
		db
			.prepare(
				`SELECT z.id, z.name, json_group_array(DISTINCT k.vorname) AS kinder,
					(SELECT l.am FROM post_gelesen l WHERE l.post = ?5 AND l.zugang = z.id) AS gelesen
				FROM post_gruppen pg JOIN kind_gruppen kg ON kg.gruppe = pg.gruppe
				JOIN kinder k ON k.id = kg.kind AND k.status = 'aktiv'
				JOIN kind_konten e ON e.kind = k.id AND e.art = 'eltern'
				JOIN zugaenge z ON z.id = e.zugang
				WHERE pg.post = ?5 AND ${LEITET} AND ${leitetGruppe('pg.gruppe')}
				GROUP BY z.id ORDER BY z.name, z.id`
			)
			.bind(...werte)
	]);
	if (!darf.results[0]) return weg(c);
	return c.json({
		familien: familien.results.map((f) => ({
			...f,
			kinder: JSON.parse(f.kinder as string) as string[]
		}))
	});
});
