import { darfNoch, FAMILIE, IST_LEITUNG, LEITET, tagVor, wer } from './kindrechte';
import {
	daten,
	eingeloggt,
	kennung,
	kennungen,
	protokoll,
	ungueltig,
	weg,
	type C
} from './mitKonto';

/*
 * Aktionen für Familien und Leitung, samt Anmeldungen (Entscheidung 0016).
 * Gepflegt werden Aktionen über `/api/inhalte`. Hier kann man sie nur lesen
 * und Kinder an- und abmelden. Familien erfahren, wie viele dabei sind, aber
 * nie wer. Allergien und Ernährung stehen nur in der Küchenübersicht (`kueche.ts`).
 */
const HOECHSTENS_AKTIONEN = 500;
const ID_MAX = 300;

/** `s` ist die Aktion. ?1 ist der Raum. */
export const AKTION = `s.raum = ?1 AND s.sammlung = 'aktionen' AND s.geloescht = 0`;
/** Anmeldungen einer Aktion, die zählen. Wer nicht mehr dabei ist, belegt keinen Platz. */
const anzahl = (bedingung: string) =>
	`(SELECT count(*) FROM aktion_anmeldungen n JOIN kinder x ON x.id = n.kind AND x.status = 'aktiv'
		WHERE n.raum = s.raum AND n.aktion = s.id AND ${bedingung})`;
export const ZAHL = anzahl('1');
/** Wer zuerst kommt, hat den Platz. Wird einer frei, rückt von selbst jemand nach. */
export const WARTET = `${anzahl('(n.am, n.kind) <= (a.am, a.kind)')} > coalesce(s.json ->> '$.plaetze', 0)`;
/** Bis einschließlich Anmeldeschluss. Ohne gültiges Datum ist die Anmeldung zu. */
const offenAm = (heute: string) =>
	`(s.json ->> '$.anmeldeschluss' GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]' AND s.json ->> '$.anmeldeschluss' >= ${heute})`;
/** Bestätigte Konten: mit Rolle oder verbundenem Kind. Wer noch wartet, sieht nichts. */
export const DABEI = `(EXISTS (SELECT 1 FROM rollen r WHERE r.zugang = ?2)
	OR EXISTS (SELECT 1 FROM kinder k WHERE ${FAMILIE}))`;

export const aktionen = eingeloggt();

/** Alle Aktionen mit der Zahl der Angemeldeten und dem Stand der eigenen Kinder. */
aktionen.get('/', async (c) => {
	const werte = wer(c.get('ich'));
	const [liste, meine, kinder, beitraege] = await c.env.DB.batch<Record<string, unknown>>([
		c.env.DB.prepare(
			`SELECT s.json, ${ZAHL} AS zahl FROM saetze s WHERE ${AKTION} AND ${DABEI}
			ORDER BY s.json ->> '$.beginn' DESC, s.id LIMIT ${HOECHSTENS_AKTIONEN}`
		).bind(...werte),
		c.env.DB.prepare(
			`SELECT a.aktion, a.kind, a.team, ${WARTET} AS wartet FROM aktion_anmeldungen a
			JOIN kinder k ON k.id = a.kind AND k.status = 'aktiv'
			JOIN saetze s ON ${AKTION} AND s.id = a.aktion
			WHERE a.raum = ?1 AND ${FAMILIE}`
		).bind(...werte),
		c.env.DB.prepare(
			`SELECT k.id, k.vorname, EXISTS (SELECT 1 FROM kind_konten x
				WHERE x.kind = k.id AND x.zugang = ?2 AND x.art = 'selbst') AS selbst,
				EXISTS (SELECT 1 FROM notfallkarten n WHERE n.kind = k.id) AS karte
			FROM kinder k WHERE k.status = 'aktiv' AND ${FAMILIE} ORDER BY k.vorname, k.id`
		).bind(...werte),
		// Die Zusagen anderer Familien nur zusammengezählt, ohne Kind (Entscheidung 0049).
		c.env.DB.prepare(
			`SELECT b.aktion, b.ding, CASE WHEN ${FAMILIE} THEN k.id ELSE '' END AS kind, sum(b.menge) AS menge
			FROM aktion_beitraege b JOIN kinder k ON k.id = b.kind AND k.status = 'aktiv' AND k.weg_am IS NULL
			WHERE b.raum = ?1 AND ${DABEI} GROUP BY 1, 2, 3`
		).bind(...werte)
	]);
	// Wo und wann eine Gruppe unterwegs ist, erfahren nur die Familien ihrer Kinder (Entscheidung 0045).
	const eigene = new Set(meine.results.map((m) => `${m.aktion}|${m.team}`));
	return c.json({
		aktionen: liste.results.map((a) => {
			const aktion = JSON.parse(a.json as string) as { id: string; teams?: { id: string }[] };
			const teams = Array.isArray(aktion.teams)
				? { teams: aktion.teams.filter((t) => eigene.has(`${aktion.id}|${t?.id}`)) }
				: {};
			return { ...aktion, ...teams, angemeldet: a.zahl };
		}),
		meine: meine.results.map((m) => ({ ...m, wartet: !!m.wartet })),
		kinder: kinder.results.map((k) => ({ ...k, selbst: !!k.selbst, karte: !!k.karte })),
		beitraege: beitraege.results
	});
});

