import type { D1Database } from '@cloudflare/workers-types';
import {
	begruendungFehler,
	FRIST_HOECHSTENS,
	fristFuer,
	istFrist,
	TAG_MS,
	tageMoeglich,
	type LoeschGrund
} from '../../web/src/lib/verwaltung/fristen';
import { fristenVon } from './fristenServer';
import { gruppenWege } from './gruppenPapierkorb';
import { FAMILIE, VERWALTUNG, wer } from './kindrechte';
import { daten, eingeloggt, kennung, protokoll, ungueltig, weg, type C } from './mitKonto';
import { IST_ADMIN } from './zustimmung';

/*
 * Kinder löschen und zurückholen (Entscheidung 0034). Im Papierkorb sperren
 * `LEITET`, `FAMILIE` und `IST_MINI` das Kind überall aus, hier ist der einzige
 * Weg dorthin. Endgültig heißt: Die Zeile in `kinder` verschwindet, alles
 * andere geht über die Verweise mit.
 */
export const papierkorb = eingeloggt();
gruppenWege(papierkorb);

const OFFEN = 'a.antwort_am IS NULL';
const geaendert = (c: C) => c.json({ fehler: 'inzwischen-geaendert' }, 409);

/** Fristen, offene Anträge und was im Papierkorb liegt. Nur für die Verwaltung. */
papierkorb.get('/', async (c) => {
	const db = c.env.DB;
	const ich = c.get('ich');
	const werte = wer(ich);
	const jetzt = Date.now();
	const [recht, antraege, eintraege, gruppen] = await db.batch<Record<string, unknown>>([
		db
			.prepare(`SELECT ${VERWALTUNG} AS verwaltet, ${IST_ADMIN} AS admin WHERE ?1 IS NOT NULL`)
			.bind(...werte.slice(0, 3)),
		db
			.prepare(
				`SELECT k.id, k.vorname, k.nachname, k.stand, a.am, z.name AS vonName,
					(SELECT json_group_array(g.name) FROM kind_gruppen x JOIN gruppen g ON g.id = x.gruppe
						WHERE x.kind = k.id) AS gruppen
				FROM loeschantraege a JOIN kinder k ON k.id = a.kind LEFT JOIN zugaenge z ON z.id = a.von
				WHERE k.raum = ?1 AND k.weg_am IS NULL AND ${OFFEN} AND ${VERWALTUNG}
				ORDER BY a.am, k.id`
			)
			.bind(...werte.slice(0, 3)),
		db
			.prepare(
				`SELECT k.id, k.vorname, k.nachname, k.stand, k.weg_grund AS grund, k.weg_am AS am,
					k.weg_bis AS bis, z.name AS vonName, coalesce(a.am, k.weg_am) AS seit
				FROM kinder k LEFT JOIN zugaenge z ON z.id = k.weg_von LEFT JOIN loeschantraege a ON a.kind = k.id
				WHERE k.raum = ?1 AND k.weg_bis > ?4 AND ${VERWALTUNG}
				ORDER BY k.weg_am DESC, k.id`
			)
			.bind(...werte.slice(0, 3), jetzt),
		db
			.prepare(
				`SELECT p.id, p.name, p.symbol, p.weg_am AS am, p.weg_bis AS bis, z.name AS vonName,
					json_array_length(p.zurueck, '$.aktive') AS kinder
				FROM gruppen_papierkorb p LEFT JOIN zugaenge z ON z.id = p.weg_von
				WHERE p.raum = ?1 AND p.weg_bis > ?4 AND ${VERWALTUNG} ORDER BY p.weg_am DESC, p.id`
			)
			.bind(...werte.slice(0, 3), jetzt)
	]);
	if (!recht.results[0]?.verwaltet) return weg(c);
	const fristen = await fristenVon(db, ich.raum);
	return c.json({
		admin: !!recht.results[0].admin,
		fristen,
		gruppen: gruppen.results,
		antraege: antraege.results.map((a) => ({
			...a,
			gruppen: JSON.parse(a.gruppen as string) as string[],
			tage: fristFuer('familie', fristen, a.am as number, jetzt),
			hoechstens: tageMoeglich('familie', a.am as number, jetzt)
		})),
		eintraege: eintraege.results.map(({ seit, ...e }) => ({
			...e,
			hoechstens: tageMoeglich(
				e.grund as LoeschGrund,
				(e.grund === 'familie' ? seit : e.am) as number,
				jetzt
			)
		}))
	});
});

