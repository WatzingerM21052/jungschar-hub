import type { D1Database, R2Bucket } from '@cloudflare/workers-types';
import { jpegPutzen } from './jpeg';
import { JEDE_LEITUNG, wer } from './kindrechte';
import { eingeloggt, ungueltig, weg } from './mitKonto';
import { BETRIEB } from './rollen';

/*
 * Eigene Bilder (Entscheidung 0028) für Aktionen, Alben und Fundstücke. Sie
 * zeigen Sachen und Orte, nie Personen: Sehen darf sie jedes Konto des Raums,
 * hochladen jede Leitung. In den Inhalten steht nur `eigen:<Kennung>`.
 *
 * Die Dateien sind privat. Jeder Abruf geht hier durch und prüft das Konto.
 */
export const GROSS_MAX = 1_500_000;
export const KLEIN_MAX = 200_000;
/** Gratis sind 10 GB. Etwas Luft bleibt, damit nie Kosten entstehen. */
export const SPEICHER_MAX = 8_000_000_000;
/** So lange bleibt ein Bild, das niemand mehr verwendet: Gelöschtes lässt sich zurückholen. */
export const FREI_MS = 40 * 24 * 60 * 60_000;
/** Ein Hochladen, das so lange nicht fertig wurde, kommt nicht mehr. */
const ABGEBROCHEN_MS = 24 * 60 * 60_000;
/** Höchstens so viele Bilder je Nacht, zwei Dateien je Bild. */
const JE_NACHT = 400;

const GROESSEN = ['klein', 'gross'] as const;
type Groesse = (typeof GROESSEN)[number];
const schluessel = (id: string, g: Groesse) => `bilder/${id}/${g}.jpg`;
const KENNUNG = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** SQL: `wert` ist kein eigenes Bild oder eines, das es im Raum ?1 gibt. */
export const bildPasst = (
	wert: string
) => `(${wert} IS NULL OR ${wert} NOT LIKE 'eigen:%' OR EXISTS (
	SELECT 1 FROM bilder b WHERE b.raum = ?1 AND b.fertig = 1 AND 'eigen:' || b.id = ${wert}))`;

export const bilder = eingeloggt(GROSS_MAX + KLEIN_MAX + 10_000);

const teil = async (x: unknown, max: number) =>
	x instanceof File && x.size <= max ? jpegPutzen(new Uint8Array(await x.arrayBuffer())) : null;

/** Die Kennung kommt von der App: Ein zweiter Versuch nach einem Netzfehler belegt nichts doppelt. */
bilder.post('/:id', async (c) => {
	const ich = c.get('ich');
	const id = c.req.param('id');
	const db = c.env.DB;
	const lager = c.env.DATEIEN;
	if (!KENNUNG.test(id)) return ungueltig(c);
	if (ich.raum !== BETRIEB) return weg(c);
	if (!lager) return c.json({ fehler: 'nicht-eingerichtet' }, 503);
	// Zuerst das Recht, dann erst die Datei lesen.
	const darf = await db
		.prepare(`SELECT 1 AS ja WHERE ?1 IS NOT NULL AND ?4 IS NOT NULL AND ${JEDE_LEITUNG}`)
		.bind(...wer(ich))
		.first();
	if (!darf) return weg(c);
	const form = await c.req.formData().catch(() => null);
	const gross = await teil(form?.get('gross'), GROSS_MAX);
	const klein = await teil(form?.get('klein'), KLEIN_MAX);
	if (!gross || !klein) return ungueltig(c);

	// Platz reservieren, bevor etwas gespeichert wird. Prüfen und Zählen in einem Zug.
	const bytes = gross.length + klein.length;
	const [neu, , da] = await db.batch<{ fertig: number }>([
		db
			.prepare(
				`INSERT INTO bilder (id, raum, von, bytes, erstellt)
				SELECT ?5, ?1, ?2, ?6, ?7 WHERE ?4 IS NOT NULL AND ${JEDE_LEITUNG}
					AND (SELECT bytes FROM speicher WHERE id = 1) + ?6 <= ?8
				ON CONFLICT (id) DO NOTHING`
			)
			.bind(...wer(ich), id, bytes, Date.now(), SPEICHER_MAX),
		db.prepare('UPDATE speicher SET bytes = bytes + ?1 WHERE id = 1 AND changes() > 0').bind(bytes),
		db
			.prepare('SELECT fertig FROM bilder WHERE id = ?1 AND raum = ?2 AND von = ?3 AND bytes = ?4')
			.bind(id, ich.raum, ich.id, bytes)
	]);
	const zeile = da.results[0];
	if (!zeile) {
		const vergeben = await db.prepare('SELECT 1 FROM bilder WHERE id = ?1').bind(id).first();
		return vergeben ? weg(c) : c.json({ fehler: 'speicher-voll' }, 507);
	}
	if (!neu.meta.changes && zeile.fertig) return c.json({ ok: true });
	const art = { httpMetadata: { contentType: 'image/jpeg' } };
	await Promise.all([
		lager.put(schluessel(id, 'gross'), gross, art),
		lager.put(schluessel(id, 'klein'), klein, art)
	]);
	await db.prepare('UPDATE bilder SET fertig = 1 WHERE id = ?1').bind(id).run();
	return c.json({ ok: true });
});

