import type { D1Database, R2Bucket } from '@cloudflare/workers-types';
import { tagPlus } from '../../web/src/lib/minis/dienstwochen';
import { EXTRA_LOESCH_TAGE } from '../../web/src/lib/minis/extras';
import { ANFRAGE_MS, giltBis } from './aufraeumen';
import { FREI_MS } from './bilder';
import { jpegPutzen } from './jpeg';
import { FAMILIE, FUEHRT_MINIS, IST_MINI, JEDE_LEITUNG, wer } from './kindrechte';
import { ablegen, ABGEBROCHEN_MS, ausliefern, KENNUNG, passtNoch } from './lager';
import { jetztInWien } from './minisLage';
import { daten, eingeloggt, kennung, protokoll, text, ungueltig, weg } from './mitKonto';
import { BETRIEB } from './rollen';

/*
 * Anhänge (Entscheidung 0029): PDF oder Bild bei Ideen (nur für die Leitung)
 * und bei Extra-Diensten der Minis (auch für deren Familien). Auf einer Parte
 * stehen Namen, darum verschwindet dieser Anhang ein paar Tage nach dem Dienst.
 */
export const ANHANG_MAX = 10_000_000;
export const ANHANG_NAME_MAX = 80;
export const JE_ZIEL = 10;
const JE_NACHT = 400;
export const IDEEN = ['spiele', 'gruppenstunden', 'spielgeschichten'] as const;
const IDEE = `(${IDEEN.map((s) => `'${s}'`).join(', ')})`;
const schluessel = (id: string) => `anhaenge/${id}`;

/** Den Dienst zum Anhang `a` gibt es, und er ist höchstens ein paar Tage her. */
const DIENST_GILT = (
	sammlung: string,
	ziel: string,
	grenze: string
) => `(${sammlung} = 'extras' AND EXISTS (
	SELECT 1 FROM minis_saetze m WHERE m.raum = '${BETRIEB}' AND m.sammlung = 'extras' AND m.id = ${ziel}
		AND ${giltBis('m')} >= ${grenze}))`;
const IDEE_DA = (sammlung: string, ziel: string) => `(${sammlung} IN ${IDEE} AND EXISTS (
	SELECT 1 FROM saetze s WHERE s.raum = '${BETRIEB}' AND s.sammlung = ${sammlung} AND s.id = ${ziel}
		AND s.geloescht = 0))`;
/** ?5: ältester Tag, dessen Dienst noch einen Anhang haben darf. */
const DARF_SEHEN = `(a.raum = ?1 AND a.fertig = 1 AND a.weg_am IS NULL AND (
	(${IDEE_DA('a.sammlung', 'a.ziel')} AND ${JEDE_LEITUNG})
	OR (${DIENST_GILT('a.sammlung', 'a.ziel', '?5')} AND (${FUEHRT_MINIS}
		OR EXISTS (SELECT 1 FROM kinder k WHERE ${IST_MINI} AND ${FAMILIE})))))`;
/** Ändern darf bei Ideen jede Leitung, bei Diensten nur, wer den Plan führt. */
const DARF_AENDERN = (sammlung: string) =>
	`(CASE WHEN ${sammlung} = 'extras' THEN ${FUEHRT_MINIS} ELSE ${JEDE_LEITUNG} END)`;
const grenze = (jetzt = Date.now()) => tagPlus(jetztInWien(jetzt).slice(0, 10), -EXTRA_LOESCH_TAGE);

export const anhaenge = eingeloggt(ANHANG_MAX + 10_000);

/** Anhänge einer Idee oder, ohne `ziel`, aller Dienste. */
anhaenge.get('/liste/:sammlung', async (c) => {
	const ziel = c.req.query('ziel');
	const r = await c.env.DB.prepare(
		`SELECT a.id, a.ziel, a.name, a.typ, a.bytes AS groesse FROM anhaenge a
		WHERE a.sammlung = ?6 AND (?7 IS NULL OR a.ziel = ?7) AND ${DARF_SEHEN}
		ORDER BY a.erstellt, a.id`
	)
		.bind(...wer(c.get('ich')), grenze(), c.req.param('sammlung'), ziel ?? null)
		.all();
	return c.json({ anhaenge: r.results });
});

/** Nur was wirklich PDF oder JPEG ist. Der Name und der gemeldete Typ zählen nicht. */
async function pruefen(x: unknown) {
	if (!(x instanceof File) || x.size > ANHANG_MAX) return null;
	const roh = new Uint8Array(await x.arrayBuffer());
	const alsText = (b: Uint8Array) => String.fromCharCode(...b);
	if (alsText(roh.subarray(0, 5)) === '%PDF-')
		return alsText(roh.subarray(-1024)).includes('%%EOF')
			? { inhalt: roh, typ: 'application/pdf' }
			: null;
	const inhalt = jpegPutzen(roh);
	return inhalt && { inhalt, typ: 'image/jpeg' };
}
/** Ein Name ohne Zeichen, die in einem Dateinamen stören. */
const dateiname = (x: unknown) => {
	const t = text(x, ANHANG_NAME_MAX);
	return t && !/[\p{Cc}\p{Cf}/\\]/u.test(t) ? t : null;
};

