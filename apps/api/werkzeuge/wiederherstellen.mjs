/*
 * Macht aus einer nächtlichen Sicherung eine SQL-Datei (Entscheidung 0054).
 * Anleitung: docs/entwicklung.md, „Sicherung zurückholen“.
 * Aufruf im Ordner `apps/api`, PFEFFER kommt aus dem Passwortmanager:
 *   PowerShell: $env:PFEFFER = Read-Host; npm run wiederherstellen -- <Kennung> <Zieldatei.sql>
 *
 * Es ändert nichts am Server. Die Datei enthält alles im Klartext: danach löschen.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { auspacken, pfefferAus } from '../src/krypto.ts';
import { alsSql } from '../src/wiederherstellen.ts';

const [id, ziel] = process.argv.slice(2);
if (!/^[0-9a-f-]{36}$/.test(id ?? '') || !ziel) {
	console.error('Aufruf: npm run wiederherstellen -- <Kennung der Sicherung> <Zieldatei.sql>');
	process.exit(1);
}
const pfeffer = await pfefferAus(process.env.PFEFFER);
if (!pfeffer) {
	console.error('PFEFFER fehlt oder ist falsch.');
	process.exit(1);
}

// Ein Schlüssel für ein anderes Cloudflare-Konto hätte sonst Vorrang vor dem Profil dieses Ordners.
const env = { ...process.env };
for (const x of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID', 'PFEFFER']) delete env[x];
const wrangler = join(
	dirname(createRequire(import.meta.url).resolve('wrangler/package.json')),
	'bin/wrangler.js'
);
const ordner = mkdtempSync(join(tmpdir(), 'sicherung-'));
const datei = join(ordner, 'teil');
try {
	const sql = await alsSql(id, async (name) => {
		const r = spawnSync(
			process.execPath,
			[
				...[wrangler, 'r2', 'object', 'get', `jungschar-hub-dateien/${name}`],
				...['--remote', '--jurisdiction', 'eu', '--file', datei]
			],
			{ env, encoding: 'utf-8' }
		);
		if (r.status !== 0) throw new Error(`${name} fehlt: ${r.stderr || r.stdout}`);
		const klar = await auspacken(pfeffer, name, new Uint8Array(readFileSync(datei)));
		return new TextDecoder().decode(klar);
	});
	writeFileSync(ziel, sql.join(';\n') + ';\n');
	console.log(`${sql.length} Schritte in ${ziel}`);
} finally {
	rmSync(ordner, { recursive: true, force: true });
}
