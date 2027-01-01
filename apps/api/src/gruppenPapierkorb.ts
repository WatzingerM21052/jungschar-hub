import { TAG_MS } from '../../web/src/lib/verwaltung/fristen';
import { fristenVon } from './fristenServer';
import { VERWALTUNG, wer } from './kindrechte';
import { daten, kennung, protokoll, ungueltig, weg, type eingeloggt } from './mitKonto';
import { IST_ADMIN } from './zustimmung';

/*
 * Gruppen löschen und zurückholen (Entscheidung 0034). Eine leere Gruppe löscht
 * die Verwaltung. Eine mit Kindern löst nur der Admin auf und sagt, was mit den
 * Kindern geschieht. Die Zeile in `gruppen` verschwindet wirklich, damit keine
 * Abfrage an gelöschte Gruppen denken muss. Zum Zurückholen liegt alles in
 * `gruppen_papierkorb`.
 */
const WAHL = ['leer', 'verschieben', 'herausnehmen', 'nicht-mehr-dabei'];

/** Die aktiven Kinder der Gruppe `g`. Gesperrte und gelöschte halten sie nicht auf. */
const AKTIVE = `kind_gruppen kg JOIN kinder k ON k.id = kg.kind AND k.status = 'aktiv' AND k.weg_am IS NULL
	WHERE kg.gruppe = g.id`;
const OFFENE_ANFRAGE = 'EXISTS (SELECT 1 FROM anfragen a WHERE a.gruppe = g.id)';

/** Die Sicherung, die gerade entstanden ist. ?1 Raum, ?2 wer, ?3 Gruppe, ?4 wann. */
const FRISCH = 'p.id = ?3 AND p.raum = ?1 AND p.weg_von = ?2 AND p.weg_am = ?4';
/** Diese Kennungen aus der Sicherung. */
const aus = (feld: string, bedingung: string) =>
	`SELECT j.value FROM gruppen_papierkorb p, json_each(p.zurueck, '$.${feld}') j WHERE ${bedingung}`;

/** Eine Gruppe im Papierkorb, die der Admin noch zurückholen kann. ?4 Gruppe, ?5 jetzt. */
const LIEGT = `p.id = ?4 AND p.raum = ?1 AND p.weg_bis > ?5 AND ${IST_ADMIN}`;

/** Zeilen für beide Protokolle, eine je Kind oder Person. */
const kindZeilen = (aktion: string, feld: string, bedingung: string, gruppe: string, am: string) =>
	`INSERT INTO zugriffe (id, raum, zugang, aktion, kind, am, gruppe)
	SELECT lower(hex(randomblob(16))), ?1, ?2, '${aktion}', j.value, ${am}, ${gruppe}
	FROM gruppen_papierkorb p, json_each(p.zurueck, '$.${feld}') j WHERE ${bedingung}`;

