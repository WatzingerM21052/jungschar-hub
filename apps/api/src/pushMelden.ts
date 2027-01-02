import type { D1Database } from '@cloudflare/workers-types';
import { zustandAus } from '../../web/src/lib/echt/minisZeilen';
import { formatTag, formatUhrzeit } from '../../web/src/lib/format';
import { dientBei, gottesdiensteDerWoche, tagPlus } from '../../web/src/lib/minis/dienstwochen';
import type { Env } from './index';
import { BEKOMMT } from './empfaenger';
import { FAMILIE, leitetGruppe, tagVor } from './kindrechte';
import { jetztInWien, lageLaden, type Lage } from './minisLage';
import { ausweis, pushSchluessel, wecken } from './pushSenden';
import { will } from './pushWahl';
import { BETRIEB } from './rollen';
import { FUER_FAMILIE, GRUPPE } from './termine';

/*
 * Nachrichten aufs Handy (Entscheidung 0055), alle fünf Minuten: Was hat sich im
 * Kalender geändert, wen betrifft es, wer hat morgen Dienst? Der Vergleich mit dem
 * zuletzt gemeldeten Stand fängt jeden Weg ab, auf dem sich ein Termin ändern kann,
 * und wer sich gleich wieder umentscheidet, weckt niemanden.
 */
const NACHT_AB = '21:00';
const NACHT_BIS = '07:00';
/** Was so bald beginnt, darf auch in der Nacht stören. */
const EILIG_BIS = '10:00';
const ERINNERN_AB = '18:00';
/** Zusammen mit den Abfragen bleibt das unter 50 je Lauf. */
const GERAETE_JE_LAUF = 30;
const AENDERUNGEN_JE_LAUF = 15;
const FEHLER_HOECHSTENS = 20;

type Termin = {
	id: string;
	titel: string;
	start: string;
	ort: string;
	abgesagt: number;
	dienst: number;
};
type Aenderung = Termin & { altStart: string; altOrt: string; altAbgesagt: number };

/** Wer Nachrichten eingeschaltet hat. Dieselben Regeln wie in der App, nur für alle auf einmal. */
const LEUTE = `(SELECT zugang, max(stark) AS stark FROM push_geraete GROUP BY zugang)`;
const fuerAlle = (regel: string, wer = 'p') =>
	regel.replaceAll('?2', `${wer}.zugang`).replaceAll('?3', `${wer}.stark`);
/** Dieser Termin (`s`) steht im Kalender von `p`. ?1 ist der Raum, ?4 der Tag vor 18 Jahren. */
const IM_KALENDER = `(${fuerAlle(FUER_FAMILIE)} OR (p.stark = 1 AND EXISTS (
	SELECT 1 FROM rollen r WHERE r.zugang = p.zugang AND r.art = 'gl' AND r.gruppe = ${GRUPPE})))`;

/** Nachts wartet es bis zum Morgen, außer es geht gleich los. */
export function zustellenAb(jetzt: string, beginn: string): string {
	const [tag, uhr] = [jetzt.slice(0, 10), jetzt.slice(11, 16)];
	if (uhr >= NACHT_BIS && uhr < NACHT_AB) return jetzt;
	const morgen = uhr >= NACHT_AB ? tagPlus(tag, 1) : tag;
	return beginn < `${morgen}T${EILIG_BIS}` ? jetzt : `${morgen}T${NACHT_BIS}`;
}

function nachricht(a: Aenderung): { titel: string; text: string } {
	const wann = (start: string) => `${formatTag(start)}, ${formatUhrzeit(start)}`;
	if (a.abgesagt) return { titel: `Abgesagt: ${a.titel}`, text: wann(a.altStart) };
	if (a.altAbgesagt) return { titel: `Findet doch statt: ${a.titel}`, text: wann(a.start) };
	return {
		titel: `Geändert: ${a.titel}`,
		text: `Jetzt ${wann(a.start)}${a.ort ? `, ${a.ort}` : ''}`
	};
}

/** Konten der Familien dieser Kinder, die Nachrichten eingeschaltet haben. */
async function familienVon(db: D1Database, kinder: readonly string[]): Promise<string[]> {
	if (!kinder.length) return [];
	const r = await db
		.prepare(
			`SELECT p.zugang FROM ${LEUTE} p WHERE EXISTS (SELECT 1 FROM kinder k
				WHERE k.id IN (SELECT value FROM json_each(?2)) AND k.status = 'aktiv'
					AND ${FAMILIE.replaceAll('?2', 'p.zugang').replaceAll('?4', '?3')})`
		)
		.bind(BETRIEB, JSON.stringify(kinder), tagVor(18))
		.all<{ zugang: string }>();
	return r.results.map((z) => z.zugang);
}