/** Wer ist angemeldet? Nur Kinder, die man leitet, dazu die Zahl aller. */
aktionen.post('/liste', async (c) => {
	const id = await aktionId(c);
	if (!id) return ungueltig(c);
	const werte = [...wer(c.get('ich')), id.aktion] as const;
	const [zahl, liste, beitraege] = await c.env.DB.batch<Record<string, unknown>>([
		c.env.DB.prepare(
			`SELECT ${ZAHL} AS zahl FROM saetze s WHERE ${AKTION} AND s.id = ?5 AND ${IST_LEITUNG}`
		).bind(...werte),
		c.env.DB.prepare(
			`SELECT k.id AS kind, k.vorname, k.nachname, a.am, ${WARTET} AS wartet, a.da_von IS NOT NULL AS da, a.team,
				(SELECT json_group_array(g.name) FROM kind_gruppen x JOIN gruppen g ON g.id = x.gruppe
					WHERE x.kind = k.id) AS gruppen
			FROM aktion_anmeldungen a
			JOIN kinder k ON k.id = a.kind AND k.status = 'aktiv'
			JOIN saetze s ON ${AKTION} AND s.id = a.aktion
			WHERE a.raum = ?1 AND a.aktion = ?5 AND ${LEITET}
			ORDER BY a.am, a.kind`
		).bind(...werte),
		c.env.DB.prepare(
			`SELECT b.ding, b.kind, b.menge FROM aktion_beitraege b
			JOIN kinder k ON k.id = b.kind AND k.status = 'aktiv'
			WHERE b.raum = ?1 AND b.aktion = ?5 AND ${LEITET} ORDER BY b.am, b.kind`
		).bind(...werte)
	]);
	if (!zahl.results[0]) return weg(c);
	return c.json({
		zahl: zahl.results[0].zahl,
		beitraege: beitraege.results,
		kinder: liste.results.map((k) => ({
			...k,
			wartet: !!k.wartet,
			da: !!k.da,
			gruppen: JSON.parse(k.gruppen as string) as string[]
		}))
	});
});

/** Wer war wirklich da (Entscheidung 0038)? Ab dem ersten Tag, nur angemeldete Kinder, die man leitet. */
aktionen.post('/da', async (c) => {
	const d = await daten(c);
	const kinder = kennungen(d.kinder);
	const { aktion } = d;
	if (typeof aktion !== 'string' || !aktion || aktion.length > ID_MAX) return ungueltig(c);
	if (!kinder || typeof d.da !== 'boolean') return ungueltig(c);
	const db = c.env.DB;
	const werte = [...wer(c.get('ich')), aktion, JSON.stringify(kinder), tagVor(0)] as const;
	const gemeint = `SELECT k.id FROM kinder k JOIN saetze s ON ${AKTION} AND s.id = ?5
		WHERE k.id IN (SELECT value FROM json_each(?6)) AND k.status = 'aktiv'
			AND substr(s.json ->> '$.beginn', 1, 10) <= ?7
			AND ${LEITET} AND ${darfNoch('anwesenheit')}`;
	const [erlaubt, r] = await db.batch<{ kind: string }>([
		db.prepare(`${gemeint} LIMIT 1`).bind(...werte),
		db
			.prepare(
				`UPDATE aktion_anmeldungen SET da_von = ${d.da ? '?2' : 'NULL'}
				WHERE raum = ?1 AND aktion = ?5 AND da_von IS ${d.da ? '' : 'NOT '}NULL
					AND kind IN (${gemeint}) RETURNING kind`
			)
			.bind(...werte)
	]);
	return erlaubt.results[0] ? c.json({ geaendert: r.results.map((x) => x.kind) }) : weg(c);
});