export function gruppenWege(papierkorb: ReturnType<typeof eingeloggt>): void {
	/** Die App schickt mit, wie viele Kinder im Dialog standen. Stimmt das nicht mehr, geschieht nichts. */
	papierkorb.post('/gruppe/loeschen', async (c) => {
		const d = await daten(c);
		const id = kennung(d.id);
		const wahl = String(d.wahl);
		const ziel = wahl === 'verschieben' ? kennung(d.ziel) : '';
		if (!id || ziel === null || ziel === id || !WAHL.includes(wahl)) return ungueltig(c);
		if (!Number.isSafeInteger(d.stand) || !Number.isSafeInteger(d.kinder)) return ungueltig(c);
		if ((wahl === 'leer') !== (d.kinder === 0)) return ungueltig(c);
		const db = c.env.DB;
		const [raum, ich, stark] = wer(c.get('ich'));
		const darf = wahl === 'leer' ? VERWALTUNG : IST_ADMIN;
		const g = await db
			.prepare(
				`SELECT ${OFFENE_ANFRAGE} AS anfrage FROM gruppen g WHERE g.id = ?4 AND g.raum = ?1 AND ${darf}`
			)
			.bind(raum, ich, stark, id)
			.first<{ anfrage: number }>();
		if (!g) return weg(c);
		if (g.anfrage) return c.json({ fehler: 'anfrage-offen' }, 409);
		const { leitung: tage } = await fristenVon(db, raum);
		const jetzt = Date.now();
		const frisch = [raum, ich, id, jetzt] as const;
		const dann = (sql: string) => db.prepare(sql).bind(...frisch);
		const [r] = await db.batch([
			db
				.prepare(
					`INSERT INTO gruppen_papierkorb (id, raum, name, symbol, alter_von, alter_bis, minis, stand,
						zurueck, weg_am, weg_bis, weg_von)
					SELECT g.id, g.raum, g.name, g.symbol, g.alter_von, g.alter_bis, g.minis, g.stand, json_object(
						'kinder', (SELECT json_group_array(kind) FROM kind_gruppen WHERE gruppe = g.id),
						'aktive', (SELECT json_group_array(k.id) FROM ${AKTIVE}),
						'leitung', (SELECT json_group_array(zugang) FROM rollen WHERE art = 'gl' AND gruppe = g.id),
						'post', (SELECT json_group_array(post) FROM post_gruppen WHERE gruppe = g.id),
						'ziel', ?9,
						'neu', (SELECT json_group_array(k.id) FROM ${AKTIVE} AND ?8 = 'verschieben' AND NOT EXISTS (
							SELECT 1 FROM kind_gruppen x WHERE x.kind = k.id AND x.gruppe = ?9)),
						'weg', (SELECT json_group_array(k.id) FROM ${AKTIVE} AND ?8 = 'nicht-mehr-dabei' AND NOT EXISTS (
							SELECT 1 FROM kind_gruppen x WHERE x.kind = k.id AND x.gruppe <> g.id))
					), ?6, ?7, ?2
					FROM gruppen g WHERE g.id = ?4 AND g.raum = ?1 AND g.stand = ?5 AND ${darf}
						AND NOT ${OFFENE_ANFRAGE} AND (SELECT count(*) FROM ${AKTIVE}) = ?10
						AND (?8 <> 'verschieben' OR EXISTS (SELECT 1 FROM gruppen z WHERE z.id = ?9 AND z.raum = ?1))`
				)
				.bind(raum, ich, stark, id, d.stand, jetzt, jetzt + tage * TAG_MS, wahl, ziel, d.kinder),
			protokoll(c, wahl === 'leer' ? 'gruppe-geloescht' : 'gruppe-aufgeloest', '', { gruppe: id }),
			dann(kindZeilen('aus-gruppe-genommen', 'aktive', FRISCH, 'p.id', '?4')),
			dann(kindZeilen('in-gruppe-gegeben', 'neu', FRISCH, "p.zurueck ->> '$.ziel'", '?4')),
			dann(kindZeilen('nicht-mehr-dabei', 'weg', FRISCH, "''", '?4')),
			dann(
				`INSERT OR IGNORE INTO kind_gruppen (kind, gruppe)
				SELECT j.value, p.zurueck ->> '$.ziel' FROM gruppen_papierkorb p, json_each(p.zurueck, '$.neu') j
				WHERE ${FRISCH}`
			),
			dann(
				`UPDATE kinder SET status = 'gesperrt', stand = stand + 1 WHERE id IN (${aus('weg', FRISCH)})`
			),
			dann(
				`INSERT INTO konto_protokoll (id, raum, zugang, von, aktion, am)
				SELECT lower(hex(randomblob(16))), ?1, j.value, ?2, 'rollen-geaendert', ?4
				FROM gruppen_papierkorb p, json_each(p.zurueck, '$.leitung') j WHERE ${FRISCH}`
			),
			...[
				'DELETE FROM kind_gruppen WHERE gruppe = ?3',
				"DELETE FROM rollen WHERE art = 'gl' AND gruppe = ?3",
				'DELETE FROM einladungen WHERE gruppe = ?3',
				'DELETE FROM gruppen WHERE id = ?3 AND raum = ?1'
			].map((sql) =>
				dann(`${sql} AND EXISTS (SELECT 1 FROM gruppen_papierkorb p WHERE ${FRISCH})`)
			),
			// Wer jetzt nichts mehr leitet, dessen offene Einladungen gelten nicht weiter (wie bei `/rollen`).
			dann(
				`DELETE FROM einladungen WHERE einloesung IS NULL AND von IN (${aus('leitung', FRISCH)})
					AND NOT EXISTS (SELECT 1 FROM rollen r WHERE r.zugang = einladungen.von AND (
						r.art IN ('admin', 'verantwortlich') OR (r.art = 'gl' AND r.gruppe = einladungen.gruppe)))`
			),
			...(tage === 0 ? [dann(`DELETE FROM gruppen_papierkorb AS p WHERE ${FRISCH}`)] : [])
		]);
		return r.meta.changes ? c.json({ ok: true }) : c.json({ fehler: 'inzwischen-geaendert' }, 409);
	});

	/**
	 * Alles wie vorher, soweit es das noch gibt. Hat sich die Rolle einer Leitung
	 * seither geändert, bekommt sie die Gruppe nicht von selbst wieder.
	 */
	papierkorb.post('/gruppe/zurueckholen', async (c) => {
		const id = kennung((await daten(c)).id);
		if (!id) return ungueltig(c);
		const db = c.env.DB;
		const werte = [...wer(c.get('ich')).slice(0, 3), id, Date.now()] as const;
		const dann = (sql: string) => db.prepare(sql).bind(...werte);
		const LEITUNG = `FROM gruppen_papierkorb p, json_each(p.zurueck, '$.leitung') j
			JOIN zugaenge z ON z.id = j.value AND z.raum = ?1
			WHERE ${LIEGT} AND NOT EXISTS (SELECT 1 FROM konto_protokoll v
				WHERE v.zugang = z.id AND v.aktion = 'rollen-geaendert' AND v.am > p.weg_am AND v.am < ?5)`;
		const [r] = await db.batch([
			dann(
				`INSERT INTO gruppen (id, raum, name, symbol, alter_von, alter_bis, minis, stand)
				SELECT p.id, p.raum, p.name, p.symbol, p.alter_von, p.alter_bis,
					p.minis AND NOT EXISTS (SELECT 1 FROM gruppen m WHERE m.raum = ?1 AND m.minis = 1), p.stand + 1
				FROM gruppen_papierkorb p WHERE ${LIEGT}`
			),
			protokoll(c, 'gruppe-zurueckgeholt', '', { gruppe: id }),
			dann(
				`INSERT OR IGNORE INTO kind_gruppen (kind, gruppe) SELECT k.id, p.id
				FROM gruppen_papierkorb p, json_each(p.zurueck, '$.kinder') j
				JOIN kinder k ON k.id = j.value AND k.raum = ?1 WHERE ${LIEGT}`
			),
			dann(
				`DELETE FROM kind_gruppen WHERE kind IN (${aus('neu', LIEGT)})
					AND gruppe = (SELECT p.zurueck ->> '$.ziel' FROM gruppen_papierkorb p WHERE ${LIEGT})`
			),
			dann(
				`UPDATE kinder SET status = 'aktiv', stand = stand + 1
				WHERE raum = ?1 AND status = 'gesperrt' AND weg_am IS NULL AND id IN (${aus('weg', LIEGT)})`
			),
			dann(
				`INSERT OR IGNORE INTO rollen (zugang, art, gruppe, erstellt) SELECT z.id, 'gl', p.id, ?5 ${LEITUNG}`
			),
			dann(
				`INSERT INTO konto_protokoll (id, raum, zugang, von, aktion, am)
				SELECT lower(hex(randomblob(16))), ?1, z.id, ?2, 'rollen-geaendert', ?5 ${LEITUNG}`
			),
			dann(
				`INSERT OR IGNORE INTO post_gruppen (post, gruppe) SELECT x.id, p.id
				FROM gruppen_papierkorb p, json_each(p.zurueck, '$.post') j
				JOIN post x ON x.id = j.value AND x.raum = ?1 WHERE ${LIEGT}`
			),
			dann(`DELETE FROM gruppen_papierkorb AS p WHERE ${LIEGT}`)
		]);
		return r.meta.changes ? c.json({ ok: true }) : weg(c);
	});

	papierkorb.post('/gruppe/endgueltig', async (c) => {
		const id = kennung((await daten(c)).id);
		if (!id) return ungueltig(c);
		const [r] = await c.env.DB.batch([
			c.env.DB.prepare(`DELETE FROM gruppen_papierkorb AS p WHERE ${LIEGT}`).bind(
				...wer(c.get('ich')).slice(0, 3),
				id,
				Date.now()
			),
			protokoll(c, 'gruppe-endgueltig-geloescht', '', { gruppe: id })
		]);
		return r.meta.changes ? c.json({ ok: true }) : weg(c);
	});
}
