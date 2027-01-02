import type { D1Database } from '@cloudflare/workers-types';
import { tagPlus } from '../../web/src/lib/minis/dienstwochen';
import {
	UMFRAGE_GRENZEN,
	UMFRAGE_NACHHER_TAGE,
	umfrageGeprueft,
	type UmfrageAntwort
} from '../../web/src/lib/umfragen';
import { darfNoch, FAMILIE, leitetGruppe, tagVor, wer } from './kindrechte';
import { daten, eingeloggt, kennung, kennungen, ungueltig, weg } from './mitKonto';

/*
 * Kurze Umfragen (Entscheidung 0052). Die Leitung fragt Gruppen, die sie alle
 * leitet. Abstimmen können die Konten der Familien. Der Server gibt nur
 * Zahlen heraus, nie wer wie gestimmt hat.
 */
export const umfragen = eingeloggt();

/** `u` ist die Umfrage. */
const BEKOMMT = `EXISTS (SELECT 1 FROM umfrage_gruppen ug
	JOIN kind_gruppen kg ON kg.gruppe = ug.gruppe JOIN kinder k ON k.id = kg.kind AND k.status = 'aktiv'
	WHERE ug.umfrage = u.id AND ${FAMILIE})`;
const SIEHT = `EXISTS (SELECT 1 FROM umfrage_gruppen ug WHERE ug.umfrage = u.id AND ${leitetGruppe('ug.gruppe')})`;
const LEITET_ALLE = `(${SIEHT} AND NOT EXISTS (
	SELECT 1 FROM umfrage_gruppen ug WHERE ug.umfrage = u.id AND NOT ${leitetGruppe('ug.gruppe')}))`;

umfragen.get('/', async (c) => {
	const heute = tagVor(0);
	const r = await c.env.DB.prepare(
		`SELECT * FROM (SELECT u.id, u.frage, u.antworten, u.mehrfach, u.bis, u.von, u.am,
			${BEKOMMT} AS bekommt, ${SIEHT} AS sieht, ${LEITET_ALLE} AS leitung,
			(SELECT json_group_array(g.name) FROM umfrage_gruppen ug JOIN gruppen g ON g.id = ug.gruppe
				WHERE ug.umfrage = u.id) AS gruppen,
			(SELECT json_group_array(s.antwort) FROM umfrage_stimmen s
				WHERE s.umfrage = u.id AND s.zugang = ?2) AS meine,
			(SELECT json_group_object(antwort, n) FROM (SELECT s.antwort, count(*) AS n
				FROM umfrage_stimmen s WHERE s.umfrage = u.id GROUP BY s.antwort)) AS zahlen,
			(SELECT count(DISTINCT s.zugang) FROM umfrage_stimmen s WHERE s.umfrage = u.id) AS stimmen
			FROM umfragen u WHERE u.raum = ?1 AND ?4 IS NOT NULL AND u.bis >= ?5)
		WHERE bekommt OR sieht ORDER BY bis < ?6, am DESC, id LIMIT 100`
	)
		.bind(...wer(c.get('ich')), tagPlus(heute, -UMFRAGE_NACHHER_TAGE), heute)
		.all<Record<string, string | number>>();
	return c.json({
		umfragen: r.results.map((u) => {
			const meine = JSON.parse(String(u.meine)) as string[];
			const offenlegen = !!u.sieht || meine.length > 0 || String(u.bis) < heute;
			return {
				id: u.id,
				frage: u.frage,
				antworten: JSON.parse(String(u.antworten)) as UmfrageAntwort[],
				mehrfach: !!u.mehrfach,
				bis: u.bis,
				von: u.von,
				gruppen: JSON.parse(String(u.gruppen)) as string[],
				bekommt: !!u.bekommt,
				leitung: !!u.leitung,
				meine,
				zahlen: offenlegen ? (JSON.parse(String(u.zahlen)) as object) : null,
				stimmen: offenlegen ? u.stimmen : null
			};
		})
	});
});

