import { istEigenesBild } from '../../web/src/lib/eigenesBild';
import { fundBilder } from '../../web/src/lib/fundBilder';
import { bildPasst } from './bilder';
import { JEDE_LEITUNG, tagVor, wer } from './kindrechte';
import { daten, eingeloggt, istTag, kennung, protokoll, text, ungueltig, weg } from './mitKonto';

/*
 * Fundbüro (Entscheidung 0023). Alle Konten des Raums sehen, was da liegt und
 * ob sich schon jemand gemeldet hat. Wer das war, erfährt nur die Leitung.
 */
export const WAS_MAX = 40;
export const BESCHREIBUNG_MAX = 80;
export const WO_MAX = 40;

export const fundbuero = eingeloggt();

/** Wer sich wann gemeldet hat, nur für die Leitung. `f` ist das Fundstück. */
const MELDUNGEN = `CASE WHEN ${JEDE_LEITUNG} THEN (
	SELECT json_group_array(json_object('name', x.name, 'am', x.am)) FROM (
		SELECT z.name, m.am FROM fund_meldungen m JOIN zugaenge z ON z.id = m.zugang
		WHERE m.fund = f.id ORDER BY m.am, z.id) x
) END`;
const VON_MIR = 'EXISTS (SELECT 1 FROM fund_meldungen m WHERE m.fund = f.id AND m.zugang = ?2)';

type Stueck = Record<'id' | 'was' | 'beschreibung' | 'wo' | 'gefunden', string>;
type Zeile = Stueck & {
	bild: string | null;
	gemeldet: number;
	vonMir: number;
	meldungen: string | null;
	leitung: number;
};

fundbuero.get('/', async (c) => {
	const db = c.env.DB;
	const [ich, liste] = await db.batch<Record<string, unknown>>([
		db
			.prepare(`SELECT ${JEDE_LEITUNG} AS leitung WHERE ?1 IS NOT NULL AND ?4 IS NOT NULL`)
			.bind(...wer(c.get('ich'))),
		db
			.prepare(
				`SELECT f.id, f.was, f.beschreibung, f.wo, f.gefunden, f.bild,
					EXISTS (SELECT 1 FROM fund_meldungen m WHERE m.fund = f.id) AS gemeldet,
					${VON_MIR} AS vonMir, ${MELDUNGEN} AS meldungen
				FROM fundstuecke f WHERE f.raum = ?1 AND f.weg IS NULL AND ?4 IS NOT NULL
				ORDER BY f.erstellt DESC, f.id`
			)
			.bind(...wer(c.get('ich')))
	]);
	return c.json({
		leitung: !!ich.results[0]?.leitung,
		fundstuecke: (liste.results as Zeile[]).map(({ meldungen, bild, ...f }) => ({
			...f,
			...(bild ? { bild } : {}),
			gemeldet: !!f.gemeldet,
			vonMir: !!f.vonMir,
			...(meldungen ? { meldungen: JSON.parse(meldungen) as object[] } : {})
		}))
	});
});

/**
 * Ausgetragenes (Entscheidung 0025): die Leitung alles, andere nur, was sie
 * selbst gemeldet hatten, und nie, wer es ausgetragen hat.
 */
fundbuero.get('/archiv', async (c) => {
	const r = await c.env.DB.prepare(
		`SELECT f.id, f.was, f.beschreibung, f.wo, f.gefunden, f.weitergegeben, f.weg_am AS am,
			CASE WHEN ${JEDE_LEITUNG} THEN (SELECT name FROM zugaenge WHERE id = f.weg_von) END AS von,
			${VON_MIR} AS vonMir, ${MELDUNGEN} AS meldungen
		FROM fundstuecke f
		WHERE f.raum = ?1 AND f.weg = 'abgeholt' AND ?4 IS NOT NULL AND (${JEDE_LEITUNG} OR ${VON_MIR})
		ORDER BY f.weg_am DESC, f.id`
	)
		.bind(...wer(c.get('ich')))
		.all<
			Stueck & {
				weitergegeben: number;
				am: number;
				von: string | null;
				vonMir: number;
				meldungen: string | null;
			}
		>();
	return c.json({
		erledigt: r.results.map(({ weitergegeben, von, meldungen, ...f }) => ({
			...f,
			art: weitergegeben ? 'weitergegeben' : 'abgeholt',
			vonMir: !!f.vonMir,
			...(von ? { von } : {}),
			...(meldungen ? { meldungen: JSON.parse(meldungen) as object[] } : {})
		}))
	});
});

