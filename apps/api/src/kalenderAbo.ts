import type { Context } from 'hono';
import { eigeneDienste } from '../../web/src/lib/minis/dran';
import { kalenderText, type KalenderEintrag } from '../../web/src/lib/minis/ics';
import { zustandAus } from '../../web/src/lib/echt/minisZeilen';
import { DABEI } from './aktionen';
import type { App } from './index';
import { FUEHRT_MINIS, tagVor, VERWALTUNG, wer } from './kindrechte';
import type { Zugang } from './konto';
import { abdruck, alsBase64, zufall } from './krypto';
import { jetztInWien, lageLaden, MINIS_TERMIN } from './minisLage';
import { eingeloggt, type C } from './mitKonto';
import { BETRIEB } from './rollen';
import { FUER_FAMILIE, GRUPPE } from './termine';

/*
 * Kalender-Abo (Entscheidung 0048): Google, Apple und Outlook holen die Termine
 * selbst ab. Sie können sich nicht einloggen, darum ist der Link das Geheimnis.
 * In der Datei stehen nie Namen, nur Titel, Zeit, Ort und Hinweis.
 */
const HOECHSTENS = 400;
/** So oft merkt sich der Server höchstens, dass ein Kalender nachgesehen hat. */
const ABGERUFEN_MS = 60 * 60_000;

type Zeile = { salz: string; stark: number; erstellt: number; abgerufen: number | null };

/** Der Link lässt sich jederzeit neu ausrechnen, in der Datenbank steht er nicht. */
const geheimnis = async (c: C, salz: string) =>
	alsBase64(await c.get('pfeffer')('kalender-abo', `${c.get('ich').id}\n${salz}`))
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/, '');
const fingerabdruck = async (link: string) => alsBase64(await abdruck(`kalender-abo ${link}`));

export const kalenderAbo = eingeloggt();
kalenderAbo.use('*', async (c, next) => {
	const { raum, testkonto } = c.get('ich');
	return raum === BETRIEB && !testkonto ? next() : c.json({ fehler: 'kein-zutritt' }, 403);
});

kalenderAbo.get('/', async (c) => {
	const ich = c.get('ich');
	const z = await c.env.DB.prepare(
		'SELECT salz, stark, erstellt, abgerufen FROM kalender_abos WHERE zugang = ?1'
	)
		.bind(ich.id)
		.first<Zeile>();
	if (!z) return c.json({ aktiv: false });
	// Ohne Passkey oder Code gibt es auch hier keine Leitungsrechte.
	const zeigen = !z.stark || ich.stark;
	return c.json({
		aktiv: true,
		abgerufen: z.abgerufen,
		...(zeigen ? { code: await geheimnis(c, z.salz) } : {})
	});
});

/** Ein neuer Link. Der alte gilt ab sofort nicht mehr. */
kalenderAbo.post('/neu', async (c) => {
	const { id, stark } = c.get('ich');
	const salz = alsBase64(zufall(16));
	const code = await geheimnis(c, salz);
	await c.env.DB.prepare(
		`INSERT OR REPLACE INTO kalender_abos (zugang, salz, abdruck, stark, erstellt)
		VALUES (?1, ?2, ?3, ?4, ?5)`
	)
		.bind(id, salz, await fingerabdruck(code), stark ? 1 : 0, Date.now())
		.run();
	return c.json({ aktiv: true, abgerufen: null, code });
});

kalenderAbo.post('/beenden', async (c) => {
	await c.env.DB.prepare('DELETE FROM kalender_abos WHERE zugang = ?1').bind(c.get('ich').id).run();
	return c.json({ aktiv: false });
});

/* ---------- Die Datei, ohne Login ---------- */

type Termin = {
	id: string;
	start: string;
	ende?: string;
	titel: string;
	ort?: string;
	hinweis?: string;
};
const eintrag = (t: Termin, abgesagt = false): KalenderEintrag => ({
	...{ id: t.id, start: t.start, ende: t.ende, titel: t.titel, ort: t.ort ?? '' },
	...(t.hinweis ? { hinweis: t.hinweis } : {}),
	...(abgesagt ? { abgesagt: true as const } : {})
});

