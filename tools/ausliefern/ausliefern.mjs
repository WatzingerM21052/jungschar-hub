// App und API zusammen zu Cloudflare bringen (Entscheidung 0006): npm run ausliefern
// Mit --nur-bauen wird nichts hochgeladen.
//
// Baut die App immer frisch: In apps/web/build liegt nach den E2E-Tests eine
// Fassung mit der Testadresse der API, die nie online gehen darf.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const wurzel = fileURLToPath(new URL('../..', import.meta.url));
const build = join(wurzel, 'apps/web/build');

function lauf(befehl, ordner, umgebung) {
	const { status } = spawnSync(befehl, { cwd: ordner, env: umgebung, stdio: 'inherit', shell: true });
	if (status !== 0) process.exit(status ?? 1);
}

lauf('npm run build', join(wurzel, 'apps/web'), { ...process.env, BASE_PATH: '', VITE_API_URL: '/' });

const falsch = readdirSync(join(build, '_app'), { recursive: true })
	.filter((d) => d.endsWith('.js'))
	.filter((d) => /api\.test|localhost:8787/.test(readFileSync(join(build, '_app', d), 'utf8')));
if (falsch.length) {
	console.error('Abbruch: Im Build steht eine Testadresse der API:', falsch.join(', '));
	process.exit(1);
}

// Erst nach dem Bauen: Läge die Datei in static/, wollte der Service Worker sie
// speichern. Cloudflare liefert sie aber nicht aus, und die Installation scheiterte.
// Die strenge Content-Security-Policy kommt mit dem Sicherheitspaket.
writeFileSync(
	join(build, '_headers'),
	`/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Strict-Transport-Security: max-age=31536000
  Permissions-Policy: camera=(self), microphone=(), geolocation=(), payment=()
  X-Robots-Tag: noindex
`
);

if (!process.argv.includes('--nur-bauen')) {
	const umgebung = { ...process.env };
	// Am eigenen PC gilt das Wrangler-Profil: Ein Token in der Umgebung hätte Vorrang
	// und kann zu einem anderen Konto gehören. In GitHub Actions gibt es nur den Token.
	if (!process.env.CI) {
		delete umgebung.CLOUDFLARE_API_TOKEN;
		delete umgebung.CLOUDFLARE_ACCOUNT_ID;
	}
	lauf('npx wrangler deploy', join(wurzel, 'apps/api'), umgebung);
}
