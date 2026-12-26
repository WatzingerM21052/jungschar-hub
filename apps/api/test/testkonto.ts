import type { D1Database } from '@cloudflare/workers-types';
import { pruefwert, VERFAHREN } from '../src/konto';
import { alsBase64, ausBase64, pfefferAus } from '../src/krypto';

/**
 * Legt das Testkonto mit Admin-Rolle direkt in der Datenbank an, nur für Tests.
 * Am Server gibt es dafür bewusst keinen Weg (Entscheidung 0013).
 */
export async function testkontoAnlegen(
	db: D1Database,
	geheimnis: string,
	{ email, salz, schluessel }: { email: string; salz: string; schluessel: string }
): Promise<string> {
	const pfeffer = (await pfefferAus(geheimnis))!;
	const id = crypto.randomUUID();
	const wert = alsBase64(await pruefwert(pfeffer, id, ausBase64(schluessel, 32)!));
	await db.batch([
		// Noch einmal aufgerufen: Konto gelöscht und neu angelegt.
		db.prepare('DELETE FROM zugaenge WHERE testkonto = 1'),
		db
			.prepare(
				`INSERT INTO zugaenge (id, email, raum, salz, verfahren, pruefwert, pfeffer, erstellt, testkonto, name)
				VALUES (?1, ?2, 'testdaten', ?3, ?4, ?5, 1, ?6, 1, 'Testkonto')`
			)
			.bind(id, email, salz, JSON.stringify(VERFAHREN), wert, Date.now()),
		db
			.prepare("INSERT INTO rollen (zugang, art, erstellt, ursprung) VALUES (?1, 'admin', ?2, 1)")
			.bind(id, Date.now())
	]);
	return id;
}
