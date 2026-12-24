import type { D1Database } from '@cloudflare/workers-types';
import { expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { tabellenAnlegen } from './datenbank';

it('0005 macht aus dem bestehenden Konto das Testkonto mit Admin-Rolle und behält alles', async () => {
	const p = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
	const db = p.env.DB;
	try {
		await tabellenAnlegen(db, (d) => d < '0005');
		await db.batch([
			db.prepare(
				"INSERT INTO zugaenge VALUES ('a', 'a@example.org', 'testdaten', 's', '{}', 'p', 1, 5)"
			),
			db.prepare("INSERT INTO sitzungen VALUES ('s1', 'a', 1, 1), ('s2', 'a', 2, 2)"),
			db.prepare("INSERT INTO zweite_faktoren VALUES ('a', 'g', 1, 0, 3, 3)"),
			db.prepare("INSERT INTO notfallcodes VALUES ('n', 'a')"),
			db.prepare("INSERT INTO passkeys VALUES ('k', 'a', 's', 0, '[]', 'PC', 1, NULL)")
		]);
		await tabellenAnlegen(db, (d) => d >= '0005');
		const alle = async (sql: string) => (await db.prepare(sql).all()).results;
		expect(await alle('SELECT id, testkonto, name, pruefwert FROM zugaenge')).toEqual([
			{ id: 'a', testkonto: 1, name: 'Testkonto', pruefwert: 'p' }
		]);
		expect(await alle('SELECT zugang, art, gruppe FROM rollen')).toEqual([
			{ zugang: 'a', art: 'admin', gruppe: '' }
		]);
		expect(await alle('SELECT abdruck, stark FROM sitzungen ORDER BY abdruck')).toEqual([
			{ abdruck: 's1', stark: 1 },
			{ abdruck: 's2', stark: 1 }
		]);
		expect(await alle('SELECT id FROM passkeys')).toHaveLength(1);
		expect(await alle('SELECT pruefwert FROM notfallcodes')).toHaveLength(1);
	} finally {
		await p.dispose();
	}
}, 60_000);
