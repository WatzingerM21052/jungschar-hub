/*
 * Schlüsselpaar für Nachrichten aufs Handy (Entscheidung 0055). Legt beide Werte
 * gleich als Geheimnis am Server ab, angezeigt wird nichts:
 *   npm run push-schluessel
 * Nur einmal nötig. Mit neuen Schlüsseln bekommen alle Geräte erst wieder etwas,
 * wenn die App dort einmal offen war.
 */
import { spawnSync } from 'node:child_process';

const paar = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
	'sign',
	'verify'
]);
const oeffentlich = Buffer.from(await crypto.subtle.exportKey('raw', paar.publicKey));
const { d } = await crypto.subtle.exportKey('jwk', paar.privateKey);

const r = spawnSync('npx', ['wrangler', 'secret', 'bulk'], {
	input: JSON.stringify({
		PUSH_SCHLUESSEL: oeffentlich.toString('base64url'),
		PUSH_GEHEIMNIS: d
	}),
	stdio: ['pipe', 'inherit', 'inherit'],
	shell: true
});
process.exitCode = r.status ?? 1;
