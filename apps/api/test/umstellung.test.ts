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

it('0006 behält Gruppen, offene Anfragen, Einladungen und Sitzungen', async () => {
	const p = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
	const db = p.env.DB;
	try {
		await tabellenAnlegen(db, (d) => d < '0006');
		await db.batch([
			db.prepare(
				`INSERT INTO zugaenge (id, email, raum, salz, verfahren, pruefwert, pfeffer, erstellt)
				VALUES ('a', 'a@example.org', 'testdaten', 's', '{}', 'p', 1, 5)`
			),
			db.prepare("INSERT INTO sitzungen VALUES ('s1', 'a', 1, 1, 1)"),
			db.prepare("INSERT INTO rollen VALUES ('a', 'gl', 'fuechse', 1)"),
			db.prepare("INSERT INTO anfragen VALUES ('x', 'a', 'eltern', 'adler', 7)"),
			db.prepare(
				`INSERT INTO einladungen (id, raum, pruefwert, art, von, erstellt, bis)
				VALUES ('e', 'testdaten', 'w', 'gruppe', 'a', 1, 2)`
			)
		]);
		await tabellenAnlegen(db, (d) => d >= '0006');
		const alle = async (sql: string) => (await db.prepare(sql).all()).results;
		expect(await alle('SELECT * FROM anfragen')).toEqual([
			{
				id: 'x',
				zugang: 'a',
				art: 'eltern',
				gruppe: 'adler',
				vorname: '',
				nachname: '',
				geburtsdatum: null,
				erstellt: 7
			}
		]);
		expect(await alle('SELECT id, kind FROM einladungen')).toEqual([{ id: 'e', kind: null }]);
		expect(await alle('SELECT id, stand FROM gruppen')).toHaveLength(3);
		for (const t of ['zugaenge', 'sitzungen', 'rollen'])
			expect(await alle(`SELECT * FROM ${t}`)).toHaveLength(1);
	} finally {
		await p.dispose();
	}
}, 60_000);
