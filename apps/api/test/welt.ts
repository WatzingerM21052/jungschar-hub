import type { D1Database, R2Bucket } from '@cloudflare/workers-types';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import app, { type Env } from '../src/index';
import { abdruck, alsBase64 } from '../src/krypto';
import { tabellenAnlegen } from './datenbank';

/*
 * Kleine Testwelt mit echter Datenbank, den Gruppen „eins“ und „zwei“ und
 * erfundenen Leuten. Vor jedem Test sind die übergebenen Tabellen leer.
 */
const B = 'https://app.example';
export const RAUM = 'betrieb';
export type Antwort = { status: number; d: Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
export type Person = { id: string; ruf: (pfad: string, daten?: unknown) => Promise<Antwort> };

export function testWelt(weg: string, tabellen: string[]) {
	const w = {} as { db: D1Database; env: Env; schliessen: () => Promise<void> };
	beforeAll(async () => {
		const p = await getPlatformProxy<{ DB: D1Database; DATEIEN: R2Bucket }>({ persist: false });
		Object.assign(w, {
			db: p.env.DB,
			schliessen: p.dispose,
			env: {
				ALLOWED_ORIGIN: '',
				DB: p.env.DB,
				DATEIEN: p.env.DATEIEN,
				PFEFFER: btoa('p'.repeat(32))
			}
		});
		await tabellenAnlegen(w.db);
		await w.db.batch(
			['eins', 'zwei'].map((g) =>
				w.db.prepare('INSERT INTO gruppen (id, raum, name) VALUES (?1, ?2, ?1)').bind(g, RAUM)
			)
		);
	}, 60_000);
	afterAll(() => w.schliessen());
	beforeEach(async () => {
		await w.db.batch(
			['kinder', 'zugaenge', 'zugriffe', 'saetze', ...tabellen].map((t) =>
				w.db.prepare(`DELETE FROM ${t}`)
			)
		);
	});

	async function person(
		name: string,
		rollen: [string, string?][] = [],
		{ stark = true, raum = RAUM } = {}
	): Promise<Person> {
		const id = `z-${name}`;
		await w.db.batch([
			w.db
				.prepare(
					`INSERT INTO zugaenge (id, email, name, raum, salz, verfahren, pruefwert, pfeffer, erstellt)
					VALUES (?1, ?1 || '@example.org', ?2, ?3, '', '{}', '', 1, 0)`
				)
				.bind(id, name, raum),
			w.db
				.prepare(
					'INSERT INTO sitzungen (abdruck, zugang, erstellt, gesehen, stark) VALUES (?1, ?2, ?3, ?3, ?4)'
				)
				.bind(alsBase64(await abdruck(name)), id, Date.now(), stark ? 1 : 0),
			...rollen.map(([art, gruppe = '']) =>
				w.db
					.prepare('INSERT INTO rollen (zugang, art, gruppe, erstellt) VALUES (?1, ?2, ?3, 0)')
					.bind(id, art, gruppe)
			)
		]);
		const ruf = async (pfad: string, daten?: unknown): Promise<Antwort> => {
			const r = await app.request(
				`${B}/api/${weg}${pfad}`,
				{
					method: daten === undefined ? 'GET' : 'POST',
					headers: {
						Origin: B,
						'Content-Type': 'application/json',
						Cookie: `__Host-sitzung=${name}`
					},
					body: daten === undefined ? undefined : JSON.stringify(daten)
				},
				w.env
			);
			return { status: r.status, d: (await r.json()) as Antwort['d'] };
		};
		return { id, ruf };
	}

	async function kind(
		id: string,
		gruppe: string,
		familie: [Person, string?][] = [],
		{ geboren = null as string | null, raum = RAUM } = {}
	) {
		await w.db.batch([
			w.db
				.prepare(
					"INSERT INTO kinder (id, raum, vorname, nachname, geburtsdatum, erstellt) VALUES (?1, ?2, ?1, 'Muster', ?3, 0)"
				)
				.bind(id, raum, geboren),
			w.db.prepare('INSERT INTO kind_gruppen (kind, gruppe) VALUES (?1, ?2)').bind(id, gruppe),
			...familie.map(([p, art = 'eltern']) =>
				w.db
					.prepare('INSERT INTO kind_konten (kind, zugang, art, erstellt) VALUES (?1, ?2, ?3, 0)')
					.bind(id, p.id, art)
			)
		]);
	}
	const satz = (sammlung: string, id: string, inhalt: object, raum = RAUM) =>
		w.db
			.prepare(
				'INSERT OR REPLACE INTO saetze (raum, sammlung, id, json, pos, stand, geloescht) VALUES (?1, ?2, ?3, ?4, 0, 1, 0)'
			)
			.bind(raum, sammlung, id, JSON.stringify({ id, ...inhalt }))
			.run();
	const zahl = (sql: string) => w.db.prepare(`SELECT count(*) AS n FROM ${sql}`).first<number>('n');
	const ohneLogin = async () => (await app.request(`${B}/api/${weg}`, {}, w.env)).status;
	return { w, person, kind, satz, zahl, ohneLogin };
}
