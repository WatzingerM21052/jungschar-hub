import { fahrtGeprueft, type Fahrt } from '../../web/src/lib/fahrten';
import type { D1Database } from '@cloudflare/workers-types';
import { AKTION } from './aktionen';
import { FAMILIE, tagVor, wer } from './kindrechte';
import { PFEFFER_FASSUNG } from './konto';
import { entschluesseln, verschluesseln } from './krypto';
import { daten, eingeloggt, kennung, ungueltig, weg } from './mitKonto';
import { ELTERN_ZAEHLEN } from './zustimmung';

/*
 * Fahrgemeinschaften (Entscheidung 0050). Sehen und eintragen können nur Familien,
 * die bei derselben Aktion angemeldet sind: Eltern, ab 18 das Mitglied selbst.
 * Die Leitung sieht nichts davon. Nach der Aktion wird alles gelöscht.
 */
export const fahrten = eingeloggt();

/** `k` ist ein eigenes, bei ?5 angemeldetes Kind. ?6 ist heute. */
const EIGENES = `FROM aktion_anmeldungen a JOIN kinder k ON k.id = a.kind AND k.status = 'aktiv'
	JOIN saetze s ON ${AKTION} AND s.id = a.aktion
	WHERE a.raum = ?1 AND a.aktion = ?5 AND substr(s.json ->> '$.ende', 1, 10) >= ?6
		AND ${FAMILIE} AND (NOT ${ELTERN_ZAEHLEN} OR EXISTS (
			SELECT 1 FROM kind_konten e WHERE e.kind = k.id AND e.zugang = ?2 AND e.art = 'eltern'))`;
const zeile = (raum: string, aktion: string, kind: string) => `${raum}|${aktion}|${kind}`;

/** `darf`: eigene angemeldete Kinder. Leer heißt, hier gibt es für dieses Konto nichts zu sehen. */
fahrten.post('/', async (c) => {
	const aktion = kennung((await daten(c)).aktion);
	if (!aktion) return ungueltig(c);
	const ich = c.get('ich');
	const werte = [...wer(ich), aktion, tagVor(0)] as const;
	const [eigene, alle] = await c.env.DB.batch<Record<string, string>>([
		c.env.DB.prepare(`SELECT k.id ${EIGENES} ORDER BY a.am, k.id`).bind(...werte),
		c.env.DB.prepare(
			`SELECT f.kind, f.inhalt FROM aktion_fahrten f
			JOIN kinder x ON x.id = f.kind AND x.status = 'aktiv' AND x.weg_am IS NULL
			WHERE f.raum = ?1 AND f.aktion = ?5 AND EXISTS (SELECT 1 ${EIGENES})
			ORDER BY f.art, f.am, f.kind LIMIT 200`
		).bind(...werte)
	]);
	const darf = eigene.results.map((k) => k.id);
	return c.json({
		darf,
		fahrten: await Promise.all(
			alle.results.map(async (f): Promise<Fahrt> => {
				const id = zeile(ich.raum, aktion, f.kind);
				const klar = await entschluesseln(c.get('pfeffer'), 'fahrt', id, f.inhalt);
				return {
					...JSON.parse(new TextDecoder().decode(klar)),
					kind: darf.includes(f.kind) ? f.kind : ''
				};
			})
		)
	});
});

/** Einträge je Kind und Aktion nur einmal: Speichern ersetzt. */
fahrten.post('/speichern', async (c) => {
	const d = await daten(c);
	const [aktion, kind, e] = [kennung(d.aktion), kennung(d.kind), fahrtGeprueft(d.fahrt)];
	if (!aktion || !kind || !e) return ungueltig(c);
	const ich = c.get('ich');
	const inhalt = await verschluesseln(
		c.get('pfeffer'),
		'fahrt',
		zeile(ich.raum, aktion, kind),
		new Uint8Array(new TextEncoder().encode(JSON.stringify(e)))
	);
	const r = await c.env.DB.prepare(
		`INSERT INTO aktion_fahrten (raum, aktion, kind, art, plaetze, inhalt, pfeffer, zugang, am)
		SELECT ?1, ?5, k.id, ?8, ?9, ?10, ?11, ?2, ?12 ${EIGENES} AND k.id = ?7
		ON CONFLICT (raum, aktion, kind) DO UPDATE SET art = excluded.art, plaetze = excluded.plaetze,
			inhalt = excluded.inhalt, pfeffer = excluded.pfeffer, zugang = excluded.zugang
		RETURNING 1`
	)
		.bind(
			...wer(ich),
			aktion,
			tagVor(0),
			kind,
			e.art,
			e.plaetze,
			inhalt,
			PFEFFER_FASSUNG,
			Date.now()
		)
		.all();
	return r.results.length ? c.json({ ok: true }) : weg(c);
});

fahrten.post('/loeschen', async (c) => {
	const d = await daten(c);
	const [aktion, kind] = [kennung(d.aktion), kennung(d.kind)];
	if (!aktion || !kind) return ungueltig(c);
	const r = await c.env.DB.prepare(
		`DELETE FROM aktion_fahrten WHERE raum = ?1 AND aktion = ?5 AND kind IN (
			SELECT k.id ${EIGENES} AND k.id = ?7) RETURNING 1`
	)
		.bind(...wer(c.get('ich')), aktion, tagVor(0), kind)
		.all();
	return r.results.length ? c.json({ ok: true }) : weg(c);
});

/** Namen und Nummern verschwinden, sobald die Aktion vorbei oder gelöscht ist. */
export async function alteFahrtenLoeschen(db: D1Database, jetzt = Date.now()): Promise<void> {
	await db
		.prepare(
			`DELETE FROM aktion_fahrten WHERE NOT EXISTS (
				SELECT 1 FROM saetze s WHERE s.raum = aktion_fahrten.raum AND s.sammlung = 'aktionen'
					AND s.geloescht = 0 AND s.id = aktion_fahrten.aktion
					AND substr(s.json ->> '$.ende', 1, 10) >= ?1)`
		)
		.bind(tagVor(0, jetzt))
		.run();
}