anhaenge.post('/name', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	const name = dateiname(d.name);
	if (!id || !name) return ungueltig(c);
	const r = await c.env.DB.prepare(
		`UPDATE anhaenge AS a SET name = ?6 WHERE a.id = ?7 AND ${DARF_SEHEN} AND ${DARF_AENDERN('a.sammlung')}`
	)
		.bind(...wer(c.get('ich')), grenze(), name, id)
		.run();
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** Löschen und zurückholen. */
anhaenge.post('/weg', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	if (!id || typeof d.weg !== 'boolean') return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`UPDATE anhaenge AS a SET weg_am = CASE WHEN ?6 = 1 THEN ?7 END
			WHERE a.id = ?5 AND a.raum = ?1 AND (a.weg_am IS NULL) = (?6 = 1)
				AND ?4 IS NOT NULL AND ${DARF_AENDERN('a.sammlung')}`
		).bind(...wer(c.get('ich')), id, d.weg ? 1 : 0, Date.now()),
		protokoll(c, d.weg ? 'anhang-geloescht' : 'anhang-zurueckgeholt', '')
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

anhaenge.post('/:sammlung/:ziel/:id', async (c) => {
	const ich = c.get('ich');
	const { sammlung, id } = c.req.param();
	const ziel = kennung(c.req.param('ziel'));
	const lager = c.env.DATEIEN;
	if (!KENNUNG.test(id) || !ziel || ![...IDEEN, 'extras'].includes(sammlung)) return ungueltig(c);
	if (ich.raum !== BETRIEB) return weg(c);
	if (!lager) return c.json({ fehler: 'nicht-eingerichtet' }, 503);
	const db = c.env.DB;
	const darf = `(${DARF_AENDERN('?6')} AND (${IDEE_DA('?6', '?7')} OR ${DIENST_GILT('?6', '?7', '?5')}))`;
	const werte = [...wer(ich), grenze(), sammlung, ziel] as const;
	// Zuerst das Recht, dann erst die Datei lesen.
	const da = await db
		.prepare(
			`SELECT (SELECT count(*) FROM anhaenge WHERE raum = ?1 AND sammlung = ?6 AND ziel = ?7
				AND weg_am IS NULL AND id <> ?8) AS n WHERE ?4 IS NOT NULL AND ${darf}`
		)
		.bind(...werte, id)
		.first<{ n: number }>();
	if (!da) return weg(c);
	if (da.n >= JE_ZIEL) return c.json({ fehler: 'zu-viele' }, 409);
	const form = await c.req.formData().catch(() => null);
	const name = dateiname(form?.get('name'));
	const datei = await pruefen(form?.get('datei'));
	if (!name || !datei) return ungueltig(c);
	return ablegen(
		c,
		lager,
		'anhaenge',
		id,
		db
			.prepare(
				`INSERT INTO anhaenge (id, raum, sammlung, ziel, name, typ, von, bytes, erstellt)
				SELECT ?8, ?1, ?6, ?7, ?9, ?10, ?2, ?11, ?12
				WHERE ?4 IS NOT NULL AND ${darf} AND ${passtNoch('?11')}
				ON CONFLICT (id) DO NOTHING`
			)
			.bind(...werte, id, name, datei.typ, datei.inhalt.length, Date.now()),
		[{ schluessel: schluessel(id), inhalt: datei.inhalt, typ: datei.typ }]
	);
});

/** Immer als Datei zum Speichern, nie als Seite in der App. */
anhaenge.get('/datei/:id', async (c) => {
	const a = await c.env.DB.prepare(
		`SELECT a.name, a.typ FROM anhaenge a WHERE a.id = ?6 AND ${DARF_SEHEN}`
	)
		.bind(...wer(c.get('ich')), grenze(), c.req.param('id'))
		.first<{ name: string; typ: string }>();
	if (!a) return weg(c);
	const endung = a.typ === 'application/pdf' ? '.pdf' : '.jpg';
	return ausliefern(c, schluessel(c.req.param('id')), {
		typ: a.typ,
		name: a.name.toLowerCase().endsWith(endung) ? a.name : a.name + endung
	});
});

/** Zuerst die Dateien, dann die Zeilen: Scheitert etwas, versucht es die nächste Nacht noch einmal. */
export async function alteAnhaengeLoeschen(
	db: D1Database,
	lager: Pick<R2Bucket, 'delete'> | undefined,
	jetzt = Date.now()
): Promise<void> {
	if (!lager) return;
	const da = IDEE_DA('anhaenge.sammlung', 'anhaenge.ziel');
	const [, , alt] = await db.batch<{ id: string }>([
		db.prepare(`UPDATE anhaenge SET frei_seit = NULL WHERE frei_seit IS NOT NULL AND ${da}`),
		db
			.prepare(
				`UPDATE anhaenge SET frei_seit = ?1 WHERE frei_seit IS NULL AND sammlung <> 'extras' AND NOT ${da}`
			)
			.bind(jetzt),
		db
			.prepare(
				`SELECT a.id FROM anhaenge a WHERE a.weg_am <= ?1 OR a.frei_seit <= ?2
					OR (a.fertig = 0 AND a.erstellt <= ?3)
					OR (a.sammlung = 'extras' AND a.erstellt <= ?3 AND NOT ${DIENST_GILT('a.sammlung', 'a.ziel', '?4')})
				LIMIT ${JE_NACHT}`
			)
			.bind(jetzt - ANFRAGE_MS, jetzt - FREI_MS, jetzt - ABGEBROCHEN_MS, grenze(jetzt))
	]);
	if (!alt.results.length) return;
	const ids = alt.results.map((x) => x.id);
	await lager.delete(ids.map(schluessel));
	await db
		.prepare('DELETE FROM anhaenge WHERE id IN (SELECT value FROM json_each(?1))')
		.bind(JSON.stringify(ids))
		.run();
}