/**
 * Wer geht in welcher Gruppe (Entscheidung 0045)? Die Gruppen selbst stehen an der Aktion.
 * Gibt es eine nicht mehr, zählt das Kind in der App als „ohne Gruppe“.
 */
aktionen.post('/team', async (c) => {
	const d = await daten(c);
	const kinder = kennungen(d.kinder);
	const { aktion, team } = d;
	if (typeof aktion !== 'string' || !aktion || aktion.length > ID_MAX) return ungueltig(c);
	if (!kinder || typeof team !== 'string' || team.length > 100) return ungueltig(c);
	const r = await c.env.DB.prepare(
		`UPDATE aktion_anmeldungen SET team = ?7 WHERE raum = ?1 AND aktion = ?5 AND kind IN (
			SELECT k.id FROM kinder k JOIN saetze s ON ${AKTION} AND s.id = ?5
			WHERE k.id IN (SELECT value FROM json_each(?6)) AND k.status = 'aktiv'
				AND ${LEITET} AND ${darfNoch('planen')}) RETURNING kind`
	)
		.bind(...wer(c.get('ich')), aktion, JSON.stringify(kinder), team)
		.all<{ kind: string }>();
	return r.results.length ? c.json({ geaendert: r.results.map((x) => x.kind) }) : weg(c);
});

const MENGE_MAX = 50;
/**
 * Mitbringliste (Entscheidung 0049): Die Familie eines angemeldeten Kindes sagt zu, bis zum letzten
 * Tag der Aktion. `menge` 0 nimmt zurück. Mehr als gebraucht geht nicht, auch nicht gleichzeitig.
 */
aktionen.post('/beitrag', async (c) => {
	const d = await daten(c);
	const [aktion, kind, ding] = [kennung(d.aktion), kennung(d.kind), kennung(d.ding)];
	const menge = d.menge;
	if (!aktion || !kind || !ding || typeof menge !== 'number') return ungueltig(c);
	if (!Number.isInteger(menge) || menge < 0 || menge > MENGE_MAX) return ungueltig(c);
	const db = c.env.DB;
	const werte = [...wer(c.get('ich')), kind, aktion, ding, tagVor(0)] as const;
	const gemeint = `FROM aktion_anmeldungen a JOIN kinder k ON k.id = a.kind AND k.status = 'aktiv'
		JOIN saetze s ON ${AKTION} AND s.id = a.aktion
		JOIN json_each(s.json, '$.beitraege') e ON e.value ->> '$.id' = ?7
		WHERE a.raum = ?1 AND a.aktion = ?6 AND a.kind = ?5 AND ${FAMILIE}
			AND substr(s.json ->> '$.ende', 1, 10) >= ?8`;
	const [erlaubt, r] = await db.batch([
		db.prepare(`SELECT 1 ${gemeint}`).bind(...werte),
		menge
			? db
					.prepare(
						`INSERT INTO aktion_beitraege (raum, aktion, ding, kind, menge, zugang, am)
						SELECT ?1, ?6, ?7, ?5, ?9, ?2, ?10 ${gemeint}
							AND ?9 + (SELECT coalesce(sum(b.menge), 0) FROM aktion_beitraege b
								JOIN kinder x ON x.id = b.kind AND x.status = 'aktiv' AND x.weg_am IS NULL
								WHERE b.raum = ?1 AND b.aktion = ?6 AND b.ding = ?7 AND b.kind <> ?5)
								<= e.value ->> '$.anzahl'
						ON CONFLICT (raum, aktion, ding, kind) DO UPDATE SET menge = excluded.menge RETURNING 1`
					)
					.bind(...werte, menge, Date.now())
			: db
					.prepare(
						`DELETE FROM aktion_beitraege WHERE raum = ?1 AND aktion = ?6 AND ding = ?7 AND kind = ?5
							AND EXISTS (SELECT 1 ${gemeint})`
					)
					.bind(...werte)
	]);
	if (!erlaubt.results.length) return weg(c);
	if (menge && !r.results.length) return c.json({ fehler: 'vergeben' }, 409);
	return c.json({ menge });
});

