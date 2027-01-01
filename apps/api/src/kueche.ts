import { AKTION, WARTET, ZAHL } from './aktionen';
import type { Karte } from './kinder';
import { IST_LEITUNG, LEITET, wer } from './kindrechte';
import { entschluesseln } from './krypto';
import { daten, eingeloggt, ungueltig, weg, type C } from './mitKonto';

/*
 * Küchenübersicht einer Aktion (Entscheidung 0017): zuerst nur Zahlen, Namen
 * erst auf Nachfrage und nur von Kindern, die man leitet.
 *
 * Es zählen nur feste Plätze. Wer keine Notfallkarte hat, steht unter
 * `ohneAngabe`: Eine Lücke darf nie wie „keine Allergien“ aussehen.
 */
/** So viele Karten je Seite. Ein kleiner Rest hängt an der letzten, höchstens das Doppelte. */
export const KARTEN_SEITE = 10;

/** Alles andere, auch leer oder unbekannt, heißt „nicht angegeben“. */
const ERNAEHRUNG: Record<string, 'alles' | 'vegetarisch' | 'vegan'> = {
	'isst alles': 'alles',
	vegetarisch: 'vegetarisch',
	vegan: 'vegan'
};

type Kopf = { zahl: number; plaetze: number; geleitet: number };
type Zeile = { kind: string; vorname: string; nachname: string; inhalt: string | null };
type Angabe = Pick<Karte, 'allergene' | 'ernaehrung'> & { hinweis: boolean };

/** Feste Plätze der Aktion ?5, die das Konto sehen darf. */
const fixe = (recht: string) => `FROM aktion_anmeldungen a
	JOIN kinder k ON k.id = a.kind AND k.status = 'aktiv'
	JOIN saetze s ON ${AKTION} AND s.id = a.aktion
	LEFT JOIN notfallkarten n ON n.kind = k.id
	WHERE a.raum = ?1 AND a.aktion = ?5 AND ${recht} AND NOT ${WARTET}`;
/** Feste Reihenfolge, damit sich beim Blättern nichts verschiebt. */
const SEITE = 'ORDER BY a.kind LIMIT ?6 OFFSET ?7';

/**
 * Seitennummern statt eines freien Startpunkts, und nie eine sehr kleine letzte
 * Seite: Sonst verriete der Unterschied zweier Abfragen die Angaben eines Kindes.
 */
export function ausschnitt(gesamt: number, seite: number) {
	const seiten = Math.max(1, Math.floor(gesamt / KARTEN_SEITE));
	const letzte = seite === seiten - 1;
	return {
		seiten,
		gueltig: seite < seiten,
		werte: [letzte ? KARTEN_SEITE * 2 : KARTEN_SEITE, seite * KARTEN_SEITE] as const
	};
}

async function anfrage(c: C) {
	const { aktion, seite = 0 } = await daten(c);
	const ok = typeof aktion === 'string' && !!aktion && aktion.length <= 300;
	if (!ok || !Number.isSafeInteger(seite) || (seite as number) < 0) return null;
	return { werte: [...wer(c.get('ich')), aktion] as const, seite: seite as number };
}

const kopf = (c: C, werte: readonly unknown[]) =>
	c.env.DB.prepare(
		`SELECT ${ZAHL} AS zahl, coalesce(s.json ->> '$.plaetze', 0) AS plaetze,
			(SELECT count(*) ${fixe(LEITET)}) AS geleitet
		FROM saetze s WHERE ${AKTION} AND s.id = ?5 AND ${IST_LEITUNG}`
	)
		.bind(...werte)
		.first<Kopf>();

/** `null`: keine Karte oder nicht lesbar. Beides heißt „nachfragen“. */
async function angabe(c: C, z: Zeile): Promise<Angabe | null> {
	if (!z.inhalt) return null;
	try {
		const klar = await entschluesseln(c.get('pfeffer'), 'notfallkarte', z.kind, z.inhalt);
		const k = JSON.parse(new TextDecoder().decode(klar)) as Karte;
		return {
			allergene: k.allergene,
			ernaehrung: k.ernaehrung,
			hinweis: !!(k.hinweis || k.medikamente)
		};
	} catch {
		console.error('kueche', 'karte-unlesbar');
		return null;
	}
}

export const kueche = eingeloggt();