/** Eine neue Info meldet sich erst nach fünf Minuten: So lange lässt sie sich noch still zurückziehen. */
const NEU_AB_MS = 5 * 60_000;
/** Älteres meldet niemand mehr nach, auch nicht, wer es gerade erst einschaltet. */
const NEU_BIS_MS = 2 * 60 * 60_000;

/** Der Plan, wie ihn niemand Bestimmter sieht: nur zum Rechnen. */
const plan = (db: D1Database) =>
	lageLaden(db, { id: '', email: '', name: '', raum: BETRIEB, testkonto: false, stark: false }, [
		'einteilung',
		'extraMeldungen'
	]);

/** Welche Minis bei diesem Termin dienen. */
function dienende(l: Lage, t: { id: string; titel: string; start: string }): string[] {
	const z = zustandAus(l);
	const g = { ...t, ort: '' };
	return [
		...z.dienstwochen
			.filter((w) => w.veroeffentlicht && gottesdiensteDerWoche([g], w.beginn).length)
			.flatMap((w) => (w.alle ? l.kinder.map((k) => k.id) : dientBei(w, t.id, l.vertretungen))),
		...z.minisExtras
			.filter((x) => x.terminId === t.id)
			.flatMap((x) => x.meldungen.filter((m) => m.bestaetigt).map((m) => m.miniId))
	];
}

const MELDEN = `INSERT INTO push_meldungen (zugang, schluessel, titel, text, weg, ab, bis)`;
const SCHON = `ON CONFLICT (zugang, schluessel) DO NOTHING`;

async function aenderungen(db: D1Database, jetzt: string, zeit: number): Promise<void> {
	const heute = jetzt.slice(0, 10);
	const KALENDER = `SELECT s.id, s.json ->> '$.titel' AS titel, s.json ->> '$.start' AS start,
			coalesce(s.json ->> '$.ort', '') AS ort,
			s.geloescht = 1 OR EXISTS (SELECT 1 FROM saetze x WHERE x.raum = s.raum
				AND x.sammlung = 'abgesagt' AND x.id = s.id AND x.geloescht = 0) AS abgesagt,
			coalesce(s.json ->> '$.gottesdienst', s.json ->> '$.extra', 0) AS dienst
		FROM saetze s WHERE s.raum = ?1 AND s.sammlung = 'termine' AND s.json ->> '$.start' >= ?2`;
	const [, , liste] = await db.batch<Record<string, unknown>>([
		db.prepare('DELETE FROM push_stand WHERE start < ?1').bind(heute),
		// Neue Termine merkt sich der Server nur: Sie stehen im Kalender und sind keine Änderung.
		db
			.prepare(
				`INSERT INTO push_stand (id, start, ort, abgesagt)
				SELECT id, start, ort, abgesagt FROM (${KALENDER}) WHERE true ON CONFLICT DO NOTHING`
			)
			.bind(BETRIEB, heute),
		db
			.prepare(
				`SELECT t.*, a.start AS altStart, a.ort AS altOrt, a.abgesagt AS altAbgesagt
				FROM push_stand a JOIN (${KALENDER}) t ON t.id = a.id
				WHERE (t.abgesagt <> a.abgesagt OR (t.abgesagt = 0 AND (t.start <> a.start OR t.ort <> a.ort)))
				ORDER BY a.start, t.id LIMIT ${AENDERUNGEN_JE_LAUF}`
			)
			.bind(BETRIEB, heute)
	]);
	const neu = liste.results as Aenderung[];
	if (!neu.length) return;
	const l = neu.some((a) => a.dienst) ? await plan(db) : null;
	for (const a of neu) {
		const beginn = a.altStart < a.start ? a.altStart : a.start;
		const ende = a.altStart > a.start ? a.altStart : a.start;
		const { titel, text } = nachricht(a);
		const ab = zustellenAb(jetzt, beginn);
		// Zweimal dieselbe Änderung, etwa abgesagt, doch nicht, wieder abgesagt: jedes Mal eine eigene Nachricht.
		const schluessel = `${a.id} ${zeit}`;
		const thema = a.abgesagt || a.altAbgesagt ? 'absagen' : 'aenderungen';
		const inhalt = [schluessel, titel, text, '/kalender', ab, ende] as const;
		const familien =
			l && a.dienst
				? await familienVon(db, [
						...new Set([...dienende(l, a), ...dienende(l, { ...a, start: a.altStart })])
					])
				: null;
		await db.batch([
			ende <= jetzt
				? db.prepare('SELECT 1')
				: familien
					? db
							.prepare(
								`${MELDEN} SELECT value, ?1, ?2, ?3, ?4, ?5, ?6 FROM json_each(?7) WHERE ${will('value', thema)} ${SCHON}`
							)
							.bind(...inhalt, JSON.stringify(familien))
					: db
							.prepare(
								`${MELDEN} SELECT p.zugang, ?5, ?6, ?7, ?8, ?9, ?10 FROM ${LEUTE} p JOIN saetze s
								WHERE s.raum = ?1 AND s.sammlung = 'termine' AND s.id = ?2 AND ${IM_KALENDER}
									AND ${will('p.zugang', thema)} ${SCHON}`
							)
							.bind(BETRIEB, a.id, null, tagVor(18), ...inhalt),
			db
				.prepare('UPDATE push_stand SET start = ?2, ort = ?3, abgesagt = ?4 WHERE id = ?1')
				.bind(a.id, a.abgesagt ? a.altStart : a.start, a.ort, a.abgesagt)
		]);
	}
}

