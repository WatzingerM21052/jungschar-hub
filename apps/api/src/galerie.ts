import { aktionsMotive } from '../../web/src/lib/aktionsMotive';
import { istEigenesBild } from '../../web/src/lib/eigenesBild';
import { AKTION, DABEI, WARTET } from './aktionen';
import { bildPasst } from './bilder';
import { FAMILIE, IST_LEITUNG, wer } from './kindrechte';
import { daten, eingeloggt, istTag, kennung, protokoll, text, ungueltig, weg } from './mitKonto';
import { FOTO_SICHTBAR, FOTOS_AN, IST_ADMIN } from './zustimmung';

/*
 * Galerie (Entscheidung 0024): Alben, ihre Fotos stehen in `fotos.ts`. Die Leitung der
 * Jungschar verwaltet sie und sieht alle. Familien bekommen nur, was für sie
 * freigegeben ist.
 */
export const TITEL_MAX = 50;

export const galerie = eingeloggt();

/** Ein eigenes Kind hatte bei der Aktion des Albums `al` einen festen Platz, nicht nur die Warteliste. */
const WAR_DABEI = `EXISTS (SELECT 1 FROM aktion_anmeldungen a
	JOIN kinder k ON k.id = a.kind AND k.status = 'aktiv'
	JOIN saetze s ON ${AKTION} AND s.id = a.aktion
	WHERE a.raum = ?1 AND a.aktion = al.aktion AND ${FAMILIE} AND NOT (${WARTET}))`;
/** Einzige Stelle, die entscheidet, wer das Album `al` sieht. */
export const SIEHT = `(${IST_LEITUNG} OR (al.sichtbarkeit IN ('jungschar', 'oeffentlich') AND ${DABEI})
	OR (al.sichtbarkeit = 'teilnehmende' AND ${WAR_DABEI}))`;

galerie.get('/', async (c) => {
	const db = c.env.DB;
	const werte = wer(c.get('ich'));
	const [ich, liste] = await db.batch<Record<string, unknown>>([
		db
			.prepare(
				`SELECT ${IST_LEITUNG} AS leitung, ${IST_ADMIN} AS admin, ${FOTOS_AN} AS fotos WHERE ?1 IS NOT NULL AND ?4 IS NOT NULL`
			)
			.bind(...werte),
		db
			.prepare(
				`SELECT al.id, al.titel, al.tag, al.sichtbarkeit, al.aktion, al.bild, al.erstellt,
					(SELECT count(*) FROM fotos f WHERE f.album = al.id AND f.fertig = 1 AND f.weg_am IS NULL
						AND (${IST_LEITUNG} OR ${FOTO_SICHTBAR})) AS anzahl,
					(SELECT count(*) FROM fotos f WHERE f.album = al.id AND f.fertig = 1 AND f.weg_am IS NULL
						AND f.frei_am IS NULL AND ${IST_LEITUNG} AND (${IST_ADMIN} OR f.von IS NOT ?2)) AS offen
				FROM alben al WHERE al.raum = ?1 AND al.weg_am IS NULL AND ${SIEHT}
				ORDER BY al.tag DESC, al.erstellt DESC, al.id`
			)
			.bind(...werte)
	]);
	return c.json({
		leitung: !!ich.results[0]?.leitung,
		/** Darf dieses Konto den Schalter „Fotos in Alben“ bedienen, und wie steht er? */
		admin: !!ich.results[0]?.admin,
		fotos: !!ich.results[0]?.fotos,
		alben: liste.results.map(({ aktion, offen, ...a }) => ({
			...a,
			...(aktion ? { aktion } : {}),
			...(offen ? { offen } : {})
		}))
	});
});

/** Leitung: anlegen oder ändern. Ein zweiter Versuch nach einem Netzfehler legt nichts doppelt an. */
galerie.post('/speichern', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	const titel = text(d.titel, TITEL_MAX);
	const aktion = d.aktion === null ? null : kennung(d.aktion);
	if (!id || !titel || !istTag(d.tag) || typeof d.neu !== 'boolean') return ungueltig(c);
	if (d.aktion !== null && !aktion) return ungueltig(c);
	if (
		d.sichtbarkeit !== 'jungschar' &&
		d.sichtbarkeit !== 'oeffentlich' &&
		!(d.sichtbarkeit === 'teilnehmende' && aktion)
	)
		return ungueltig(c);
	if (!istEigenesBild(d.bild) && !aktionsMotive.some((m) => m.id === d.bild)) return ungueltig(c);
	const werte = [
		...wer(c.get('ich')),
		id,
		titel,
		d.tag,
		d.sichtbarkeit,
		aktion,
		d.bild as string
	] as const;
	/** Die Aktion gibt es, oder sie stand schon beim Album und wurde inzwischen gelöscht. */
	const aktionPasst = (bisher: string) => `(?9 IS NULL OR ?9 IS ${bisher}
		OR EXISTS (SELECT 1 FROM saetze s WHERE ${AKTION} AND s.id = ?9))`;
	const r = d.neu
		? await c.env.DB.prepare(
				`INSERT INTO alben (id, raum, titel, tag, sichtbarkeit, aktion, bild, erstellt)
				SELECT ?5, ?1, ?6, ?7, ?8, ?9, ?10, ?11
				WHERE ?4 IS NOT NULL AND ${IST_LEITUNG} AND ${aktionPasst('NULL')} AND ${bildPasst('?10')}
				ON CONFLICT (id) DO UPDATE SET titel = excluded.titel, tag = excluded.tag,
					sichtbarkeit = excluded.sichtbarkeit, aktion = excluded.aktion, bild = excluded.bild
				WHERE raum = excluded.raum AND weg_am IS NULL`
			)
				.bind(...werte, Date.now())
				.run()
		: await c.env.DB.prepare(
				`UPDATE alben SET titel = ?6, tag = ?7, sichtbarkeit = ?8, aktion = ?9, bild = ?10
				WHERE id = ?5 AND raum = ?1 AND weg_am IS NULL
					AND ?4 IS NOT NULL AND ${IST_LEITUNG} AND ${aktionPasst('alben.aktion')}
					AND ${bildPasst('?10')}`
			)
				.bind(...werte)
				.run();
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** Leitung: löschen und zurückholen. */
galerie.post('/weg', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	if (!id || typeof d.weg !== 'boolean') return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`UPDATE alben SET weg_am = CASE WHEN ?6 = 1 THEN ?7 END, weg_von = CASE WHEN ?6 = 1 THEN ?2 END
		WHERE id = ?5 AND raum = ?1 AND (weg_am IS NULL) = (?6 = 1)
			AND ?4 IS NOT NULL AND ${IST_LEITUNG}`
		).bind(...wer(c.get('ich')), id, d.weg ? 1 : 0, Date.now()),
		protokoll(c, d.weg ? 'album-geloescht' : 'album-zurueckgeholt', '')
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});
