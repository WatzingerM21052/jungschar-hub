import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { D1Database } from '@cloudflare/workers-types';

/** Alle Migrationen der Reihe nach, wie bei `wrangler d1 migrations apply`. */
export async function tabellenAnlegen(db: D1Database): Promise<void> {
	const ordner = fileURLToPath(import.meta.resolve('../migrations/'));
	for (const datei of readdirSync(ordner).sort()) {
		const sql = readFileSync(ordner + datei, 'utf-8').replace(/^--.*$/gm, '');
		const teile = sql
			.split(';')
			.map((x) => x.trim())
			.filter(Boolean);
		await db.batch(teile.map((x) => db.prepare(x)));
	}
}
