import type { D1Database, D1PreparedStatement, R2Bucket } from '@cloudflare/workers-types';
import { weg, type C } from './mitKonto';

/*
 * Dateien ablegen (Entscheidungen 0028 und 0029). Der Speicher ist privat,
 * jeder Abruf geht durch den Server und prüft das Konto.
 */
/** Gratis sind 10 GB. Etwas Luft bleibt, damit nie Kosten entstehen. */
export const SPEICHER_MAX = 8_000_000_000;
/** Ein Hochladen, das so lange nicht fertig wurde, kommt nicht mehr. */
export const ABGEBROCHEN_MS = 24 * 60 * 60_000;
/** SQL: `bytes` (ein Platzhalter) passt noch in den Speicher. */
export const passtNoch = (bytes: string) =>
	`(SELECT bytes FROM speicher WHERE id = 1) + ${bytes} <= ${SPEICHER_MAX}`;

export const KENNUNG = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
type Tabelle = 'bilder' | 'fotos' | 'anhaenge';
export type Datei = {
	schluessel: string;
	inhalt: Uint8Array<ArrayBuffer>;
	typ: string;
};

/**
 * Platz reservieren, speichern, fertig melden. `einfuegen` prüft Recht und
 * Platz und tut bei bekannter Kennung nichts: Ein zweiter Versuch nach einem
 * Netzfehler belegt nichts doppelt.
 */
export async function ablegen(
	c: C,
	lager: R2Bucket,
	tabelle: Tabelle,
	id: string,
	einfuegen: D1PreparedStatement,
	dateien: Datei[],
	/** So viele Bytes kommen noch extra nach. Erst dann ist es fertig. */
	spaeter = 0
) {
	const db = c.env.DB;
	const ich = c.get('ich');
	const bytes = dateien.reduce((s, d) => s + d.inhalt.length, spaeter);
	const [neu, , da, platz] = await db.batch<{ fertig?: number; ja?: number }>([
		einfuegen,
		db.prepare('UPDATE speicher SET bytes = bytes + ?1 WHERE id = 1 AND changes() > 0').bind(bytes),
		db
			.prepare(
				`SELECT fertig FROM ${tabelle} WHERE id = ?1 AND raum = ?2 AND von = ?3 AND bytes = ?4`
			)
			.bind(id, ich.raum, ich.id, bytes),
		db.prepare(`SELECT ${passtNoch('?1')} AS ja`).bind(bytes)
	]);
	const zeile = da.results[0];
	if (!zeile) return platz.results[0]?.ja ? weg(c) : c.json({ fehler: 'speicher-voll' }, 507);
	if (!neu.meta.changes && zeile.fertig) return c.json({ ok: true });
	await Promise.all(
		dateien.map((d) =>
			lager.put(d.schluessel, d.inhalt, {
				httpMetadata: { contentType: d.typ }
			})
		)
	);
	if (!spaeter) await db.prepare(`UPDATE ${tabelle} SET fertig = 1 WHERE id = ?1`).bind(id).run();
	return c.json({ ok: true });
}

/** Der Inhalt zu einer Kennung ändert sich nie. Gefragt wird trotzdem jedes Mal, wegen des Kontos. */
export async function ausliefern(
	c: C,
	schluessel: string,
	{ typ, name }: { typ: string; name?: string }
) {
	const etag = `"${schluessel.replace(/[^\w-]/g, '-')}"`;
	const kopf = { 'Cache-Control': 'private, no-cache', ETag: etag };
	if (c.req.header('If-None-Match')?.includes(etag)) return c.body(null, 304, kopf);
	const datei = await c.env.DATEIEN?.get(schluessel);
	if (!datei) return weg(c);
	return c.body(datei.body as unknown as ReadableStream, 200, {
		...kopf,
		'Content-Type': typ,
		'Content-Length': String(datei.size),
		'Content-Security-Policy': "default-src 'none'; sandbox",
		'X-Content-Type-Options': 'nosniff',
		...(name
			? {
					'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (z) => `%${z.charCodeAt(0).toString(16)}`)}`
				}
			: {})
	});
}

/** Nach dem Aufräumen neu zählen, über alles, was Platz braucht. */
export const speicherZaehlen = (db: D1Database) =>
	db.prepare(
		`UPDATE speicher SET bytes = (SELECT coalesce(sum(bytes), 0) FROM (
			SELECT bytes FROM bilder UNION ALL SELECT bytes FROM fotos UNION ALL SELECT bytes FROM anhaenge))
		WHERE id = 1`
	);