bilder.get('/:id/:groesse', async (c) => {
	const { id, groesse } = c.req.param();
	if (!KENNUNG.test(id) || !(GROESSEN as readonly string[]).includes(groesse)) return weg(c);
	const da = await c.env.DB.prepare(
		'SELECT 1 FROM bilder WHERE id = ?1 AND raum = ?2 AND fertig = 1'
	)
		.bind(id, c.get('ich').raum)
		.first();
	if (!da) return weg(c);
	// Der Inhalt zu einer Kennung ändert sich nie. Gefragt wird trotzdem jedes Mal, wegen des Kontos.
	const etag = `"${id}-${groesse}"`;
	const kopf = { 'Cache-Control': 'private, no-cache', ETag: etag };
	if (c.req.header('If-None-Match')?.includes(etag)) return c.body(null, 304, kopf);
	const datei = await c.env.DATEIEN?.get(schluessel(id, groesse as Groesse));
	if (!datei) return weg(c);
	return c.body(datei.body as unknown as ReadableStream, 200, {
		...kopf,
		'Content-Type': 'image/jpeg',
		'Content-Length': String(datei.size),
		'Content-Security-Policy': "default-src 'none'; sandbox"
	});
});

/**
 * Wo Inhalte auf ein eigenes Bild zeigen. Fehlt hier eine Stelle, verschwinden
 * dort die Bilder. Ausgetragene Fundstücke brauchen keines mehr, das Archiv zeigt es nicht.
 */
const VERWENDET = `SELECT bild AS wert FROM alben UNION SELECT bild FROM fundstuecke WHERE weg IS NULL
	UNION SELECT json ->> '$.motiv' FROM saetze WHERE raum = '${BETRIEB}'
	UNION SELECT json ->> '$.bild' FROM saetze WHERE raum = '${BETRIEB}'`;

/**
 * Räumt Bilder weg, die niemand mehr verwendet, und abgebrochenes Hochladen.
 * Zuerst die Dateien, dann die Zeilen: Scheitert etwas, versucht es die nächste Nacht noch einmal.
 */
export async function alteBilderLoeschen(
	db: D1Database,
	lager: Pick<R2Bucket, 'delete'> | undefined,
	jetzt = Date.now()
): Promise<void> {
	if (!lager) return;
	const [, , alt] = await db.batch<{ id: string }>([
		db.prepare(
			`UPDATE bilder SET frei_seit = NULL WHERE frei_seit IS NOT NULL
				AND 'eigen:' || id IN (SELECT wert FROM (${VERWENDET}) WHERE wert IS NOT NULL)`
		),
		db
			.prepare(
				`UPDATE bilder SET frei_seit = ?1 WHERE frei_seit IS NULL
				AND 'eigen:' || id NOT IN (SELECT wert FROM (${VERWENDET}) WHERE wert IS NOT NULL)`
			)
			.bind(jetzt),
		db
			.prepare(
				`SELECT id FROM bilder WHERE frei_seit <= ?1 OR (fertig = 0 AND erstellt <= ?2) LIMIT ${JE_NACHT}`
			)
			.bind(jetzt - FREI_MS, jetzt - ABGEBROCHEN_MS)
	]);
	const ids = alt.results.map((x) => x.id);
	if (ids.length) await lager.delete(ids.flatMap((id) => GROESSEN.map((g) => schluessel(id, g))));
	await db.batch([
		db
			.prepare(
				"UPDATE fundstuecke SET bild = NULL WHERE bild IN (SELECT 'eigen:' || value FROM json_each(?1))"
			)
			.bind(JSON.stringify(ids)),
		db
			.prepare('DELETE FROM bilder WHERE id IN (SELECT value FROM json_each(?1))')
			.bind(JSON.stringify(ids)),
		db.prepare(
			'UPDATE speicher SET bytes = (SELECT coalesce(sum(bytes), 0) FROM bilder) WHERE id = 1'
		)
	]);
}