/**
 * Löschen. Die App schickt mit, was im Dialog stand (Grund und Frist). Stimmt
 * das nicht mehr, geschieht nichts. Eine andere Frist als die eingestellte
 * wählt nur der Admin.
 */
papierkorb.post('/loeschen', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	if (!id || (d.grund !== 'leitung' && d.grund !== 'familie')) return ungueltig(c);
	const grund: LoeschGrund = d.grund;
	if (!istFrist(d.tage, 0, FRIST_HOECHSTENS[grund])) return ungueltig(c);
	const tage = d.tage;
	const db = c.env.DB;
	const werte = wer(c.get('ich'));
	const k = await db
		.prepare(
			`SELECT k.stand, a.am, ${IST_ADMIN} AS admin FROM kinder k
			LEFT JOIN loeschantraege a ON a.kind = k.id AND ${OFFEN}
			WHERE k.id = ?4 AND k.raum = ?1 AND k.weg_am IS NULL AND ${VERWALTUNG}`
		)
		.bind(...werte.slice(0, 3), id)
		.first<{ stand: number; am: number | null; admin: number }>();
	if (!k) return weg(c);
	const jetzt = Date.now();
	const seit = k.am ?? jetzt;
	const fristen = await fristenVon(db, werte[0]);
	if (
		k.stand !== d.stand ||
		grund !== (k.am === null ? 'leitung' : 'familie') ||
		tage > tageMoeglich(grund, seit, jetzt) ||
		(!k.admin && tage !== fristFuer(grund, fristen, seit, jetzt))
	)
		return geaendert(c);
	const gemeint = `k.id = ?4 AND k.raum = ?1 AND k.stand = ?5 AND k.weg_am IS NULL AND ${VERWALTUNG}
		AND (?6 = 'familie') = EXISTS (SELECT 1 FROM loeschantraege a WHERE a.kind = k.id AND ${OFFEN})`;
	const basis = [...werte.slice(0, 3), id, k.stand, grund];
	const eintrag = protokoll(c, k.am === null ? 'kind-geloescht' : 'loeschung-bestaetigt', id);
	const [r] = await db.batch(
		tage === 0
			? [
					db.prepare(`DELETE FROM kinder AS k WHERE ${gemeint}`).bind(...basis),
					eintrag,
					protokoll(c, 'endgueltig-geloescht', id)
				]
			: [
					db
						.prepare(
							`UPDATE kinder AS k SET weg_am = ?7, weg_bis = ?8, weg_von = ?2, weg_grund = ?6,
								weg_status = k.status, status = 'gesperrt', stand = stand + 1 WHERE ${gemeint}`
						)
						.bind(...basis, jetzt, jetzt + tage * TAG_MS),
					eintrag,
					// Ein alter Code soll niemanden mehr mit dem Kind verbinden.
					db
						.prepare(
							`DELETE FROM einladungen WHERE kind = ?1
								AND EXISTS (SELECT 1 FROM kinder WHERE id = ?1 AND weg_am IS NOT NULL)`
						)
						.bind(id)
				]
	);
	return r.meta.changes ? c.json({ ok: true }) : geaendert(c);
});

/** Ein Kind im Papierkorb, das der Admin noch zurückholen kann. ?4 Kind, ?5 jetzt. */
const IM_PAPIERKORB = `k.id = ?4 AND k.raum = ?1 AND k.weg_bis > ?5 AND ${IST_ADMIN}`;

