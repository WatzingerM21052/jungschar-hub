/*
 * Aus einer Sicherung wird SQL für eine leere Datenbank mit denselben Tabellen
 * (Entscheidung 0054). Ohne Importe, damit `werkzeuge/wiederherstellen.mjs` die
 * Datei direkt laden kann. Den Dateizugriff und den Schlüssel bringt der Aufrufer mit.
 */
type Wert = string | number | null;
type Stueck = { t: string; s: string[]; z: Wert[][] };
/** Liest eine Datei der Sicherung und entschlüsselt sie. Wirft, wenn sie fehlt oder nicht passt. */
export type Lesen = (name: string) => Promise<string>;

const name = (s: string) => `"${s.replaceAll('"', '""')}"`;
const wert = (w: Wert) =>
	w === null ? 'NULL' : typeof w === 'number' ? String(w) : `'${w.replaceAll("'", "''")}'`;

export async function alsSql(id: string, lesen: Lesen): Promise<string[]> {
	const stand = JSON.parse(await lesen(`sicherung/${id}/fertig`)) as {
		teile: number;
		zeilen: number;
	};
	// Die Reihenfolge der Tabellen ist beliebig: Verweise prüft die Datenbank erst am Schluss.
	const sql = ['PRAGMA defer_foreign_keys = ON'];
	let zeilen = 0;
	for (let nr = 0; nr < stand.teile; nr++)
		for (const zeile of (await lesen(`sicherung/${id}/${nr}`)).split('\n')) {
			const { t, s, z } = JSON.parse(zeile) as Stueck;
			zeilen += z.length;
			for (const w of z)
				sql.push(
					`INSERT OR REPLACE INTO ${name(t)} (${s.map(name).join(', ')}) VALUES (${w.map(wert).join(', ')})`
				);
		}
	if (zeilen !== stand.zeilen)
		throw new Error(`Unvollständig: ${zeilen} statt ${stand.zeilen} Zeilen`);

	// Wer nach der Sicherung endgültig gelöscht wurde, darf nicht zurückkommen.
	const weg = JSON.parse(await lesen('sicherung/geloescht')) as { art: string; id: string }[];
	for (const w of weg)
		if (w.art === 'kinder' || w.art === 'zugaenge')
			sql.push(`DELETE FROM ${w.art} WHERE id = ${wert(w.id)}`);
	return sql;
}
