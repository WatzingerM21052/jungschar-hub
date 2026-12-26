import { BEKOMMT, familienIn, GRUPPEN_DER_POST, LIEST_MIT } from './empfaenger';
import { tagVor, wer } from './kindrechte';
import { daten, eingeloggt, kennung, ungueltig, weg } from './mitKonto';

/*
 * Wer kommt zum Elternabend (Entscheidung 0019)? Eine Antwort je Elternkonto.
 * Eingeladen ist, wer den Brief mit der Einladung bekommen hat. Eine
 * zurückgezogene Einladung gilt nicht mehr. Kommt eine neue, vielleicht mit
 * anderem Termin, beginnen die Antworten von vorn.
 */
/** `p` ist eine gültige Einladung. */
const IST_EINLADUNG = `p.art = 'brief' AND p.zurueck_am IS NULL
	AND p.inhalt ->> '$.brief.vorlage' = 'elternabend'
	AND p.inhalt ->> '$.brief.bezug.art' = 'elternabend'`;
const ABEND = "p.inhalt ->> '$.brief.bezug.id'";
/** `p` ist die Einladung zum Abend ?5. */
const EINLADUNG = `${IST_EINLADUNG} AND ${ABEND} = ?5`;
/** Die Antwort `a` gehört zur Einladung `p`, nicht zu einer früheren. */
const GILT = 'a.am >= p.am';
const istAntwort = (x: unknown): x is 'ja' | 'nein' | null =>
	x === null || x === 'ja' || x === 'nein';

export const zusagen = eingeloggt();

/** Die eigenen Antworten, für die Leitung dazu die Zahlen je Abend. */
zusagen.get('/', async (c) => {
	const ich = c.get('ich');
	const db = c.env.DB;
	const zahl = (antwort: string) =>
		`count(DISTINCT CASE WHEN a.antwort = '${antwort}' THEN z.id END) AS ${antwort}`;
	const [eigene, stand] = await db.batch([
		db
			.prepare(
				`SELECT a.abend, a.antwort, a.herkunft, a.am FROM zusagen a
				WHERE a.raum = ?1 AND a.zugang = ?2 AND EXISTS (SELECT 1 FROM post p
					WHERE ${IST_EINLADUNG} AND ${ABEND} = a.abend AND ${BEKOMMT} AND ${GILT})`
			)
			.bind(...wer(ich)),
		db
			.prepare(
				`SELECT ${ABEND} AS abend, count(DISTINCT z.id) AS gesamt, ${zahl('ja')}, ${zahl('nein')}
				FROM ${familienIn(GRUPPEN_DER_POST)}
				JOIN post p ON p.id = pg.post AND ${IST_EINLADUNG} AND ${LIEST_MIT}
				LEFT JOIN zusagen a ON a.raum = ?1 AND a.abend = ${ABEND} AND a.zugang = z.id AND ${GILT}
				GROUP BY 1`
			)
			.bind(...wer(ich))
	]);
	return c.json({ zusagen: eigene.results, stand: stand.results });
});

/** Die Familie antwortet, bis zum Tag des Abends. `null` nimmt die Antwort zurück. */
zusagen.post('/antworten', async (c) => {
	const d = await daten(c);
	const abend = kennung(d.abend);
	if (!abend || !istAntwort(d.antwort)) return ungueltig(c);
	const werte = [...wer(c.get('ich')), abend, tagVor(0)] as const;
	const db = c.env.DB;
	const darf = `SELECT 1 FROM post p WHERE ${EINLADUNG} AND ${BEKOMMT}
		AND p.inhalt ->> '$.kontext.elternabend.datum' >= ?6`;
	const [ok] = await db.batch([
		db.prepare(darf).bind(...werte),
		d.antwort
			? db
					.prepare(
						`INSERT INTO zusagen (raum, abend, zugang, antwort, herkunft, am)
						SELECT ?1, ?5, ?2, ?7, 'app', ?8 WHERE EXISTS (${darf})
						ON CONFLICT (raum, abend, zugang)
						DO UPDATE SET antwort = excluded.antwort, herkunft = 'app', am = excluded.am`
					)
					.bind(...werte, d.antwort, Date.now())
			: db
					.prepare(
						`DELETE FROM zusagen WHERE raum = ?1 AND abend = ?5 AND zugang = ?2 AND EXISTS (${darf})`
					)
					.bind(...werte)
	]);
	return ok.results.length ? c.json({ ok: true }) : weg(c);
});

/** Eingeladene Familien mit Antwort, nur von Kindern, die man leitet. */
const EINGELADEN = `${familienIn(GRUPPEN_DER_POST)} JOIN post p ON p.id = pg.post
		AND ${EINLADUNG} AND ${LIEST_MIT}`;
zusagen.post('/stand', async (c) => {
	const abend = kennung((await daten(c)).abend);
	if (!abend) return ungueltig(c);
	const werte = [...wer(c.get('ich')), abend] as const;
	const db = c.env.DB;
	const [darf, familien] = await db.batch<Record<string, unknown>>([
		db.prepare(`SELECT 1 FROM post p WHERE ${EINLADUNG} AND ${LIEST_MIT}`).bind(...werte),
		db
			.prepare(
				`SELECT z.id, z.name, json_group_array(DISTINCT k.vorname) AS kinder, a.antwort, a.herkunft, a.am
				FROM ${EINGELADEN}
				LEFT JOIN zusagen a ON a.raum = ?1 AND a.abend = ?5 AND a.zugang = z.id AND ${GILT}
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

/** Die Leitung trägt eine Antwort vom Papier ein, auch nach dem Abend. */
zusagen.post('/papier', async (c) => {
	const d = await daten(c);
	const [abend, familie] = [kennung(d.abend), kennung(d.familie)];
	if (!abend || !familie || !istAntwort(d.antwort)) return ungueltig(c);
	const werte = [...wer(c.get('ich')), abend, familie] as const;
	const db = c.env.DB;
	const darf = `SELECT 1 FROM ${EINGELADEN} WHERE z.id = ?6`;
	const [ok] = await db.batch([
		db.prepare(darf).bind(...werte),
		d.antwort
			? db
					.prepare(
						`INSERT INTO zusagen (raum, abend, zugang, antwort, herkunft, am)
						SELECT ?1, ?5, ?6, ?7, 'papier', ?8 WHERE EXISTS (${darf})
						ON CONFLICT (raum, abend, zugang)
						DO UPDATE SET antwort = excluded.antwort, herkunft = 'papier', am = excluded.am`
					)
					.bind(...werte, d.antwort, Date.now())
			: db
					.prepare(
						`DELETE FROM zusagen WHERE raum = ?1 AND abend = ?5 AND zugang = ?6 AND EXISTS (${darf})`
					)
					.bind(...werte)
	]);
	return ok.results.length ? c.json({ ok: true }) : weg(c);
});
