import { FAMILIE, VERWALTUNG, wer } from './kindrechte';
import { daten, kennung, protokoll, ungueltig, weg, type eingeloggt } from './mitKonto';

/*
 * Das Protokoll eines Kindes für die Familie (Entscheidung 0027). Die Verwaltung
 * gibt es für einzelne Konten frei. Ob ein Konto noch zum Kind gehört, prüft
 * jeder Abruf neu.
 */
const SEITE = 200;

/** Diese Verbindung `kk` zählt noch: Ab 18 entscheidet ein Mitglied mit eigenem Konto allein (wie `FAMILIE`). */
const GILT = `kk.kind = k.id AND (kk.art = 'selbst' OR k.geburtsdatum IS NULL OR k.geburtsdatum > ?4
	OR NOT EXISTS (SELECT 1 FROM kind_konten s WHERE s.kind = k.id AND s.art = 'selbst'))`;
/** Kind ?5, das die Verwaltung gerade sehen darf. */
const KIND = `k.id = ?5 AND k.raum = ?1 AND k.weg_am IS NULL AND ${VERWALTUNG}`;

/** SQL: Dieses Konto darf das Protokoll des Kindes `k` ansehen. */
export const FREIGEGEBEN = `(${FAMILIE} AND EXISTS (
	SELECT 1 FROM protokoll_freigaben pf WHERE pf.kind = k.id AND pf.zugang = ?2))`;

