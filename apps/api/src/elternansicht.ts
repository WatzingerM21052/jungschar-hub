import type { D1Database } from '@cloudflare/workers-types';
import type { MiddlewareHandler } from 'hono';
import type { App } from './index';
import { zugangAus, type Zugang } from './konto';
import { leitetGruppe, wer } from './kindrechte';

/*
 * „Als Elternteil ansehen“ (Entscheidung 0031): Die Leitung sieht die App wie
 * Eltern einer Gruppe, mit einem Beispielkind statt einer echten Familie.
 *
 * Für diese Anfragen gibt es das eigene Konto nicht. An seine Stelle tritt eines
 * ohne Leitungsrechte, das nur mit dem Beispielkind verbunden ist. So gelten
 * dieselben Abfragen wie für echte Eltern, und niemand sieht hier mehr als sie.
 * Gespeichert ist davon nichts: Konto und Kind stehen nur in der Abfrage.
 */
export const KOPF = 'X-Elternansicht';
/** Kein echtes Konto und kein echtes Kind heißt so: Die haben zufällige Kennungen. */
export const ANSICHT_KONTO = 'elternansicht';
export const ANSICHT_KIND = 'elternansicht-kind';

/** Alles andere ist zu, auch Neues, bis es hier steht. */
const ERLAUBT: readonly RegExp[] = [
	/^GET \/api\/(konto|kinder|aktionen|termine|post|zusagen|galerie|fundbuero|minis)$/,
	/^GET \/api\/(fundbuero\/archiv|abzeichen\/pass)$/,
	/^GET \/api\/fotos\/album\/[^/]+$/,
	/^GET \/api\/anhaenge\/liste\/[^/]+$/,
	// Holt nur den Text eines Briefs.
	/^POST \/api\/post\/lesen$/
];
export const erlaubt = (methode: string, pfad: string): boolean =>
	ERLAUBT.some((r) => r.test(`${methode} ${pfad}`));

/** Text für SQL ohne Anführungszeichen: So kann keine Kennung aus der Abfrage ausbrechen. */
const sqlText = (x: string): string =>
	`CAST(x'${[...new TextEncoder().encode(x)].map((b) => b.toString(16).padStart(2, '0')).join('')}' AS TEXT)`;

/** Datenbank, in der es zusätzlich das Beispielkind gibt. Sie kann nur lesen. */
function mitBeispielkind(db: D1Database, raum: string, gruppe: string): D1Database {
	const [r, g, konto, kind] = [raum, gruppe, ANSICHT_KONTO, ANSICHT_KIND].map(sqlText);
	const dazu = (tabelle: string, spalten: string, werte: string) =>
		`${tabelle} AS NOT MATERIALIZED (SELECT ${spalten} FROM main.${tabelle} UNION ALL SELECT ${werte})`;
	const mit = `WITH ${[
		dazu(
			'kinder',
			'id, raum, vorname, nachname, rufname, geburtsdatum, tshirt, status, erstellt, stand, weg_am',
			`${kind}, ${r}, 'Beispielkind', '', '', NULL, '', 'aktiv', 0, 1, NULL`
		),
		dazu('kind_gruppen', 'kind, gruppe', `${kind}, ${g}`),
		dazu('kind_konten', 'kind, zugang, art, erstellt', `${kind}, ${konto}, 'eltern', 0`),
		dazu('rollen', 'zugang, art, gruppe, erstellt, ursprung', `${konto}, 'eltern', ${g}, 0, 0`)
	].join(', ')} `;
	const nurLesen = {
		prepare(sql: string) {
			if (!/^\s*SELECT\b/i.test(sql)) throw new Error('Elternansicht schreibt nie');
			return db.prepare(mit + sql);
		},
		batch: (schritte: Parameters<D1Database['batch']>[0]) => db.batch(schritte)
	};
	return nurLesen as unknown as D1Database;
}

const kennungAus = (kopf: string): string | null => {
	try {
		return decodeURIComponent(kopf);
	} catch {
		return null;
	}
};

export const elternansicht: MiddlewareHandler<App> = async (c, next) => {
	const kopf = c.req.header(KOPF);
	if (kopf === undefined) return next();
	if (!erlaubt(c.req.method, c.req.path)) return c.json({ fehler: 'nur-ansehen' }, 403);
	const ich = await zugangAus(c);
	if (!ich) return c.json({ fehler: 'ausgeloggt' }, 401);
	const gruppe = kennungAus(kopf);
	// Nur wer die Gruppe leitet. ?4 kommt in der Regel nicht vor, muss aber einen Platz haben.
	const leitet =
		!!gruppe &&
		(await c.env.DB.prepare(`SELECT 1 AS ja WHERE ?4 IS NOT NULL AND ${leitetGruppe('?5')}`)
			.bind(...wer(ich), gruppe)
			.first('ja'));
	if (!leitet) return c.json({ fehler: 'kein-zutritt' }, 403);
	const ansicht: Zugang = {
		id: ANSICHT_KONTO,
		email: '',
		name: 'Beispielfamilie',
		raum: ich.raum,
		testkonto: ich.testkonto,
		stark: false
	};
	c.set('ansicht', ansicht);
	// Nie `c.env` selbst ändern: Das teilen sich gleichzeitige Anfragen.
	c.env = { ...c.env, DB: mitBeispielkind(c.env.DB, ich.raum, gruppe) };
	return next();
};