/** Es kommt zurück, wie es war. Ein offener Antrag der Familie ist dann wieder offen. */
papierkorb.post('/zurueckholen', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`UPDATE kinder AS k SET status = coalesce(k.weg_status, 'aktiv'), weg_am = NULL, weg_bis = NULL,
				weg_von = NULL, weg_grund = NULL, weg_status = NULL, stand = stand + 1 WHERE ${IM_PAPIERKORB}`
		).bind(...wer(c.get('ich')).slice(0, 3), id, Date.now()),
		protokoll(c, 'wiederhergestellt', id)
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** Die Frist eines Kindes ändern: noch so viele Tage ab jetzt. */
papierkorb.post('/frist', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	if (!id || !istFrist(d.tage, 1, FRIST_HOECHSTENS.leitung)) return ungueltig(c);
	const werte = wer(c.get('ich')).slice(0, 3);
	const jetzt = Date.now();
	const db = c.env.DB;
	const k = await db
		.prepare(
			`SELECT k.weg_grund AS grund, k.weg_am AS am, a.am AS antrag
			FROM kinder k LEFT JOIN loeschantraege a ON a.kind = k.id WHERE ${IM_PAPIERKORB}`
		)
		.bind(...werte, id, jetzt)
		.first<{ grund: LoeschGrund; am: number; antrag: number | null }>();
	if (!k) return weg(c);
	const seit = k.grund === 'familie' ? (k.antrag ?? k.am) : k.am;
	if (d.tage > tageMoeglich(k.grund, seit, jetzt)) return ungueltig(c);
	const [r] = await db.batch([
		db
			.prepare(`UPDATE kinder AS k SET weg_bis = ?6 WHERE ${IM_PAPIERKORB}`)
			.bind(...werte, id, jetzt, jetzt + d.tage * TAG_MS),
		protokoll(c, 'papierkorb-frist', id)
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** Nicht auf die Frist warten. */
papierkorb.post('/endgueltig', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(`DELETE FROM kinder AS k WHERE ${IM_PAPIERKORB}`).bind(
			...wer(c.get('ich')).slice(0, 3),
			id,
			Date.now()
		),
		protokoll(c, 'endgueltig-geloescht', id)
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** Die Fristen für alle. Sie gelten ab dem nächsten Löschen: Was schon im Papierkorb liegt, behält seine. */
papierkorb.post('/fristen', async (c) => {
	const d = await daten(c);
	const { leitung, familie } = d;
	if (
		!istFrist(leitung, 0, FRIST_HOECHSTENS.leitung) ||
		!istFrist(familie, 0, FRIST_HOECHSTENS.familie)
	)
		return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`INSERT INTO fristen (raum, grund, tage)
			SELECT ?1, value ->> '$[0]', value ->> '$[1]' FROM json_each(?4) WHERE ${IST_ADMIN}
			ON CONFLICT (raum, grund) DO UPDATE SET tage = excluded.tage`
		).bind(
			...wer(c.get('ich')).slice(0, 3),
			JSON.stringify([
				['leitung', leitung],
				['familie', familie]
			])
		),
		protokoll(c, 'papierkorb-fristen', '')
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** Die Familie verlangt die Löschung. Ein neuer Antrag ersetzt einen abgelehnten. */
papierkorb.post('/antrag', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`INSERT INTO loeschantraege AS a (kind, von, am)
			SELECT k.id, ?2, ?6 FROM kinder k WHERE k.id = ?5 AND ?3 IS NOT NULL AND ${FAMILIE}
			ON CONFLICT (kind) DO UPDATE SET von = excluded.von, am = excluded.am, antwort = NULL,
				antwort_am = NULL WHERE a.antwort_am IS NOT NULL`
		).bind(...wer(c.get('ich')), id, Date.now()),
		protokoll(c, 'loeschung-beantragt', id)
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

papierkorb.post('/antrag/zurueckziehen', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`DELETE FROM loeschantraege AS a WHERE a.kind = ?5 AND ${OFFEN} AND ?3 IS NOT NULL
				AND EXISTS (SELECT 1 FROM kinder k WHERE k.id = ?5 AND ${FAMILIE})`
		).bind(...wer(c.get('ich')), id),
		protokoll(c, 'loeschung-zurueckgezogen', id)
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** Ablehnen geht nur mit Begründung (Art. 12 Abs. 4 DSGVO), die Familie liest sie beim Kind. */
papierkorb.post('/antrag/ablehnen', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	if (!id || typeof d.begruendung !== 'string' || begruendungFehler(d.begruendung))
		return ungueltig(c);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`UPDATE loeschantraege AS a SET antwort = ?5, antwort_am = ?6 WHERE a.kind = ?4 AND ${OFFEN}
				AND EXISTS (SELECT 1 FROM kinder k WHERE k.id = ?4 AND k.raum = ?1 AND k.weg_am IS NULL)
				AND ${VERWALTUNG}`
		).bind(...wer(c.get('ich')).slice(0, 3), id, d.begruendung.trim(), Date.now()),
		protokoll(c, 'loeschung-abgelehnt', id)
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** Jede Nacht: Abgelaufenes ist schon vorher unsichtbar und verschwindet hier ganz. */
export async function papierkorbLeeren(db: D1Database, jetzt = Date.now()): Promise<void> {
	await db.batch(
		['kinder', 'gruppen_papierkorb'].map((t) =>
			db.prepare(`DELETE FROM ${t} WHERE weg_bis <= ?1`).bind(jetzt)
		)
	);
}