/** Nur Zahlen, für alle festen Plätze. Die App zählt die Seiten zusammen. */
kueche.post('/', async (c) => {
	const a = await anfrage(c);
	if (!a) return ungueltig(c);
	const k = await kopf(c, a.werte);
	if (!k) return weg(c);
	const gesamt = Math.max(0, Math.min(k.zahl, k.plaetze));
	const teil = ausschnitt(gesamt, a.seite);
	if (!teil.gueltig) return ungueltig(c);
	const { results } = await c.env.DB.prepare(
		`SELECT a.kind, n.inhalt ${fixe(IST_LEITUNG)} ${SEITE}`
	)
		.bind(...a.werte, ...teil.werte)
		.all<Zeile>();
	const ernaehrung = { alles: 0, vegetarisch: 0, vegan: 0, offen: 0 };
	const allergene: Record<string, number> = {};
	let ohneAngabe = 0;
	let mitAllergie = 0;
	let hinweise = 0;
	for (const z of results) {
		const x = await angabe(c, z);
		if (!x) {
			ohneAngabe++;
			continue;
		}
		ernaehrung[ERNAEHRUNG[x.ernaehrung] ?? 'offen']++;
		for (const id of x.allergene) allergene[id] = (allergene[id] ?? 0) + 1;
		if (x.allergene.length) mitAllergie++;
		if (x.hinweis) hinweise++;
	}
	return c.json({
		seiten: teil.seiten,
		gesamt,
		wartend: k.zahl - gesamt,
		ohneAngabe,
		mitAllergie,
		ernaehrung,
		allergene,
		hinweise
	});
});

/** Wer plant mit? Namen der Jungschar-Leitung für „Wer übernimmt das?“ im Lager (Entscheidung 0036). */
kueche.post('/team', async (c) => {
	const { results } = await c.env.DB.prepare(
		`SELECT z.id, z.name FROM zugaenge z WHERE z.raum = ?1 AND ${IST_LEITUNG}
			AND EXISTS (SELECT 1 FROM rollen x WHERE x.zugang = z.id AND x.art IN ('admin', 'verantwortlich', 'gl'))
		ORDER BY z.name, z.id`
	)
		.bind(...wer(c.get('ich')).slice(0, 3))
		.all<{ id: string; name: string }>();
	return results.length ? c.json({ team: results }) : weg(c);
});

/** Wer braucht was? Nur Kinder, die man leitet. Jede geöffnete Karte steht vorher im Protokoll. */
kueche.post('/namen', async (c) => {
	const a = await anfrage(c);
	if (!a) return ungueltig(c);
	const k = await kopf(c, a.werte);
	if (!k) return weg(c);
	const teil = ausschnitt(k.geleitet, a.seite);
	if (!teil.gueltig) return ungueltig(c);
	const db = c.env.DB;
	const [, liste] = await db.batch<Zeile>([
		db
			.prepare(
				`INSERT INTO zugriffe (id, raum, zugang, aktion, kind, am, aktion_id)
				SELECT lower(hex(randomblob(16))), ?1, ?2, 'kueche-namen', x.kind, ?8, ?5 FROM (
					SELECT a.kind, n.inhalt ${fixe(LEITET)} ${SEITE}) x WHERE x.inhalt IS NOT NULL`
			)
			.bind(...a.werte, ...teil.werte, Date.now()),
		db
			.prepare(`SELECT a.kind, k.vorname, k.nachname, n.inhalt ${fixe(LEITET)} ${SEITE}`)
			.bind(...a.werte, ...teil.werte)
	]);
	const kinder = [];
	for (const z of liste.results) {
		const x = await angabe(c, z);
		const person = { kind: z.kind, vorname: z.vorname, nachname: z.nachname };
		if (!x) kinder.push({ ...person, karte: false, allergene: [], ernaehrung: '', hinweis: false });
		// Wer nichts Besonderes braucht, wird nicht genannt.
		else if (x.allergene.length || x.hinweis || ERNAEHRUNG[x.ernaehrung] !== 'alles')
			kinder.push({ ...person, karte: true, ...x });
	}
	const gesamt = Math.max(0, Math.min(k.zahl, k.plaetze));
	return c.json({
		seiten: teil.seiten,
		geleitet: k.geleitet,
		andere: gesamt - k.geleitet,
		geprueft: liste.results.length,
		kinder
	});
});