/** Am Vorabend, einmal am Tag. */
async function erinnern(db: D1Database, jetzt: string): Promise<void> {
	const heute = jetzt.slice(0, 10);
	const uhr = jetzt.slice(11, 16);
	if (uhr < ERINNERN_AB || uhr >= NACHT_AB) return;
	if (await db.prepare('SELECT 1 FROM push_tage WHERE tag = ?1').bind(heute).first()) return;
	const morgen = tagPlus(heute, 1);
	const l = await plan(db);
	const termine = [...l.termine, ...l.minisTermine.filter((t) => t.extra && !t.abgesagt)];
	const schritte = [];
	for (const t of termine.filter((t) => t.start.startsWith(morgen))) {
		const familien = await familienVon(db, [...new Set(dienende(l, t))]);
		if (familien.length)
			schritte.push(
				db
					.prepare(
						`${MELDEN} SELECT value, ?1, 'Morgen Ministrieren', ?2, '/minis', ?3, ?4 FROM json_each(?5)
						WHERE ${will('value', 'dienste')} ${SCHON}`
					)
					.bind(
						`dienst ${t.id} ${t.start}`,
						`${formatUhrzeit(t.start)}, ${t.titel}`,
						...[jetzt, t.start],
						JSON.stringify(familien)
					)
			);
	}
	await db.batch([
		...schritte,
		// Alle anderen Termine von morgen, für alle, die das eingeschaltet haben.
		db
			.prepare(
				`${MELDEN} SELECT p.zugang, 'morgen ' || s.id || ' ' || (s.json ->> '$.start'),
					'Morgen: ' || (s.json ->> '$.titel'),
					substr(s.json ->> '$.start', 12, 5) || coalesce(', ' || nullif(s.json ->> '$.ort', ''), ''),
					'/kalender', ?2, s.json ->> '$.start'
				FROM ${LEUTE} p JOIN saetze s
				WHERE ${will('p.zugang', 'termine')} AND s.raum = ?1 AND s.sammlung = 'termine'
					AND s.geloescht = 0 AND substr(s.json ->> '$.start', 1, 10) = ?3
					AND coalesce(s.json ->> '$.gottesdienst', s.json ->> '$.extra', 0) = 0
					AND NOT EXISTS (SELECT 1 FROM saetze x WHERE x.raum = s.raum
						AND x.sammlung = 'abgesagt' AND x.id = s.id AND x.geloescht = 0)
					AND ${IM_KALENDER} ${SCHON}`
			)
			.bind(BETRIEB, jetzt, morgen, tagVor(18)),
		db.prepare('DELETE FROM push_tage'),
		db.prepare('INSERT INTO push_tage (tag) VALUES (?1)').bind(heute)
	]);
}

