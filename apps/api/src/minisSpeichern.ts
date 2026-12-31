import type { D1PreparedStatement } from '@cloudflare/workers-types';
import type { Vertretung } from '../../web/src/lib/minis/dienstwochen';
import { IST_MINI, wer } from './kindrechte';
import type { KindZeile, Satz } from './minisLage';
import type { C } from './mitKonto';

/*
 * Schreiben im Minis-Plan (Entscheidung 0020). In jedem Zug stehen ?1 bis ?4
 * für `wer`, ?5 für den Ausgangsstand, ?6 für das Recht und ab ?7 die Werte.
 */
export type Zug = { sql: string; werte: unknown[] };
const STAND = 'coalesce((SELECT stand FROM minis_stand WHERE raum = ?1), 0) = ?5';

/**
 * Führt alle Züge aus oder keinen: Jeder prüft Recht und Ausgangsstand selbst,
 * der Zähler steigt erst am Schluss. `null`: Recht oder Stand passen nicht.
 */
export async function speichern(
	c: C,
	basis: number,
	recht: { darf: string; wert: string },
	zuege: Zug[]
): Promise<number | null> {
	const db = c.env.DB;
	const werte = [...wer(c.get('ich')), basis, recht.wert];
	const wenn = `${STAND} AND ${recht.darf}`;
	const befehle: D1PreparedStatement[] = zuege.map((z) =>
		db.prepare(z.sql.replaceAll('$WENN', wenn)).bind(...werte, ...z.werte)
	);
	const e = await db.batch<{ stand: number }>([
		...befehle,
		db
			.prepare(
				`INSERT INTO minis_stand (raum, stand) SELECT ?1, ?5 + 1 WHERE ${wenn}
				ON CONFLICT (raum) DO UPDATE SET stand = excluded.stand RETURNING stand`
			)
			.bind(...werte)
	]);
	return e.at(-1)!.results[0]?.stand ?? null;
}
export const veraltet = (c: C) => c.json({ fehler: 'inzwischen-geaendert' }, 409);

/** Ein Zug für eine ganze Liste, keiner für eine leere. */
const mitListe =
	<T>(sql: string) =>
	(liste: readonly T[]): Zug[] =>
		liste.length ? [{ sql, werte: [JSON.stringify(liste)] }] : [];

export const saetzeSetzen = mitListe<Satz>(
	`INSERT INTO minis_saetze (raum, sammlung, id, tag, json)
	SELECT ?1, value ->> '$.sammlung', value ->> '$.id', value ->> '$.tag', value ->> '$.json'
	FROM json_each(?7) WHERE $WENN
	ON CONFLICT (raum, sammlung, id) DO UPDATE SET tag = excluded.tag, json = excluded.json`
);
export const saetzeLoeschen = mitListe<Pick<Satz, 'sammlung' | 'id'>>(
	`DELETE FROM minis_saetze WHERE raum = ?1 AND $WENN AND (sammlung, id) IN
		(SELECT value ->> '$.sammlung', value ->> '$.id' FROM json_each(?7))`
);
export const zeilenSetzen = mitListe<KindZeile>(
	`INSERT INTO minis_kind (raum, sammlung, id, kind, pos, tag, json)
	SELECT ?1, j.value ->> '$.sammlung', j.value ->> '$.id', k.id, j.value ->> '$.pos',
		j.value ->> '$.tag', j.value ->> '$.json'
	FROM json_each(?7) j JOIN kinder k ON k.id = j.value ->> '$.kind' AND ${IST_MINI} WHERE $WENN
	ON CONFLICT (raum, sammlung, id, kind)
	DO UPDATE SET pos = excluded.pos, tag = excluded.tag, json = excluded.json`
);
export const zeilenLoeschen = mitListe<Pick<KindZeile, 'sammlung' | 'id' | 'kind'>>(
	`DELETE FROM minis_kind WHERE raum = ?1 AND $WENN AND (sammlung, id, kind) IN
		(SELECT value ->> '$.sammlung', value ->> '$.id', value ->> '$.kind' FROM json_each(?7))`
);
export const vertretungenSetzen = mitListe<Vertretung & { tag: string }>(
	`INSERT INTO minis_vertretungen
		(raum, id, woche, termin, tag, von, uebernimmt, bestaetigt, automatisch)
	SELECT ?1, j.value ->> '$.id', j.value ->> '$.dienstwocheId', j.value ->> '$.gottesdienstId',
		j.value ->> '$.tag', k.id, u.id,
		CASE WHEN u.id IS NOT NULL AND j.value ->> '$.bestaetigt' = 1 THEN 1 ELSE 0 END,
		coalesce(j.value ->> '$.automatisch', 0)
	FROM json_each(?7) j JOIN kinder k ON k.id = j.value ->> '$.von' AND ${IST_MINI}
	LEFT JOIN kinder u ON u.id = j.value ->> '$.uebernimmt' AND u.raum = ?1 AND u.weg_am IS NULL
	WHERE $WENN
	ON CONFLICT (raum, id) DO UPDATE SET
		uebernimmt = excluded.uebernimmt, bestaetigt = excluded.bestaetigt`
);
export const vertretungenLoeschen = mitListe<Pick<Vertretung, 'id'>>(
	`DELETE FROM minis_vertretungen WHERE raum = ?1 AND $WENN
		AND id IN (SELECT value ->> '$.id' FROM json_each(?7))`
);