/** Anmelden kann nur die Familie, und nur bis zum Anmeldeschluss. */
aktionen.post('/anmelden', async (c) => {
	const id = await aktionId(c, true);
	if (!id) return ungueltig(c);
	const ich = wer(c.get('ich'));
	await c.env.DB.batch([
		// Schon angemeldet: Der Platz in der Reihe bleibt.
		c.env.DB.prepare(
			`INSERT INTO aktion_anmeldungen (raum, aktion, kind, zugang, am)
			SELECT ?1, s.id, k.id, ?2, ?7 FROM kinder k JOIN saetze s ON ${AKTION} AND s.id = ?6
			WHERE k.id = ?5 AND k.status = 'aktiv' AND ${FAMILIE} AND ${offenAm('?8')}
			ON CONFLICT (raum, aktion, kind) DO NOTHING`
		).bind(...ich, id.kind, id.aktion, Date.now(), tagVor(0)),
		protokoll(c, 'aktion-angemeldet', id.kind, { aktionId: id.aktion })
	]);
	return standNach(c, id, true);
});

/** Abmelden: die Familie bis zum Anmeldeschluss, die Leitung immer (z. B. wenn eine Aktion ausfällt). */
aktionen.post('/abmelden', async (c) => {
	const id = await aktionId(c, true);
	if (!id) return ungueltig(c);
	await c.env.DB.batch([
		c.env.DB.prepare(
			`DELETE FROM aktion_anmeldungen WHERE raum = ?1 AND aktion = ?6 AND kind = ?5 AND EXISTS (
				SELECT 1 FROM kinder k JOIN saetze s ON ${AKTION} AND s.id = ?6
				WHERE k.id = ?5 AND (${LEITET} OR (${FAMILIE} AND ${offenAm('?7')})))`
		).bind(...wer(c.get('ich')), id.kind, id.aktion, tagVor(0)),
		protokoll(c, 'aktion-abgemeldet', id.kind, { aktionId: id.aktion })
	]);
	return standNach(c, id, false);
});

type Welche = { aktion: string; kind: string };
async function aktionId(c: C, mitKind = false): Promise<Welche | null> {
	const { aktion, kind } = await daten(c);
	const text = (x: unknown): x is string => typeof x === 'string' && !!x && x.length <= ID_MAX;
	if (!text(aktion) || (mitKind && !text(kind))) return null;
	return { aktion, kind: mitKind ? (kind as string) : '' };
}

/** Der Stand danach. Ist er nicht wie gewünscht, war die Anmeldung schon zu. */
async function standNach(c: C, id: Welche, dabei: boolean) {
	const r = await c.env.DB.prepare(
		`SELECT ${ZAHL} AS zahl, a.kind IS NOT NULL AS dabei,
			CASE WHEN a.kind IS NULL THEN 0 ELSE ${WARTET} END AS wartet
		FROM kinder k JOIN saetze s ON ${AKTION} AND s.id = ?6
		LEFT JOIN aktion_anmeldungen a ON a.raum = ?1 AND a.aktion = s.id AND a.kind = k.id
		WHERE k.id = ?5 AND (${LEITET} OR ${FAMILIE})`
	)
		.bind(...wer(c.get('ich')), id.kind, id.aktion)
		.first<{ zahl: number; dabei: number; wartet: number }>();
	if (!r) return weg(c);
	const stand = { zahl: r.zahl, dabei: !!r.dabei, wartet: !!r.wartet };
	return stand.dabei === dabei ? c.json(stand) : c.json({ fehler: 'geschlossen', ...stand }, 409);
}
