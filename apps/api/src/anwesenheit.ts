import { darfNoch, FAMILIE, LEITET, leitetGruppe, tagVor, wer } from './kindrechte';
import { daten, eingeloggt, kennung, kennungen, ungueltig, weg } from './mitKonto';

/*
 * Anwesenheit in Gruppenstunden (Entscheidung 0018). Die Stunden selbst sind
 * Kalendertermine und werden über `/api/inhalte` gepflegt. Eine Liste ohne
 * Kinder heißt „niemand da“, keine Liste heißt „noch offen“.
 */
/** `s` ist die Gruppenstunde. ?1 ist der Raum. */
const STUNDE = `s.raum = ?1 AND s.sammlung = 'termine' AND s.geloescht = 0
	AND coalesce(s.json ->> '$.feiertag', 0) = 0`;
const GRUPPE = `s.json ->> '$.gruppe'`;
const TAG = `substr(s.json ->> '$.start', 1, 10)`;
const ABGESAGT = `EXISTS (SELECT 1 FROM saetze x
	WHERE x.raum = s.raum AND x.sammlung = 'abgesagt' AND x.id = s.id AND x.geloescht = 0)`;
const EINGETRAGEN = `EXISTS (SELECT 1 FROM anwesenheit_listen l WHERE l.raum = s.raum AND l.termin = s.id)`;

/** Das Arbeitsjahr beginnt am 1. September. */
export function arbeitsjahrBeginn(heute: string): string {
	const jahr = Number(heute.slice(0, 4));
	return `${heute.slice(5) >= '09-01' ? jahr : jahr - 1}-09-01`;
}

export const anwesenheit = eingeloggt();

/** Für welche Stunden der eigenen Gruppen gibt es schon eine Liste? Nur Zahlen, keine Kinder. */
anwesenheit.get('/', async (c) => {
	const [raum, zugang, stark] = wer(c.get('ich'));
	const r = await c.env.DB.prepare(
		`SELECT s.id AS termin, (SELECT count(*) FROM anwesenheit a
				JOIN kinder k ON k.id = a.kind AND k.status = 'aktiv'
				JOIN kind_gruppen g ON g.kind = k.id AND g.gruppe = ${GRUPPE}
				WHERE a.raum = s.raum AND a.termin = s.id) AS da
		FROM anwesenheit_listen l JOIN saetze s ON ${STUNDE} AND s.id = l.termin
		WHERE l.raum = ?1 AND ${leitetGruppe(GRUPPE)}`
	)
		.bind(raum, zugang, stark)
		.all<{ termin: string; da: number }>();
	return c.json({ listen: r.results });
});

/** Für die Familie: wie oft die eigenen Kinder im Jahr da waren (Entscheidung 0053). */
anwesenheit.get('/rueckblick', async (c) => {
	const r = await c.env.DB.prepare(
		`SELECT a.kind, substr(${TAG}, 1, 4) AS jahr, count(*) AS zahl
		FROM anwesenheit a JOIN kinder k ON k.id = a.kind AND k.status = 'aktiv'
			JOIN saetze s ON ${STUNDE} AND s.id = a.termin
		WHERE a.raum = ?1 AND ${FAMILIE} GROUP BY 1, 2`
	)
		.bind(...wer(c.get('ich')))
		.all<{ kind: string; jahr: string; zahl: number }>();
	return c.json({ stunden: r.results });
});

/** Alle Stunden einer Gruppe ab dem laufenden Arbeitsjahr, mit den Kindern, die da waren. */
anwesenheit.post('/stunden', async (c) => {
	const gruppe = kennung((await daten(c)).gruppe);
	if (!gruppe) return ungueltig(c);
	const werte = [...wer(c.get('ich')), gruppe] as const;
	const [darf, stunden] = await c.env.DB.batch<Record<string, unknown>>([
		c.env.DB.prepare(`SELECT 1 WHERE ${leitetGruppe('?5')}`).bind(...werte),
		c.env.DB.prepare(
			`SELECT s.json, ${ABGESAGT} AS abgesagt, ${EINGETRAGEN} AS eingetragen,
				(SELECT json_group_array(a.kind) FROM anwesenheit a JOIN kinder k ON k.id = a.kind
					WHERE a.raum = s.raum AND a.termin = s.id AND ${LEITET}) AS da
			FROM saetze s WHERE ${STUNDE} AND ${GRUPPE} = ?5 AND ${TAG} >= ?6
				AND ${leitetGruppe('?5')}
			ORDER BY s.json ->> '$.start'`
		).bind(...werte, arbeitsjahrBeginn(tagVor(0)))
	]);
	if (!darf.results[0]) return weg(c);
	return c.json({
		stunden: stunden.results.map((s) => ({
			termin: JSON.parse(s.json as string) as object,
			abgesagt: !!s.abgesagt,
			eingetragen: !!s.eingetragen,
			da: JSON.parse(s.da as string) as string[]
		}))
	});
});