/** Dienste, Extra-Dienste und Proben der eigenen Minis. */
async function minisDienste(db: App['Bindings']['DB'], ich: Zugang): Promise<KalenderEintrag[]> {
	const l = await lageLaden(db, ich, ['einteilung', 'extraMeldungen', 'probenAntworten']);
	const eigene = l.kinder.filter((k) => k.eigen).map((k) => k.id);
	if (!eigene.length && !l.fuehrt) return [];
	const z = zustandAus(l);
	const jetzt = `${tagVor(0)}T00:00`;
	const dienste = eigeneDienste({
		wochen: z.dienstwochen,
		gottesdienste: l.termine,
		vertretungen: l.vertretungen,
		miniIds: eigene,
		jetzt
	});
	const ort = new Map(l.termine.map((t) => [t.id, t.ort]));
	const dabei = (termin: string) =>
		z.minisExtras.some(
			(x) =>
				x.terminId === termin && x.meldungen.some((m) => m.bestaetigt && eigene.includes(m.miniId))
		);
	const keinerKommt = (termin: string) =>
		eigene.every((id) =>
			z.minisProbenAntworten.some((a) => a.terminId === termin && a.miniId === id && !a.kommt)
		);
	return [
		...dienste.map(({ gottesdienst: g }) =>
			eintrag({ ...g, titel: `Ministrieren: ${g.titel}`, ort: ort.get(g.id) })
		),
		...l.minisTermine
			.filter((t) => t.start >= jetzt)
			.filter((t) => l.fuehrt || (t.probe ? !keinerKommt(t.id) : dabei(t.id)))
			.map((t) =>
				eintrag(dabei(t.id) ? { ...t, titel: `Ministrieren: ${t.titel}` } : t, t.abgesagt)
			)
	];
}

/** Alles, was dieses Konto im Kalender sieht. Von Gottesdiensten nur die eigenen Dienste. */
async function eintraege(db: App['Bindings']['DB'], ich: Zugang): Promise<KalenderEintrag[]> {
	const [termine, dienste] = await Promise.all([
		db
			.prepare(
				`SELECT s.json, EXISTS (SELECT 1 FROM saetze x WHERE x.raum = ?1
					AND x.sammlung = 'abgesagt' AND x.id = s.id AND x.geloescht = 0) AS abgesagt
				FROM saetze s
				WHERE s.raum = ?1 AND s.sammlung = 'termine' AND s.geloescht = 0
					AND s.json ->> '$.start' >= ?5 AND coalesce(${MINIS_TERMIN}, 0) = 0
					AND (coalesce(s.json ->> '$.gottesdienst', 0) = 0 OR ${FUEHRT_MINIS})
					AND ${DABEI} AND (${VERWALTUNG} OR ${FUER_FAMILIE} OR (?3 = 1 AND EXISTS (
						SELECT 1 FROM rollen r WHERE r.zugang = ?2 AND r.art = 'gl' AND r.gruppe = ${GRUPPE})))
				ORDER BY s.json ->> '$.start', s.id LIMIT ${HOECHSTENS}`
			)
			.bind(...wer(ich), tagVor(0))
			.all<{ json: string; abgesagt: number }>(),
		minisDienste(db, ich)
	]);
	const eigene = new Set(dienste.map((d) => d.id));
	return [
		...termine.results
			.map((t) => eintrag(JSON.parse(t.json) as Termin, !!t.abgesagt))
			.filter((t) => !eigene.has(t.id)),
		...dienste
	].sort((a, b) => a.start.localeCompare(b.start));
}

/** Falsche und beendete Links klingen gleich. Wer hier fragt, hat keine Sitzung. */
export async function kalenderDatei(c: Context<App>): Promise<Response> {
	const code = /^([\w-]{43})\.ics$/.exec(c.req.param('datei') ?? '')?.[1];
	const db = c.env.DB;
	const wert = code && (await fingerabdruck(code));
	const z =
		wert &&
		(await db
			.prepare(
				`SELECT z.id, z.raum, a.stark, a.abgerufen FROM kalender_abos a JOIN zugaenge z ON z.id = a.zugang
				WHERE a.abdruck = ?1 AND z.raum = ?2 AND z.testkonto = 0`
			)
			.bind(wert, BETRIEB)
			.first<{ id: string; raum: string; stark: number; abgerufen: number | null }>());
	if (!z) return c.json({ fehler: 'nicht-gefunden' }, 404);
	const jetzt = Date.now();
	if ((z.abgerufen ?? 0) < jetzt - ABGERUFEN_MS)
		await db
			.prepare('UPDATE kalender_abos SET abgerufen = ?2 WHERE abdruck = ?1')
			.bind(wert, jetzt)
			.run();
	const ich: Zugang = {
		...{ id: z.id, email: '', name: '', raum: z.raum, testkonto: false, stark: !!z.stark }
	};
	return new Response(kalenderText(await eintraege(db, ich), new Date(jetzt)), {
		headers: {
			'Content-Type': 'text/calendar; charset=utf-8',
			'Content-Disposition': 'inline; filename="jungschar.ics"',
			'X-Robots-Tag': 'noindex'
		}
	});
}
