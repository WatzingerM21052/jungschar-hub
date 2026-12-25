/*
 * Erstellt den einmaligen Link für den ersten Admin im echten Betrieb (Entscheidung 0014).
 * Aufruf im Ordner `apps/api`: npm run erster-admin
 * Nur zum Ausprobieren mit der lokalen Datenbank: npm run erster-admin -- --lokal
 *
 * Der Link gilt eine Stunde und einmal. Wer ihn hat, wird Admin: nicht weitergeben.
 * In die Datenbank kommt nur ein Prüfwert, der Link selbst steht nur in diesem Fenster.
 */
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const lokal = process.argv.includes('--lokal');
const code = randomBytes(32).toString('base64url');
// Gleich wie `einrichtungsWert` in src/einrichtung.ts.
const wert = createHash('sha256').update(`einrichtung\n${code}`).digest('base64');
const bis = Date.now() + 60 * 60_000;

// Ein Schlüssel für ein anderes Cloudflare-Konto hätte sonst Vorrang vor dem Profil dieses Ordners.
const env = { ...process.env };
delete env.CLOUDFLARE_API_TOKEN;
delete env.CLOUDFLARE_ACCOUNT_ID;
const wrangler = join(
	dirname(createRequire(import.meta.url).resolve('wrangler/package.json')),
	'bin/wrangler.js'
);
const sql = `DELETE FROM einrichtung; INSERT INTO einrichtung (pruefwert, bis) VALUES ('${wert}', ${bis})`;
const r = spawnSync(
	process.execPath,
	[wrangler, 'd1', 'execute', 'DB', lokal ? '--local' : '--remote', '--yes', '--command', sql],
	{ env, encoding: 'utf-8' }
);
if (r.status !== 0) {
	console.error(r.stderr || r.stdout);
	console.error('Das hat nicht geklappt, es gibt keinen Link.');
	process.exit(1);
}
const adresse = lokal ? 'http://localhost:8787' : 'https://app.jungschar-hub.workers.dev';
console.log(`\nDein Link, gültig eine Stunde und nur einmal:\n\n${adresse}/einrichten#${code}\n`);