/** ?5 ist die Stunde, ?6 sind die Kinder, ?7 ist heute: nur vergangene Stunden, nur Kinder dieser Gruppe. */
const KINDER = `FROM saetze s JOIN kind_gruppen g ON g.gruppe = ${GRUPPE}
	JOIN kinder k ON k.id = g.kind AND k.status = 'aktiv'
	WHERE ${STUNDE} AND s.id = ?5 AND ${TAG} <= ?7 AND NOT ${ABGESAGT}
		AND ${leitetGruppe(GRUPPE)} AND ${LEITET} AND ${darfNoch('anwesenheit')}
		AND k.id IN (SELECT value FROM json_each(?6))`;

/** Setzt für diese Kinder „da“ oder „nicht da“. Noch einmal geschickt ändert sich nichts. */
anwesenheit.post('/setzen', async (c) => {
	const d = await daten(c);
	const [termin, kinder] = [kennung(d.termin), kennungen(d.kinder)];
	if (!termin || !kinder || typeof d.da !== 'boolean') return ungueltig(c);
	const db = c.env.DB;
	const werte = [...wer(c.get('ich')), termin, JSON.stringify(kinder), tagVor(0)] as const;
	const jetzt = Date.now();
	const [erlaubt, liste, geaendert] = await db.batch<{ kind: string }>([
		db.prepare(`SELECT k.id AS kind ${KINDER} LIMIT 1`).bind(...werte),
		db
			.prepare(
				`INSERT INTO anwesenheit_listen (raum, termin, zugang, am)
				SELECT ?1, ?5, ?2, ?8 WHERE EXISTS (SELECT 1 ${KINDER})
				ON CONFLICT (raum, termin) DO NOTHING`
			)
			.bind(...werte, jetzt),
		d.da
			? db
					.prepare(
						`INSERT INTO anwesenheit (raum, termin, kind, zugang, am)
						SELECT ?1, ?5, k.id, ?2, ?8 ${KINDER}
						ON CONFLICT (raum, termin, kind) DO NOTHING RETURNING kind`
					)
					.bind(...werte, jetzt)
			: db
					.prepare(
						`DELETE FROM anwesenheit WHERE raum = ?1 AND termin = ?5
							AND kind IN (SELECT k.id ${KINDER}) RETURNING kind`
					)
					.bind(...werte)
	]);
	if (!erlaubt.results[0]) return weg(c);
	// Beides braucht die App fürs Rückgängigmachen: nur, was dieser Schritt wirklich geändert hat.
	return c.json({
		geaendert: geaendert.results.map((x) => x.kind),
		neu: liste.meta.changes > 0
	});
});

/** Zurück auf „noch offen“. Mit `nurLeer` nur, wenn inzwischen niemand eingetragen ist. */
anwesenheit.post('/leeren', async (c) => {
	const d = await daten(c);
	const termin = kennung(d.termin);
	if (!termin) return ungueltig(c);
	const db = c.env.DB;
	const [raum, zugang, stark] = wer(c.get('ich'));
	const darf = `EXISTS (SELECT 1 FROM saetze s WHERE ${STUNDE} AND s.id = ?4 AND ${leitetGruppe(GRUPPE)})
		AND ${darfNoch('anwesenheit')}`;
	const [erlaubt] = await db.batch([
		db.prepare(`SELECT 1 WHERE ${darf}`).bind(raum, zugang, stark, termin),
		...(d.nurLeer === true
			? []
			: [
					db
						.prepare(`DELETE FROM anwesenheit WHERE raum = ?1 AND termin = ?4 AND ${darf}`)
						.bind(raum, zugang, stark, termin)
				]),
		db
			.prepare(
				`DELETE FROM anwesenheit_listen WHERE raum = ?1 AND termin = ?4 AND ${darf}
					AND NOT EXISTS (SELECT 1 FROM anwesenheit a WHERE a.raum = ?1 AND a.termin = ?4)`
			)
			.bind(raum, zugang, stark, termin)
	]);
	return erlaubt.results[0] ? c.json({ ok: true }) : weg(c);
});
