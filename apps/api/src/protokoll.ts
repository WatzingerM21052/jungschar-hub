import { HEIKEL_AM_SERVER } from '../../web/src/lib/verwaltung/protokollServer';
import { IST_ADMIN } from './zustimmung';
import { freigabeWege } from './protokollFreigabe';
import { tagVor, VERWALTUNG, wer } from './kindrechte';
import { daten, eingeloggt, kennung, ungueltig, weg } from './mitKonto';

/*
 * Protokoll ansehen (Entscheidung 0027): wer hat wann was bei wem gemacht, nie
 * der Inhalt. Nur Admin und Verantwortliche. Ändern oder löschen kann es niemand.
 */
export const SEITE = 200;
/** Neu laden, filtern und blättern gehören zum selben Besuch. */
export const BESUCH_MS = 60 * 60_000;
const TAG_MS = 24 * 60 * 60_000;
const ZEITRAUM: Record<string, () => number> = {
	woche: () => Date.now() - 7 * TAG_MS,
	monat: () => Date.now() - 30 * TAG_MS,
	jahr: () => Date.parse(tagVor(1))
};

/** Beide Protokolle als eine Liste. Einen Link verwendet die Person selbst, nicht wer ihn erstellt hat. */
const ALLES = `(
	SELECT id, am, zugang AS wer, aktion, kind, gruppe, '' AS ziel, aktion_id
	FROM zugriffe WHERE raum = ?1
	UNION ALL
	SELECT id, am, CASE aktion WHEN 'link-verwendet' THEN zugang ELSE coalesce(von, '') END,
		aktion, '', '', zugang, ''
	FROM konto_protokoll WHERE raum = ?1)`;
const KIND_DA = "(?5 = '' OR EXISTS (SELECT 1 FROM kinder WHERE id = ?5 AND raum = ?1))";

export const protokollWege = eingeloggt();
freigabeWege(protokollWege);

/** POST, weil jeder Besuch selbst im Protokoll steht. Mit Kind kommt alles, was es zu ihm noch gibt. */
protokollWege.post('/liste', async (c) => {
	const d = await daten(c);
	const wahl = (x: unknown) => (x === undefined || x === '' ? '' : kennung(x));
	const [kind, person, gruppe] = [wahl(d.kind), wahl(d.person), wahl(d.gruppe)];
	if (kind === null || person === null || gruppe === null) return ungueltig(c);
	// Das Archiv ist alles, was die Übersicht nicht mehr zeigt: älter als ein Jahr, nur für den Admin.
	const archiv = d.zeitraum === 'archiv';
	if (archiv && (kind || person || gruppe || d.heikel)) return ungueltig(c);
	if (!archiv && (typeof d.zeitraum !== 'string' || !Object.hasOwn(ZEITRAUM, d.zeitraum)))
		return ungueltig(c);
	const nach = d.nach as { am?: unknown; id?: unknown } | undefined;
	if (nach !== undefined && !(Number.isSafeInteger(nach?.am) && kennung(nach?.id)))
		return ungueltig(c);
	const werte = [...wer(c.get('ich')), kind] as const;
	const darf = `?4 IS NOT NULL AND ${archiv ? IST_ADMIN : VERWALTUNG} AND ${KIND_DA}`;
	const jetzt = Date.now();
	const db = c.env.DB;
	const [ok, , liste, personen, alt] = await db.batch<Record<string, unknown>>([
		db.prepare(`SELECT 1 WHERE ${darf}`).bind(...werte),
		db
			.prepare(
				`INSERT INTO zugriffe (id, raum, zugang, aktion, kind, am)
				SELECT ?6, ?1, ?2, ?9, ?5, ?7 WHERE ${darf} AND NOT EXISTS (
					SELECT 1 FROM zugriffe WHERE raum = ?1 AND zugang = ?2 AND am > ?8
						AND aktion = ?9 AND kind = ?5)`
			)
			.bind(
				...werte,
				crypto.randomUUID(),
				jetzt,
				jetzt - BESUCH_MS,
				archiv ? 'protokoll-archiv-heruntergeladen' : 'protokoll-angesehen'
			),
		db
			.prepare(
				`SELECT p.id, p.am, p.wer, p.aktion, p.kind, p.gruppe, p.ziel, p.aktion_id AS aktionId,
					(SELECT name FROM zugaenge WHERE id = p.wer AND raum = ?1) AS werName,
					(SELECT vorname || ' ' || nachname FROM kinder WHERE id = p.kind AND raum = ?1) AS kindName,
					coalesce((SELECT name FROM gruppen WHERE id = p.gruppe AND raum = ?1),
						(SELECT name FROM gruppen_papierkorb WHERE id = p.gruppe AND raum = ?1)) AS gruppeName,
					(SELECT name FROM zugaenge WHERE id = p.ziel AND raum = ?1) AS zielName
				FROM ${ALLES} p
				WHERE ${darf} AND p.am >= ?6 AND p.am < ?12 AND (?5 = '' OR p.kind = ?5) AND (?7 = '' OR p.wer = ?7)
					AND (?8 = '' OR p.gruppe = ?8 OR EXISTS (
						SELECT 1 FROM kind_gruppen kg WHERE kg.kind = p.kind AND kg.gruppe = ?8))
					AND (?9 IS NULL OR p.aktion IN (SELECT value FROM json_each(?9)))
					AND (p.am, p.id) < (?10, ?11)
				ORDER BY p.am DESC, p.id DESC LIMIT ${SEITE + 1}`
			)
			.bind(
				...werte,
				kind || archiv ? 0 : ZEITRAUM[d.zeitraum as string](),
				person,
				gruppe,
				d.heikel === true ? JSON.stringify(HEIKEL_AM_SERVER) : null,
				(nach?.am as number) ?? Number.MAX_SAFE_INTEGER,
				(nach?.id as string) ?? '',
				archiv ? ZEITRAUM.jahr() : Number.MAX_SAFE_INTEGER
			),
		db
			.prepare(
				`SELECT z.id, z.name FROM zugaenge z WHERE z.raum = ?1 AND ${darf} AND (
					EXISTS (SELECT 1 FROM zugriffe x WHERE x.raum = ?1 AND x.zugang = z.id)
					OR EXISTS (SELECT 1 FROM konto_protokoll x WHERE x.von = z.id)
					OR EXISTS (SELECT 1 FROM konto_protokoll x WHERE x.zugang = z.id AND x.aktion = 'link-verwendet'))
				ORDER BY z.name, z.id`
			)
			.bind(...werte),
		db
			.prepare(
				`SELECT count(*) AS n FROM ${ALLES} p WHERE ${darf} AND ?5 = '' AND ${IST_ADMIN} AND p.am < ?6`
			)
			.bind(...werte, ZEITRAUM.jahr())
	]);
	if (!ok.results.length) return weg(c);
	const eintraege = liste.results.slice(0, SEITE);
	const letzter = eintraege.at(-1);
	return c.json({
		eintraege,
		personen: personen.results,
		archiv: alt.results[0]?.n ?? 0,
		weiter: liste.results.length > SEITE && letzter ? { am: letzter.am, id: letzter.id } : null
	});
});
