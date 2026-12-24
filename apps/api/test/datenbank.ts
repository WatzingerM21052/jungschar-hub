import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { D1Database } from '@cloudflare/workers-types';

/** Alle Migrationen (oder nur `welche`) der Reihe nach, wie bei `wrangler d1 migrations apply`. */
export async function tabellenAnlegen(
	db: D1Database,
	welche: (datei: string) => boolean = () => true
): Promise<void> {
	const ordner = fileURLToPath(import.meta.resolve('../migrations/'));
	for (const datei of readdirSync(ordner).filter(welche).sort()) {
		const sql = readFileSync(ordner + datei, 'utf-8').replace(/^--.*$/gm, '');
		const teile = sql
			.split(';')
			.map((x) => x.trim())
			.filter(Boolean);
		await db.batch(teile.map((x) => db.prepare(x)));
	}
}
