import { darfNoch, FAMILIE, LEITET, leitetGruppe, tagVor, wer } from './kindrechte';
import { daten, eingeloggt, kennung, kennungen, ungueltig, weg, type C } from './mitKonto';

/*
 * Vergebene Abzeichen (Entscheidung 0018). Der Katalog ist ein Inhalt und wird
 * über `/api/inhalte` gepflegt. Aus dem Katalog genommene Abzeichen kann man
 * nicht mehr vergeben, wer sie hat, behält sie.
 */
/** `s` ist das Abzeichen im Katalog. ?1 ist der Raum. */
const ART = `s.raum = ?1 AND s.sammlung = 'abzeichenKatalog' AND s.geloescht = 0`;

export const abzeichen = eingeloggt();

/** Was haben die Kinder einer Gruppe? Nur für ihre Leitung, samt Katalog. */
abzeichen.post('/liste', async (c) => {
	const gruppe = kennung((await daten(c)).gruppe);
	if (!gruppe) return ungueltig(c);
	const db = c.env.DB;
	const werte = [...wer(c.get('ich')), gruppe] as const;
	const [darf, katalog, vergaben] = await db.batch<Record<string, unknown>>([
		db.prepare(`SELECT 1 WHERE ${leitetGruppe('?5')}`).bind(...werte),
		db
			.prepare(`SELECT s.json FROM saetze s WHERE ${ART} AND ${leitetGruppe('?5')} ORDER BY s.pos`)
			.bind(...werte),
		db
			.prepare(
				`SELECT v.kind, v.abzeichen AS id, v.datum FROM abzeichen_vergaben v
				JOIN kinder k ON k.id = v.kind JOIN kind_gruppen g ON g.kind = k.id AND g.gruppe = ?5
				WHERE ${LEITET} AND ${leitetGruppe('?5')} ORDER BY v.datum, v.abzeichen, v.kind`
			)
			.bind(...werte)
	]);
	if (!darf.results[0]) return weg(c);
	return c.json({
		katalog: katalog.results.map((a) => JSON.parse(a.json as string) as object),
		vergaben: vergaben.results
	});
});

/** Der Abenteuer-Pass der eigenen Kinder. */
abzeichen.get('/pass', async (c) => {
	const db = c.env.DB;
	const werte = wer(c.get('ich'));
	const [kinder, vergaben, katalog] = await db.batch<Record<string, unknown>>([
		db
			.prepare(
				`SELECT k.id, k.vorname, (SELECT json_group_array(g.name) FROM kind_gruppen x
					JOIN gruppen g ON g.id = x.gruppe WHERE x.kind = k.id) AS gruppen
				FROM kinder k WHERE ${FAMILIE} ORDER BY k.vorname, k.id`
			)
			.bind(...werte),
		db
			.prepare(
				`SELECT v.kind, v.abzeichen AS id, v.datum FROM abzeichen_vergaben v
				JOIN kinder k ON k.id = v.kind WHERE ${FAMILIE} ORDER BY v.datum, v.abzeichen`
			)
			.bind(...werte),
		db
			.prepare(
				`SELECT s.json FROM saetze s WHERE ${ART} AND s.id IN (
					SELECT v.abzeichen FROM abzeichen_vergaben v JOIN kinder k ON k.id = v.kind WHERE ${FAMILIE})`
			)
			.bind(...werte)
	]);
	return c.json({
		kinder: kinder.results.map((k) => ({
			...k,
			gruppen: JSON.parse(k.gruppen as string) as string[]
		})),
		vergaben: vergaben.results,
		katalog: katalog.results.map((a) => JSON.parse(a.json as string) as object)
	});
});

/** ?5 Abzeichen, ?6 Tag, ?7 Kinder. */
async function anfrage(c: C) {
	const d = await daten(c);
	const [id, kinder, datum] = [kennung(d.abzeichen), kennungen(d.kinder), d.datum];
	if (!id || !kinder || !istTag(datum) || datum > tagVor(0)) return null;
	return [...wer(c.get('ich')), id, datum, JSON.stringify(kinder)] as const;
}
function istTag(x: unknown): x is string {
	if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
	const t = new Date(`${x}T00:00:00Z`);
	return !Number.isNaN(t.getTime()) && t.toISOString().startsWith(x);
}
const HAT = `EXISTS (SELECT 1 FROM abzeichen_vergaben v
	WHERE v.kind = k.id AND v.abzeichen = ?5 AND v.datum = ?6)`;
const GEMEINT = `k.id IN (SELECT value FROM json_each(?7)) AND ${LEITET} AND ${darfNoch('abzeichen')}`;

/**
 * Erst das Protokoll, dann die Änderung, beides mit derselben Bedingung und im
 * selben Zug: So steht genau das drin, was wirklich passiert.
 */
const mitProtokoll = (c: C, was: string, bedingung: string, werte: readonly unknown[]) =>
	c.env.DB.prepare(
		`INSERT INTO zugriffe (id, raum, zugang, aktion, kind, am, aktion_id)
		SELECT lower(hex(randomblob(16))), ?1, ?2, ?8, k.id, ?9, ?5 FROM kinder k WHERE ${bedingung}`
	).bind(...werte, was, Date.now());

abzeichen.post('/vergeben', async (c) => {
	const werte = await anfrage(c);
	if (!werte) return ungueltig(c);
	const db = c.env.DB;
	const gibtEs = `EXISTS (SELECT 1 FROM saetze s
		WHERE ${ART} AND s.id = ?5 AND coalesce(s.json ->> '$.geloescht', 0) = 0)`;
	const neu = `${GEMEINT} AND k.status = 'aktiv' AND ${gibtEs} AND NOT ${HAT}`;
	const [da, , r] = await db.batch<{ kind: string }>([
		db
			.prepare(`SELECT 1 WHERE ${gibtEs} AND EXISTS (SELECT 1 FROM kinder k WHERE ${GEMEINT})`)
			.bind(...werte),
		mitProtokoll(c, 'abzeichen-vergeben', neu, werte),
		db
			.prepare(
				`INSERT INTO abzeichen_vergaben (raum, kind, abzeichen, datum, zugang, am)
				SELECT ?1, k.id, ?5, ?6, ?2, ?8 FROM kinder k WHERE ${neu} RETURNING kind`
			)
			.bind(...werte, Date.now())
	]);
	return da.results[0] ? c.json({ geaendert: r.results.map((x) => x.kind) }) : weg(c);
});

abzeichen.post('/abnehmen', async (c) => {
	const werte = await anfrage(c);
	if (!werte) return ungueltig(c);
	const db = c.env.DB;
	const [da, , r] = await db.batch<{ kind: string }>([
		db.prepare(`SELECT 1 FROM kinder k WHERE ${GEMEINT} LIMIT 1`).bind(...werte),
		mitProtokoll(c, 'abzeichen-abgenommen', `${GEMEINT} AND ${HAT}`, werte),
		db
			.prepare(
				`DELETE FROM abzeichen_vergaben WHERE abzeichen = ?5 AND datum = ?6
					AND kind IN (SELECT k.id FROM kinder k WHERE ${GEMEINT}) RETURNING kind`
			)
			.bind(...werte)
	]);
	return da.results[0] ? c.json({ geaendert: r.results.map((x) => x.kind) }) : weg(c);
});
