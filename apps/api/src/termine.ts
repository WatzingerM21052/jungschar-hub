import { DABEI } from './aktionen';
import { FAMILIE, FUEHRT_MINIS, IST_LEITUNG, IST_MINI, tagVor, wer } from './kindrechte';
import { MINIS_TERMIN } from './minisLage';
import { eingeloggt } from './mitKonto';

/*
 * Kalender für Familien und Minis-Verantwortliche (Entscheidung 0036), nur zum
 * Lesen. Die Leitung arbeitet mit `/api/inhalte`. Extra-Dienste und
 * Proben der Minis kommen mit dem Minis-Plan (`/api/minis`).
 */
const HOECHSTENS = 1000;

export const GRUPPE = `(s.json ->> '$.gruppe')`;
/** Eigene Kinder, `k` ist das Kind. */
const MEINS = `k.status = 'aktiv' AND ${FAMILIE}`;
const ALS_ELTERN = `EXISTS (
	SELECT 1 FROM kind_konten ke WHERE ke.kind = k.id AND ke.zugang = ?2 AND ke.art = 'eltern')`;

/** Eigene Kinder, deren Eltern zum Elternabend `s` eingeladen sind. */
const EINGELADEN = `saetze e, json_each(e.json, '$.gruppen') g JOIN kinder k
	WHERE e.raum = ?1 AND e.sammlung = 'elternabende' AND e.geloescht = 0
		AND e.id = s.json ->> '$.elternabendId' AND ${MEINS} AND ${ALS_ELTERN}
		AND (g.value = 'alle' OR EXISTS (
			SELECT 1 FROM kind_gruppen kg WHERE kg.kind = k.id AND kg.gruppe = g.value))`;

/**
 * Was ein Termin die Familie angeht. Die Sondergruppen sind einzeln genannt:
 * Termine einer gelöschten Gruppe sieht so nur die Leitung.
 */
export const FUER_FAMILIE = `(${GRUPPE} IN ('pfarre', 'aktion')
	OR EXISTS (SELECT 1 FROM kinder k JOIN kind_gruppen kg ON kg.kind = k.id
		WHERE kg.gruppe = ${GRUPPE} AND ${MEINS})
	OR (${GRUPPE} = 'minis' AND (${FUEHRT_MINIS}
		OR EXISTS (SELECT 1 FROM kinder k WHERE ${IST_MINI} AND ${FAMILIE})))
	OR (${GRUPPE} = 'eltern' AND EXISTS (SELECT 1 FROM ${EINGELADEN})))`;

/** Nur diese Felder gehen hinaus. Wer sonst dabei ist und das Programm bleiben da. */
const FELDER = [
	...(['id', 'start', 'ende', 'titel', 'ort', 'gruppe', 'hinweis', 'aktionId'] as const),
	...(['gottesdienst', 'feiertag', 'elternabendId'] as const)
];

export const termine = eingeloggt();

termine.get('/', async (c) => {
	const werte = wer(c.get('ich'));
	const [liste, kinder, gruppen] = await c.env.DB.batch<Record<string, unknown>>([
		c.env.DB.prepare(
			`SELECT s.json, EXISTS (SELECT 1 FROM saetze x WHERE x.raum = ?1
				AND x.sammlung = 'abgesagt' AND x.id = s.id AND x.geloescht = 0) AS abgesagt,
				CASE WHEN ${GRUPPE} = 'eltern' THEN
					(SELECT json_group_array(DISTINCT k.id) FROM ${EINGELADEN}) END AS fuer
			FROM saetze s
			WHERE s.raum = ?1 AND s.sammlung = 'termine' AND s.geloescht = 0
				AND s.json ->> '$.start' >= ?5 AND coalesce(${MINIS_TERMIN}, 0) = 0
				AND ${DABEI} AND ${FUER_FAMILIE}
			ORDER BY s.json ->> '$.start' DESC, s.id LIMIT ${HOECHSTENS}`
		).bind(...werte, tagVor(1)),
		// „minis“ heißt im Kalender die Gruppe, die als Minis-Gruppe festgelegt ist.
		c.env.DB.prepare(
			`SELECT k.id, k.vorname, k.rufname, ${IST_MINI} AS mini,
				(SELECT json_group_array(kg.gruppe) FROM kind_gruppen kg WHERE kg.kind = k.id) AS gruppen
			FROM kinder k WHERE ${MEINS} ORDER BY k.vorname, k.id`
		).bind(...werte),
		// Die Leitung sieht die Termine aller Gruppen und braucht dazu ihre Namen.
		c.env.DB.prepare(
			`SELECT g.id, g.name FROM gruppen g WHERE g.raum = ?1 AND (${IST_LEITUNG} OR EXISTS (
				SELECT 1 FROM kinder k JOIN kind_gruppen kg ON kg.kind = k.id AND kg.gruppe = g.id
				WHERE ${MEINS})) ORDER BY g.name, g.id`
		).bind(...werte)
	]);
	return c.json({
		termine: liste.results.map((z) => {
			const t = JSON.parse(z.json as string) as Record<string, unknown>;
			return {
				...Object.fromEntries(FELDER.filter((f) => t[f] !== undefined).map((f) => [f, t[f]])),
				...(z.fuer ? { fuer: JSON.parse(z.fuer as string) as string[] } : {}),
				...(z.abgesagt ? { abgesagt: true } : {})
			};
		}),
		kinder: kinder.results.map(({ id, vorname, rufname, mini, gruppen }) => ({
			id,
			vorname: rufname || vorname,
			gruppen: [...(JSON.parse(gruppen as string) as string[]), ...(mini ? ['minis'] : [])]
		})),
		gruppen: gruppen.results
	});
});
