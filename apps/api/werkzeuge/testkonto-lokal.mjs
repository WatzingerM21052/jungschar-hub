/*
 * Legt das Testkonto in der lokalen Datenbank von `npm run dev:api` an oder neu.
 * Aufruf im Ordner `apps/api`: npm run testkonto:lokal -- test@example.org "ein langes Passwort"
 * Erreicht nie den echten Server: `getPlatformProxy` öffnet nur `.wrangler/state` an diesem PC.
 */
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { argon2id } from 'hash-wasm';
import { getPlatformProxy } from 'wrangler';

const [email, passwort] = process.argv.slice(2);
if (!email?.includes('@') || !passwort) {
	console.error('Bitte E-Mail und Passwort angeben.');
	process.exit(1);
}
// Gleich wie `VERFAHREN` in src/konto.ts.
const verfahren = { art: 'argon2id', speicherKiB: 65_536, runden: 3, parallel: 1 };
const p = await getPlatformProxy({ remoteBindings: false });
try {
	const id = randomUUID();
	const salz = randomBytes(16);
	const schluessel = await argon2id({
		password: passwort.normalize('NFKC'),
		salt: salz,
		memorySize: verfahren.speicherKiB,
		iterations: verfahren.runden,
		parallelism: verfahren.parallel,
		hashLength: 32,
		outputType: 'binary'
	});
	const wert = createHmac('sha256', Buffer.from(p.env.PFEFFER, 'base64'))
		.update(`passwort\n${id}\n${Buffer.from(schluessel).toString('base64')}`)
		.digest('base64');
	const db = p.env.DB;
	const jetzt = Date.now();
	await db.batch([
		db.prepare('DELETE FROM zugaenge WHERE testkonto = 1'),
		db
			.prepare(
				`INSERT INTO zugaenge (id, email, raum, salz, verfahren, pruefwert, pfeffer, erstellt, testkonto, name)
				VALUES (?1, ?2, 'testdaten', ?3, ?4, ?5, 1, ?6, 1, 'Testkonto')`
			)
			.bind(
				id,
				email.normalize('NFKC').trim().toLowerCase(),
				salz.toString('base64'),
				JSON.stringify(verfahren),
				wert,
				jetzt
			),
		db
			.prepare("INSERT INTO rollen (zugang, art, erstellt, ursprung) VALUES (?1, 'admin', ?2, 1)")
			.bind(id, jetzt)
	]);
	console.log('Testkonto ist lokal angelegt.');
} finally {
	await p.dispose();
}
