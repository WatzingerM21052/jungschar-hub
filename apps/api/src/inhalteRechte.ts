import type { D1Database } from '@cloudflare/workers-types';
import { GL_SCHREIBT } from '../../web/src/lib/echt/glInhalte';
import { PFARR_KISTE } from '../../web/src/lib/demo/materialkiste';
import { darfNoch, FUEHRT_MINIS, tagVor, wer } from './kindrechte';
import type { Zugang } from './konto';
import type { Aenderung } from './testraum';

/*
 * Was eine Gruppenleitung an den Inhalten ändern darf (Entscheidung 0036).
 * Admin und Verantwortliche dürfen alles und kommen hier nicht vorbei.
 */
export const GL_DARF: ReadonlySet<string> = new Set(GL_SCHREIBT);
/** Ideen pflegt jede Leitung. Alles andere braucht das Recht „planen“ (0035). */
const IDEEN = ['gruppenstunden', 'spiele', 'spielgeschichten'];

type Objekt = Record<string, unknown>;
type Recht = { planen: boolean; minis: boolean; gruppen: readonly string[]; heute: string };
type Alt = {
	s: string;
	id: string;
	stand: number | null;
	/** Der Datensatz am Server, `null` wenn es ihn nicht (mehr) gibt. */
	json: string | null;
	/** Der Termin mit dieser Kennung, falls es ihn gibt. */
	termin: string | null;
};
const objekt = (text: string | null): Objekt | null => {
	const x: unknown = text === null ? null : JSON.parse(text);
	return x && typeof x === 'object' && !Array.isArray(x) ? (x as Objekt) : null;
};

/** Eigene Gruppe oder Minis-Plan, ab heute. Aktionen und Elternabende führt die Verwaltung. */
function terminErlaubt(t: Objekt | null, r: Recht): boolean {
	if (!t || t.aktionId || t.elternabendId || t.feiertag) return false;
	if (typeof t.start !== 'string' || t.start.slice(0, 10) < r.heute) return false;
	if (t.gruppe === 'minis') return r.minis;
	return (
		!t.gottesdienst && !t.extra && !t.probe && r.planen && r.gruppen.includes(t.gruppe as string)
	);
}
/** Die Kassa führt nur die Verwaltung: So kann keine Buchung verschwinden (0022). */
const kassa = (x: Objekt | null) => JSON.stringify([x?.buchungen, x?.kassaKategorien, x?.budget]);

function erlaubt(a: Aenderung, alt: Alt, r: Recht): boolean {
	// Inzwischen geändert: `schreiben` lehnt das ab und schickt die neue Fassung.
	if ((alt.stand ?? 0) !== a.basis) return true;
	const termin = () => alt.termin === null || terminErlaubt(objekt(alt.termin), r);
	switch (a.s) {
		case 'termine':
			return (
				(alt.json === null || terminErlaubt(objekt(alt.json), r)) &&
				(a.j === null || terminErlaubt(objekt(a.j), r))
			);
		case 'abgesagt':
		case 'eigeneTermine':
			return (r.planen || r.minis) && termin();
		case 'termineGeloescht': {
			const geloescht = (text: string | null) =>
				text === null || terminErlaubt((objekt(text)?.termin ?? null) as Objekt | null, r);
			return geloescht(alt.json) && geloescht(a.j) && termin();
		}
		case 'materialkiste':
			return r.planen && (a.id === PFARR_KISTE || r.gruppen.includes(a.id));
		case 'lagerplaene':
			return r.planen && alt.json !== null && a.j !== null;
		case 'lagerorga':
			return (
				r.planen &&
				alt.json !== null &&
				a.j !== null &&
				kassa(objekt(alt.json)) === kassa(objekt(a.j))
			);
		default:
			return r.planen || IDEEN.includes(a.s);
	}
}

/** Darf die Gruppenleitung alle diese Änderungen? Vorher muss `formFehler` mit `GL_DARF` laufen. */
export async function glDarfSchreiben(
	db: D1Database,
	ich: Zugang,
	aenderungen: readonly Aenderung[]
): Promise<boolean> {
	const [raum, zugang, stark] = wer(ich);
	const [recht, alte] = await db.batch<Record<string, unknown>>([
		db
			.prepare(
				`SELECT ${darfNoch('planen')} AS planen, ${FUEHRT_MINIS} AS minis,
					(SELECT json_group_array(r.gruppe) FROM rollen r JOIN gruppen g ON g.id = r.gruppe AND g.raum = ?1
						WHERE r.zugang = ?2 AND r.art = 'gl') AS gruppen`
			)
			.bind(raum, zugang, stark),
		db
			.prepare(
				`SELECT e.value ->> '$.s' AS s, e.value ->> '$.id' AS id, d.stand,
					CASE WHEN d.geloescht = 0 THEN d.json END AS json, t.json AS termin
				FROM json_each(?2) e
				LEFT JOIN saetze d ON d.raum = ?1 AND d.sammlung = e.value ->> '$.s' AND d.id = e.value ->> '$.id'
				LEFT JOIN saetze t ON t.raum = ?1 AND t.sammlung = 'termine' AND t.id = e.value ->> '$.id'
					AND t.geloescht = 0 AND e.value ->> '$.s' IN ('abgesagt', 'eigeneTermine', 'termineGeloescht')`
			)
			.bind(raum, JSON.stringify(aenderungen.map(({ s, id }) => ({ s, id }))))
	]);
	const r: Recht = {
		planen: !!recht.results[0].planen,
		minis: !!recht.results[0].minis,
		gruppen: JSON.parse(recht.results[0].gruppen as string) as string[],
		heute: tagVor(0)
	};
	const je = new Map((alte.results as Alt[]).map((z) => [`${z.s}\n${z.id}`, z]));
	return aenderungen.every((a) => {
		try {
			return erlaubt(a, je.get(`${a.s}\n${a.id}`)!, r);
		} catch {
			return false; // kein gültiges JSON
		}
	});
}
