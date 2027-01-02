import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types';

/** Alle Migrationen (oder nur `welche`) der Reihe nach, wie bei `wrangler d1 migrations apply`. */
export async function tabellenAnlegen(
	db: D1Database,
	welche: (datei: string) => boolean = () => true
): Promise<void> {
	const ordner = fileURLToPath(import.meta.resolve('../migrations/'));
	for (const datei of readdirSync(ordner).filter(welche).sort()) {
		const sql = readFileSync(ordner + datei, 'utf-8').replace(/^--.*$/gm, '');
		// Ein Auslöser (BEGIN … END) hat selbst Strichpunkte und bleibt ganz.
		const teile = sql
			.split(/;(?![^;]*;\s*END\s*;)(?!\s*END\s*;)/)
			.map((x) => x.trim())
			.filter(Boolean);
		await db.batch(teile.map((x) => db.prepare(x)));
	}
}

/** Die Verbindung war schon zu, bevor die Anfrage ankam. */
const verbindungZu = (e: unknown): boolean =>
	((e as { cause?: { code?: string } }).cause?.code ?? '') === 'UND_ERR_SOCKET';
async function nochEinmal<T>(f: () => Promise<T>): Promise<T> {
	try {
		return await f();
	} catch (e) {
		if (!verbindungZu(e)) throw e;
		return f();
	}
}

/**
 * Die Test-Datenbank läuft in einem eigenen Programm und schließt Verbindungen,
 * die ein paar Sekunden ruhen. Trifft eine Anfrage genau diesen Moment, kommt sie
 * nie an. Dann hilft ein zweiter Versuch. Jeder andere Fehler bleibt ein Fehler.
 */
export function mitZweitemVersuch(db: D1Database): D1Database {
	const echte = new WeakMap<object, D1PreparedStatement>();
	const satz = (s: D1PreparedStatement): D1PreparedStatement => {
		const huelle = {
			bind: (...werte: unknown[]) => satz(s.bind(...werte)),
			first: (spalte?: string) => nochEinmal(() => (spalte ? s.first(spalte) : s.first())),
			all: () => nochEinmal(() => s.all()),
			run: () => nochEinmal(() => s.run())
		} as unknown as D1PreparedStatement;
		echte.set(huelle, s);
		return huelle;
	};
	return {
		prepare: (text: string) => satz(db.prepare(text)),
		batch: (liste: D1PreparedStatement[]) =>
			nochEinmal(() => db.batch(liste.map((x) => echte.get(x)!)))
	} as unknown as D1Database;
}