/**
 * Leitung: eintragen oder ändern. Die Kennung kommt von der App, ein zweiter
 * Versuch nach einem Netzfehler legt nichts doppelt an.
 */
fundbuero.post('/speichern', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	const was = text(d.was, WAS_MAX);
	const beschreibung = text(d.beschreibung, BESCHREIBUNG_MAX);
	const wo = text(d.wo, WO_MAX);
	const bild = d.bild ?? null;
	if (!id || !was || beschreibung === null || wo === null || typeof d.neu !== 'boolean')
		return ungueltig(c);
	if (!istTag(d.gefunden) || d.gefunden > tagVor(0)) return ungueltig(c);
	if (bild !== null && !istEigenesBild(bild) && !(fundBilder as readonly unknown[]).includes(bild))
		return ungueltig(c);
	const werte = [...wer(c.get('ich')), id, was, beschreibung, wo, d.gefunden, bild] as const;
	const r = d.neu
		? await c.env.DB.prepare(
				`INSERT INTO fundstuecke (id, raum, was, beschreibung, wo, gefunden, bild, erstellt)
				SELECT ?5, ?1, ?6, ?7, ?8, ?9, ?10, ?11 WHERE ?4 IS NOT NULL AND ${JEDE_LEITUNG}
					AND ${bildPasst('?10')}
				ON CONFLICT (id) DO UPDATE SET was = excluded.was, beschreibung = excluded.beschreibung,
					wo = excluded.wo, gefunden = excluded.gefunden, bild = excluded.bild
				WHERE raum = excluded.raum AND weg IS NULL`
			)
				.bind(...werte, Date.now())
				.run()
		: await c.env.DB.prepare(
				`UPDATE fundstuecke SET was = ?6, beschreibung = ?7, wo = ?8, gefunden = ?9, bild = ?10
				WHERE id = ?5 AND raum = ?1 AND weg IS NULL AND ?4 IS NOT NULL AND ${JEDE_LEITUNG}
					AND ${bildPasst('?10')}`
			)
				.bind(...werte)
				.run();
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

const WEGE: readonly unknown[] = [null, 'abgeholt', 'weitergegeben', 'geloescht'];
/** Leitung: abgeholt, weitergegeben oder aus Versehen eingetragen. `null` hängt es wieder auf, samt Meldungen. */
fundbuero.post('/weg', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	if (!id || !WEGE.includes(d.weg)) return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`UPDATE fundstuecke SET weg = CASE ?6 WHEN 'weitergegeben' THEN 'abgeholt' ELSE ?6 END,
			weitergegeben = ?6 IS 'weitergegeben', weg_am = CASE WHEN ?6 IS NULL THEN NULL ELSE ?7 END,
			weg_von = CASE WHEN ?6 IS NULL THEN NULL ELSE ?2 END
		WHERE id = ?5 AND raum = ?1 AND (weg IS NULL) = (?6 IS NOT NULL)
			AND ?4 IS NOT NULL AND ${JEDE_LEITUNG}`
		).bind(...wer(c.get('ich')), id, d.weg as string | null, Date.now()),
		protokoll(
			c,
			d.weg === null
				? 'fundstueck-zurueckgeholt'
				: d.weg === 'geloescht'
					? 'fundstueck-geloescht'
					: 'fundstueck-ausgetragen',
			''
		)
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** „Das gehört uns!“ und zurück, immer nur für das eigene Konto, auch wenn sich schon jemand gemeldet hat. */
fundbuero.post('/melden', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	if (!id || typeof d.ja !== 'boolean') return ungueltig(c);
	const ich = c.get('ich');
	const db = c.env.DB;
	const darf = 'SELECT 1 FROM fundstuecke WHERE id = ?1 AND raum = ?2 AND weg IS NULL';
	const [ok] = await db.batch([
		db.prepare(darf).bind(id, ich.raum),
		d.ja
			? db
					.prepare(
						`INSERT INTO fund_meldungen (fund, zugang, am) SELECT ?1, ?3, ?4 WHERE EXISTS (${darf})
						ON CONFLICT DO NOTHING`
					)
					.bind(id, ich.raum, ich.id, Date.now())
			: db
					.prepare(
						`DELETE FROM fund_meldungen WHERE fund = ?1 AND zugang = ?3 AND EXISTS (${darf})`
					)
					.bind(id, ich.raum, ich.id)
	]);
	return ok.results.length ? c.json({ ok: true }) : weg(c);
});
