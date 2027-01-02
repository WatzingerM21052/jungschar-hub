import { Hono } from 'hono';
import type { App } from './index';
import { filmAusliefern } from './film';
import { tagVor } from './kindrechte';
import { ausliefern, KENNUNG } from './lager';
import { kennung, type C } from './mitKonto';
import { BETRIEB } from './rollen';
import { FOTO_SICHTBAR } from './zustimmung';

/*
 * Alben der Stufe „Öffentlich“ für Besucher ohne Konto (Entscheidung 0029).
 * Hier gibt es keine Sitzung: Nur was für jede Familie sichtbar wäre, kommt
 * heraus, ohne Namen, Aktion oder Hinweis auf Verborgenes.
 */
export const alben = new Hono<App>();

/** Feste Plätze wie in `kindrechte.ts`, aber ohne Konto. */
const NIEMAND = [BETRIEB, '', 0] as const;
const OFFEN = `(al.raum = ?1 AND al.weg_am IS NULL AND al.sichtbarkeit = 'oeffentlich')`;
const FOTO = `(f.album = al.id AND f.raum = ?1 AND ${FOTO_SICHTBAR})`;

alben.use('*', async (c, next) => {
	await next();
	c.header('X-Robots-Tag', 'noindex, noimageindex');
});

/** Leere Alben stehen nicht da: Dort gäbe es nichts zu sehen. */
alben.get('/', async (c) => {
	const r = await c.env.DB.prepare(
		`SELECT * FROM (SELECT al.id, al.titel, al.tag, al.erstellt,
			(SELECT count(*) FROM fotos f WHERE ${FOTO}) AS anzahl,
			(SELECT f.id FROM fotos f WHERE ${FOTO} ORDER BY f.erstellt, f.id LIMIT 1) AS titelfoto
		FROM alben al WHERE ${OFFEN})
		WHERE anzahl > 0 ORDER BY tag DESC, erstellt DESC, id LIMIT 500`
	)
		.bind(...NIEMAND, tagVor(18))
		.all<Record<string, unknown>>();
	return c.json({ alben: r.results.map(({ erstellt: _, ...a }) => a) });
});

alben.get('/:id', async (c) => {
	const id = kennung(c.req.param('id'));
	if (!id) return c.json({ fehler: 'nicht-gefunden' }, 404);
	const r = await c.env.DB.prepare(
		`SELECT f.id, f.breite, f.hoehe, f.text, f.sekunden FROM fotos f JOIN alben al ON ${OFFEN} AND al.id = ?5
		WHERE ${FOTO} ORDER BY f.erstellt, f.id`
	)
		.bind(...NIEMAND, tagVor(18), id)
		.all();
	return r.results.length
		? c.json({ fotos: r.results })
		: c.json({ fehler: 'nicht-gefunden' }, 404);
});

alben.get('/foto/:id/:groesse', async (c) => {
	const { id, groesse } = c.req.param();
	const da =
		KENNUNG.test(id) &&
		['klein', 'gross', 'film'].includes(groesse) &&
		(await c.env.DB.prepare(
			`SELECT f.film FROM fotos f JOIN alben al ON ${OFFEN} WHERE f.id = ?5 AND ${FOTO}`
		)
			.bind(...NIEMAND, tagVor(18), id)
			.first<{ film: number }>());
	if (da && groesse === 'film')
		return da.film
			? filmAusliefern(c as unknown as C, id, da.film)
			: c.json({ fehler: 'nicht-gefunden' }, 404);
	return da
		? ausliefern(c as unknown as C, `fotos/${id}/${groesse}.jpg`, { typ: 'image/jpeg' })
		: c.json({ fehler: 'nicht-gefunden' }, 404);
});