/** Neue Infos und Briefe für Familien, neue Anfragen für die Leitung der Gruppe. */
async function neues(db: D1Database, jetzt: string, zeit: number): Promise<void> {
	const bis = `${tagPlus(jetzt.slice(0, 10), 2)}T12:00`;
	const werte = [BETRIEB, zeit - NEU_BIS_MS, zeit - NEU_AB_MS, tagVor(18)] as const;
	const wann = [zustellenAb(jetzt, bis), bis] as const;
	await db.batch([
		db
			.prepare(
				`${MELDEN} SELECT u.zugang, 'post ' || p.id,
					CASE p.art WHEN 'brief' THEN 'Neuer Elternbrief' ELSE 'Neue Info' END,
					p.titel, '/neuigkeiten', ?5, ?6
				FROM ${LEUTE} u JOIN post p
				WHERE ${will('u.zugang', 'neuigkeiten')} AND p.raum = ?1 AND p.am > ?2 AND p.am <= ?3
					AND p.zugang <> u.zugang AND ${fuerAlle(BEKOMMT, 'u')}
					AND NOT EXISTS (SELECT 1 FROM post_gelesen l WHERE l.post = p.id AND l.zugang = u.zugang)
				${SCHON}`
			)
			.bind(...werte, ...wann),
		db
			.prepare(
				`${MELDEN} SELECT u.zugang, 'anfrage ' || a.id, 'Neue Anfrage',
					'Jemand möchte dazukommen.', '/konto/einladen', ?5, ?6
				FROM ${LEUTE} u JOIN anfragen a
				WHERE ${will('u.zugang', 'anfragen')} AND a.erstellt > ?2 AND a.erstellt <= ?3
					AND ?4 IS NOT NULL AND ${fuerAlle(leitetGruppe('a.gruppe'), 'u')} ${SCHON}`
			)
			.bind(...werte, ...wann)
	]);
}

async function zustellen(env: Env, jetzt: string, zeit: number): Promise<void> {
	const db = env.DB;
	const s = pushSchluessel(env);
	if (!s) return;
	const FAELLIG = `push_meldungen m WHERE m.zugang = g.zugang AND m.ab <= ?1 AND m.bis > ?1
		AND NOT EXISTS (SELECT 1 FROM push_zustellung z WHERE z.nr = m.nr AND z.adresse = g.adresse)`;
	const r = await db
		.prepare(
			`SELECT g.adresse FROM push_geraete g WHERE EXISTS (SELECT 1 FROM ${FAELLIG})
			ORDER BY g.fehler, g.adresse LIMIT ${GERAETE_JE_LAUF}`
		)
		.bind(jetzt)
		.all<{ adresse: string }>();
	if (!r.results.length) return;
	const ziele = [...new Set(r.results.map((g) => new URL(g.adresse).origin))];
	const auth = new Map<string, string>();
	for (const z of ziele) auth.set(z, await ausweis(db, s, z, zeit));
	const IN = (platz: string) => `adresse IN (SELECT value FROM json_each(${platz}))`;
	// Zuerst eintragen: Das Gerät fragt nach dem Wecken sofort, was es zeigen soll.
	const neu = await db
		.prepare(
			`INSERT INTO push_zustellung (nr, adresse) SELECT m.nr, g.adresse FROM push_geraete g
			JOIN push_meldungen m ON m.zugang = g.zugang AND m.ab <= ?1 AND m.bis > ?1
			WHERE g.${IN('?2')} ON CONFLICT DO NOTHING RETURNING nr, adresse`
		)
		.bind(jetzt, JSON.stringify(r.results.map((g) => g.adresse)))
		.all<{ nr: number; adresse: string }>();
	const ergebnis = await Promise.all(
		r.results.map(async ({ adresse }) => ({
			adresse,
			wie: await wecken(adresse, auth.get(new URL(adresse).origin)!)
		}))
	);
	const mit = (wie: string) => ergebnis.filter((e) => e.wie === wie).map((e) => e.adresse);
	const fehler = mit('fehler');
	const nochmal = neu.results.filter((z) => fehler.includes(z.adresse));
	await db.batch([
		db
			.prepare(`UPDATE push_geraete SET fehler = 0 WHERE fehler > 0 AND ${IN('?1')}`)
			.bind(JSON.stringify(mit('ok'))),
		db
			.prepare(`UPDATE push_geraete SET fehler = fehler + 1 WHERE ${IN('?1')}`)
			.bind(JSON.stringify(fehler)),
		// Nicht angekommen: beim nächsten Lauf noch einmal.
		db
			.prepare(
				`DELETE FROM push_zustellung WHERE gezeigt = 0 AND (nr, adresse) IN (
					SELECT value ->> '$.nr', value ->> '$.adresse' FROM json_each(?1))`
			)
			.bind(JSON.stringify(nochmal)),
		db
			.prepare(`DELETE FROM push_geraete WHERE fehler >= ${FEHLER_HOECHSTENS} OR ${IN('?1')}`)
			.bind(JSON.stringify(mit('weg')))
	]);
}

export async function melden(env: Env, zeit = Date.now()): Promise<void> {
	const jetzt = jetztInWien(zeit);
	await aenderungen(env.DB, jetzt, zeit);
	await erinnern(env.DB, jetzt);
	await neues(env.DB, jetzt, zeit);
	await zustellen(env, jetzt, zeit);
	await env.DB.prepare('DELETE FROM push_meldungen WHERE bis < ?1')
		.bind(`${tagPlus(jetzt.slice(0, 10), -1)}T00:00`)
		.run();
}
