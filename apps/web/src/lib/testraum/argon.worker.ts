/** Rechnet Argon2id abseits der Oberfläche, damit nichts ruckelt (Entscheidung 0007). */
import { argon2id } from 'hash-wasm';
import type { Rechnung } from './konto';

addEventListener('message', async (e: MessageEvent<Rechnung>) => {
	const { passwort, salz, verfahren } = e.data;
	try {
		postMessage(
			await argon2id({
				password: passwort,
				salt: salz,
				memorySize: verfahren.speicherKiB,
				iterations: verfahren.runden,
				parallelism: verfahren.parallel,
				hashLength: 32,
				outputType: 'binary'
			})
		);
	} catch {
		postMessage(null);
	}
});