export function freigabeWege(wege: ReturnType<typeof eingeloggt>): void {
	wege.post('/freigabe/stand', async (c) => {
		const kind = kennung((await daten(c)).kind);
		if (!kind) return ungueltig(c);
		const werte = [...wer(c.get('ich')), kind] as const;
		const [da, konten] = await c.env.DB.batch<Record<string, unknown>>([
			c.env.DB.prepare(`SELECT 1 FROM kinder k WHERE ?4 IS NOT NULL AND ${KIND}`).bind(...werte),
			c.env.DB.prepare(
				`SELECT z.id, z.name, pf.am AS seit FROM kinder k JOIN kind_konten kk ON ${GILT}
				JOIN zugaenge z ON z.id = kk.zugang
				LEFT JOIN protokoll_freigaben pf ON pf.kind = k.id AND pf.zugang = z.id
				WHERE ${KIND} ORDER BY z.name, z.id`
			).bind(...werte)
		]);
		return da.results.length ? c.json({ konten: konten.results }) : weg(c);
	});

	/** Ersetzt die Freigabe. Eine leere Liste nimmt sie zurück. */
	wege.post('/freigabe', async (c) => {
		const d = await daten(c);
		const kind = kennung(d.kind);
		const konten = Array.isArray(d.konten) && d.konten.length <= 20 ? d.konten.map(kennung) : null;
		if (!kind || !konten || konten.includes(null)) return ungueltig(c);
		const liste = JSON.stringify([...new Set(konten)]);
		const werte = [...wer(c.get('ich')), kind, liste] as const;
		const db = c.env.DB;
		const darf = `EXISTS (SELECT 1 FROM kinder k WHERE ${KIND} AND NOT EXISTS (
			SELECT 1 FROM json_each(?6) j WHERE NOT EXISTS (
				SELECT 1 FROM kind_konten kk WHERE kk.zugang = j.value AND ${GILT})))`;
		const [ok] = await db.batch([
			db.prepare(`SELECT 1 WHERE ${darf}`).bind(...werte),
			// Zuerst das Protokoll: Danach ist nicht mehr zu sehen, ob sich etwas ändert.
			db
				.prepare(
					`INSERT INTO zugriffe (id, raum, zugang, aktion, kind, am)
					SELECT ?7, ?1, ?2, iif(json_array_length(?6), 'kind-protokoll-freigegeben',
						'kind-protokoll-zurueckgenommen'), ?5, ?8 WHERE ${darf} AND EXISTS (
						SELECT x FROM (SELECT zugang AS x FROM protokoll_freigaben WHERE kind = ?5
							UNION ALL SELECT value FROM json_each(?6)) GROUP BY x HAVING count(*) = 1)`
				)
				.bind(...werte, crypto.randomUUID(), Date.now()),
			db
				.prepare(
					`DELETE FROM protokoll_freigaben WHERE kind = ?5 AND ${darf}
						AND zugang NOT IN (SELECT value FROM json_each(?6))`
				)
				.bind(...werte),
			db
				.prepare(
					`INSERT OR IGNORE INTO protokoll_freigaben (kind, zugang, am, von)
					SELECT ?5, value, ?7, ?2 FROM json_each(?6) WHERE ${darf}`
				)
				.bind(...werte, Date.now())
		]);
		return ok.results.length ? c.json({ ok: true }) : weg(c);
	});

	/** Die Verwaltung lädt das Protokoll eines Kindes als PDF. Die Einträge kommen über `/liste`. */
	wege.post('/pdf', async (c) => {
		const kind = kennung((await daten(c)).kind);
		if (!kind) return ungueltig(c);
		const db = c.env.DB;
		const [da] = await db.batch([
			db
				.prepare(`SELECT 1 FROM kinder k WHERE ?4 IS NOT NULL AND ${KIND}`)
				.bind(...wer(c.get('ich')), kind),
			db
				.prepare(
					`INSERT INTO zugriffe (id, raum, zugang, aktion, kind, am)
					SELECT ?6, ?1, ?2, 'kind-protokoll-geschickt', k.id, ?7 FROM kinder k
					WHERE ?4 IS NOT NULL AND ${KIND}`
				)
				.bind(...wer(c.get('ich')), kind, crypto.randomUUID(), Date.now())
		]);
		return da.results.length ? c.json({ ok: true }) : weg(c);
	});

	/**
	 * Für die Familie. Namen bekommt sie nur von der Leitung und vom eigenen
	 * Konto: Was ein anderes Konto der Familie getan hat, steht ohne Namen da.
	 */
	wege.post('/familie', async (c) => {
		const d = await daten(c);
		const kind = kennung(d.kind);
		const nach = d.nach as { am?: unknown; id?: unknown } | undefined;
		if (!kind || (nach !== undefined && !(Number.isSafeInteger(nach?.am) && kennung(nach?.id))))
			return ungueltig(c);
		const db = c.env.DB;
		const werte = [...wer(c.get('ich')), kind] as const;
		const [da, liste] = await db.batch<Record<string, unknown>>([
			db
				.prepare(
					`SELECT k.vorname || ' ' || k.nachname AS name FROM kinder k WHERE k.id = ?5 AND ?3 IS NOT NULL AND ${FREIGEGEBEN}`
				)
				.bind(...werte),
			db
				.prepare(
					`SELECT x.id, x.am, '' AS wer, x.aktion, x.kind, x.gruppe, '' AS ziel, x.aktion_id AS aktionId,
						iif(z.id IS NULL, 'Gelöschtes Konto', iif(z.id = ?2 OR EXISTS (SELECT 1 FROM rollen r
							WHERE r.zugang = z.id AND r.art IN ('admin', 'verantwortlich', 'gl', 'minis')),
							z.name, 'Ein Konto der Familie')) AS werName,
						k.vorname || ' ' || k.nachname AS kindName,
						coalesce((SELECT name FROM gruppen WHERE id = x.gruppe AND raum = ?1),
							(SELECT name FROM gruppen_papierkorb WHERE id = x.gruppe AND raum = ?1)) AS gruppeName
					FROM kinder k JOIN zugriffe x ON x.raum = ?1 AND x.kind = k.id
					LEFT JOIN zugaenge z ON z.id = x.zugang AND z.raum = ?1
					WHERE k.id = ?5 AND ?3 IS NOT NULL AND ${FREIGEGEBEN} AND (x.am, x.id) < (?6, ?7)
					ORDER BY x.am DESC, x.id DESC LIMIT ${SEITE + 1}`
				)
				.bind(...werte, (nach?.am as number) ?? Number.MAX_SAFE_INTEGER, (nach?.id as string) ?? '')
		]);
		if (!da.results.length) return weg(c);
		const eintraege = liste.results.slice(0, SEITE);
		const letzter = eintraege.at(-1);
		return c.json({
			name: da.results[0].name,
			eintraege,
			weiter: liste.results.length > SEITE && letzter ? { am: letzter.am, id: letzter.id } : null
		});
	});
}