/** Die Kennung kommt von der App: Ein zweiter Versuch legt nichts doppelt an. */
umfragen.post('/anlegen', async (c) => {
	const d = await daten(c);
	const e = umfrageGeprueft(d.umfrage, tagVor(0));
	const [id, gruppen] = [kennung(d.id), kennungen(e?.gruppen)];
	if (!id || !e || !gruppen) return ungueltig(c);
	const ich = c.get('ich');
	const db = c.env.DB;
	const antworten = e.antworten.map((text, i) => ({ id: `a${i + 1}`, text }));
	await db.batch([
		db
			.prepare(
				`INSERT INTO umfragen (id, raum, frage, antworten, mehrfach, bis, zugang, von, am)
				SELECT ?5, ?1, ?6, ?7, ?8, ?9, ?2, (SELECT name FROM zugaenge WHERE id = ?2), ?10
				WHERE ?4 IS NOT NULL AND ${darfNoch('planen')}
					AND NOT EXISTS (SELECT 1 FROM json_each(?11) j WHERE NOT ${leitetGruppe('j.value')})
				ON CONFLICT (id) DO NOTHING`
			)
			.bind(
				...wer(ich),
				id,
				e.frage,
				JSON.stringify(antworten),
				e.mehrfach ? 1 : 0,
				e.bis,
				Date.now(),
				JSON.stringify(gruppen)
			),
		db
			.prepare(
				`INSERT INTO umfrage_gruppen (umfrage, gruppe)
				SELECT DISTINCT ?1, j.value FROM json_each(?2) j WHERE changes() > 0`
			)
			.bind(id, JSON.stringify(gruppen))
	]);
	const da = await db
		.prepare('SELECT 1 FROM umfragen WHERE id = ?1 AND raum = ?2 AND zugang = ?3')
		.bind(id, ich.raum, ich.id)
		.first();
	return da ? c.json({ ok: true }) : weg(c);
});

/** Ersetzt die eigene Stimme, eine leere Liste nimmt sie zurück. */
umfragen.post('/stimmen', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	const a = d.antworten;
	if (!id || !Array.isArray(a) || a.length > UMFRAGE_GRENZEN.antworten) return ungueltig(c);
	if (!a.every((x) => typeof x === 'string')) return ungueltig(c);
	const db = c.env.DB;
	const werte = [...wer(c.get('ich')), id, tagVor(0), JSON.stringify(a)] as const;
	// Alles oder nichts: nur bekannte Antworten, und mehrere nur, wo das erlaubt ist.
	const darf = `SELECT 1 FROM umfragen u WHERE u.id = ?5 AND u.raum = ?1 AND u.bis >= ?6 AND ${BEKOMMT}
		AND (u.mehrfach = 1 OR json_array_length(?7) <= 1)
		AND NOT EXISTS (SELECT 1 FROM json_each(?7) j WHERE j.value NOT IN (
			SELECT x.value ->> '$.id' FROM json_each(u.antworten) x))`;
	const [ok] = await db.batch([
		db.prepare(darf).bind(...werte),
		db
			.prepare(
				`DELETE FROM umfrage_stimmen WHERE umfrage = ?5 AND zugang = ?2 AND EXISTS (${darf})`
			)
			.bind(...werte),
		db
			.prepare(
				`INSERT INTO umfrage_stimmen (umfrage, zugang, antwort)
				SELECT DISTINCT ?5, ?2, j.value FROM json_each(?7) j WHERE EXISTS (${darf})`
			)
			.bind(...werte)
	]);
	return ok.results.length ? c.json({ ok: true }) : weg(c);
});

umfragen.post('/loeschen', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	const r = await c.env.DB.prepare(
		`DELETE FROM umfragen AS u WHERE u.id = ?5 AND u.raum = ?1 AND ?4 IS NOT NULL
			AND ${LEITET_ALLE} AND ${darfNoch('planen')} RETURNING 1`
	)
		.bind(...wer(c.get('ich')), id)
		.all();
	return r.results.length ? c.json({ ok: true }) : weg(c);
});

export async function alteUmfragenLoeschen(db: D1Database, jetzt = Date.now()): Promise<void> {
	await db
		.prepare('DELETE FROM umfragen WHERE bis < ?1')
		.bind(tagPlus(tagVor(0, jetzt), -UMFRAGE_NACHHER_TAGE))
		.run();
}
